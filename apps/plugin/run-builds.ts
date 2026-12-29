/**
 * WHAT THE PLUGIN WRITES FOR WHAT A RUN SENDS IT (#6631), worked out with the plugin's own code, so a test can hold the
 * panel to it: the panel's lists (`neededOf`, `panelsFirstOf`, "Also adds") are not read here.
 *
 *   npx tsx apps/plugin/run-builds.ts < runs.json      each run `{ brand, file, sent }`; prints `{ runs, names }`, what each
 * writes and what the panel calls every set
 *
 * What a set needs is `missingDependencies` over the plans the plugin builds. A sheet of usage or specs adds no set (#4488). The order
 * is `buildComponents`', which sits in `main.ts` and can't be imported, so `test-update-doc-block.ts` holds this to what the real
 * `main.ts` builds. A set the file holds is taken as whole: one glyph missing from Icon isn't modeled.
 */
import { readFileSync } from 'node:fs';
import type { BrandInput } from '@prism3/engine';
import { isEntry } from '@prism3/engine/harness';
import type { AnatomyPlan, ComponentDef } from '@prism3/engine/components';
import { catalogFor, type Catalog } from './src/catalog';
import { defForTarget, missingDependencies } from './src/build-deps';
import { COMPONENT_CATALOG_DATA } from '../studio/src/state/component-catalog-data';
import { RTL_CATALOG_DATA } from '../studio/src/state/rtl-catalog-data';
import { displayNameOf } from '../studio/src/state/component-groups';

/** A message a run posts, as far as it says what is written. */
export type Sent = { readonly type: string; readonly def?: string; readonly defs?: readonly string[] };
export type RunFile = { readonly present: readonly string[] };
export type Written = { readonly id: string; readonly by: string };

export const catalogWith = (brand: BrandInput | null): Catalog => {
  const cat = catalogFor(brand), plans = new Map<string, AnatomyPlan[]>();
  return { ...cat, project: (d) => { if (!plans.has(d.id)) plans.set(d.id, cat.project(d)); return plans.get(d.id)!; } };
};

/** Every set the plugin builds or updates for `sent`, in order, each with the message that brought it. */
export const writtenBy = (cat: Catalog, file: RunFile, sent: readonly Sent[]): Written[] => {
  const has = new Set(file.present), out: Written[] = [];
  const present = (target: string): boolean => has.has(target) || has.has(defForTarget(target, cat.defs)?.id ?? '');
  const land = (id: string, by: string): void => { has.add(id); out.push({ id, by }); };
  const withNeeds = (def: ComponentDef, by: string): void => { for (const d of missingDependencies(def, { defs: cat.defs, project: cat.project, present })) land(d.def.id, by); land(def.id, by); };
  for (const m of sent) {
    if (m.type === 'build-components' && m.def) withNeeds(cat.find(m.def)!, `build ${m.def}`);
    else if (m.type === 'update-sets') for (const id of m.defs ?? []) land(id, 'update');
  }
  return out;
};

if (isEntry(import.meta.url)) {
  const runs = JSON.parse(readFileSync(0, 'utf8')) as { brand: BrandInput | null; file: RunFile; sent: Sent[] }[];
  const cats = new Map<string, Catalog>(), listed = [...COMPONENT_CATALOG_DATA, ...RTL_CATALOG_DATA];
  const catOf = (b: BrandInput | null): Catalog => { const k = JSON.stringify(b); if (!cats.has(k)) cats.set(k, catalogWith(b)); return cats.get(k)!; };
  console.log(JSON.stringify({ runs: runs.map((r) => writtenBy(catOf(r.brand), r.file, r.sent)), names: Object.fromEntries(listed.map((e) => [e.id, displayNameOf(listed, e.id)])) }));
}
