/**
 * WHAT THE PLUGIN WRITES FOR WHAT A RUN SENDS IT (#6631), worked out with the plugin's own code, so a test can hold the
 * panel to it: the panel's lists (`neededOf`, `panelsFirstOf`, "Also adds") are not read here.
 *
 *   npx tsx apps/plugin/run-builds.ts < runs.json      each run `{ brand, file, sent }`; prints `{ runs, names }`, what each
 * writes and what the panel calls every set
 *
 * What a set needs is `missingDependencies` over the plans the plugin builds, and the usage panel template's sets are
 * `DOC_BLOCK_DEFS`. The order around them is `buildComponents`' and `specTemplate`'s, which sit in `main.ts` and can't be
 * imported, so `test-update-doc-block.ts` holds this to what the real `main.ts` builds.
 *
 * It takes the file to hold its theme. In one that doesn't, the plugin builds the template's sets later or not at all, so this can name
 * a set too many there, never one too few. A set the file holds is taken as whole: one glyph missing from Icon isn't modeled.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { BrandInput } from '@prism3/engine';
import type { AnatomyPlan, ComponentDef } from '@prism3/engine/components';
import { catalogFor, type Catalog } from './src/catalog';
import { defForTarget, missingDependencies } from './src/build-deps';
import { DOC_BLOCK_DEFS } from './src/doc-block';
import { COMPONENT_CATALOG_DATA } from '../studio/src/state/component-catalog-data';
import { RTL_CATALOG_DATA } from '../studio/src/state/rtl-catalog-data';
import { displayNameOf } from '../studio/src/state/component-groups';

/** A message a run posts, as far as it says what is written. */
export type Sent = { readonly type: string; readonly def?: string; readonly docBlock?: boolean; readonly defs?: readonly string[] };
/** `template`: the file holds `_Doc-block`. `panels`: usage panels are added in Docs. */
export type RunFile = { readonly present: readonly string[]; readonly template: boolean; readonly panels: boolean };
export type Written = { readonly id: string; readonly by: string };

export const catalogWith = (brand: BrandInput | null): Catalog => {
  const cat = catalogFor(brand), plans = new Map<string, AnatomyPlan[]>();
  return { ...cat, project: (d) => { if (!plans.has(d.id)) plans.set(d.id, cat.project(d)); return plans.get(d.id)!; } };
};

/** Every set the plugin builds or updates for `sent`, in order, each with the message that brought it. */
export const writtenBy = (cat: Catalog, file: RunFile, sent: readonly Sent[]): Written[] => {
  const has = new Set(file.present), out: Written[] = [];
  let template = file.template;
  const present = (target: string): boolean => has.has(target) || has.has(defForTarget(target, cat.defs)?.id ?? '');
  const land = (id: string, by: string): void => { has.add(id); out.push({ id, by }); };
  const withNeeds = (def: ComponentDef, by: string): void => { for (const d of missingDependencies(def, { defs: cat.defs, project: cat.project, present })) land(d.def.id, by); land(def.id, by); };
  const build = (id: string, first: boolean, by: string): void => {
    if (first && !template) {
      for (const p of DOC_BLOCK_DEFS) { const part = cat.find(p); if (part && p !== id && !has.has(p)) withNeeds(part, by); }
      template = true;
    }
    withNeeds(cat.find(id)!, by);
  };
  for (const m of sent) {
    if (m.type === 'build-components' && m.def) build(m.def, m.docBlock === true && file.panels, `build ${m.def}`);
    else if (m.type === 'update-sets') for (const id of m.defs ?? []) land(id, 'update');
    else if (m.type === 'draw-specs' && !template) { const lacks = DOC_BLOCK_DEFS.filter((id) => !has.has(id)); if (lacks.length) build(lacks[0], true, 'draw-specs'); template = true; }
  }
  return out;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const runs = JSON.parse(readFileSync(0, 'utf8')) as { brand: BrandInput | null; file: RunFile; sent: Sent[] }[];
  const cats = new Map<string, Catalog>(), listed = [...COMPONENT_CATALOG_DATA, ...RTL_CATALOG_DATA];
  const catOf = (b: BrandInput | null): Catalog => { const k = JSON.stringify(b); if (!cats.has(k)) cats.set(k, catalogWith(b)); return cats.get(k)!; };
  console.log(JSON.stringify({ runs: runs.map((r) => writtenBy(catOf(r.brand), r.file, r.sent)), names: Object.fromEntries(listed.map((e) => [e.id, displayNameOf(listed, e.id)])) }));
}
