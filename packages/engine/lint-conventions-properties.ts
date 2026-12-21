/**
 * lint-conventions-properties — the Figma conventions file lists every property a def authors, in the shell's order,
 * and nominates the swap target the plugin builds with (#5577 N2, audit PR 2).
 *
 * `docs/public/reference/figma-conventions.json` is what a spec tool, the rebind skill or an agent reads instead of
 * the engine, so a property missing from it is one the reader cannot see or set. `emit-figma-conventions.ts --check`
 * cannot catch that: it compares the committed file with the emitter's own output, so a slip in the emitter is in
 * both sides (#5577 N2: the emitter projected without a swap target, dropped the icon swap in 21 sets, and its check
 * stayed green). This gate reads the committed file and holds it to sources the emitter does not read. Three arms,
 * each failure naming the def and the property:
 *
 *  ── authored ──  every property name a def AUTHORS in `figmaProperties` (each `texts`, `booleans` and `swaps`
 *     entry's `figmaName`, or its key) is in that def's `properties` in the file, with the type its family makes
 *     (TEXT, BOOLEAN, INSTANCE_SWAP). EXPECTED is the def as written; the emitter reads the projector's plan list
 *     (`planSetProperties` over `figmaAnatomySet`), which builds names off the node tree after variant pruning.
 *  ── order ──  the file's list passes `orderFailures` from `lint-property-order.ts`: each child is named with `↳ `
 *     and listed under its switch, and the roots run lone texts, groups, then the rest (#5476). EXPECTED is each
 *     property's parent read off the def's `anatomy.parts` tree (`expectedParents`), never off the projector.
 *     `lint-property-order` holds the projector's list; this arm holds the file, so an emitter that reorders or
 *     re-lists what the projector gives it fails here.
 *  ── swap target ──  every INSTANCE_SWAP in the file whose part names no default of its own (`swapDefault`) carries
 *     the plugin's `SWAP_TARGET` from `apps/plugin/src/build-deps.ts`, the name `main.ts` projects with. The emitter
 *     reads `ICON_PLACEHOLDER` from `anatomy-figma.ts`, a separate constant; #5578's review found its earlier
 *     hand-copied literal had drifted from the shell. A part that names its own `swapDefault` must carry a target
 *     that ends in `/<swapDefault>`, read off the def. A swap in the file that no def authors fails too.
 *
 * INDEPENDENCE (docs/34-gate-independence.md). SUBJECT is the committed JSON file, read from disk. EXPECTED comes from
 * the authored def (`figmaProperties`, `anatomy.parts`) and from the plugin's typed constant. The gate never imports
 * the emitter, `planSetProperties` or `figmaAnatomySet`, so a projector or emitter slip cannot be in both sides.
 *
 * FLOOR (docs/34 shape 9). Every arm passes over an empty list, so the run requires at least `MIN_SETS` defs that
 * author properties, and at least one swap held to `SWAP_TARGET`; a file or registry that stops yielding them fails.
 *
 * STATED LIMITS. Slots are left out: `lint-property-order.ts` holds their names, they sit in the file's `nativeSlots`, and
 * `figmaProperties` does not author them. The arm does not hold properties the file lists beyond the authored ones
 * (the projector adds none today; a new kind would show up in `emit-figma-conventions --check`'s diff).
 *
 * Run: `npx tsx packages/engine/lint-conventions-properties.ts`
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components/index';
import { expectedParents, orderFailures, slotSwitches } from './lint-property-order';
import { isEntry } from './entry-point';
import { SWAP_TARGET } from '../../apps/plugin/src/build-deps';
import type { ComponentDef } from './component-schema';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILE = 'docs/public/reference/figma-conventions.json';
/** 50 defs author `texts`, `booleans` or `swaps` on `main` at this gate's start; a floor under it, so dropping one def never trips it. */
const MIN_SETS = 40;

type Listed = { name: string; type: string; swapTarget?: string };
type Authored = { name: string; type: 'TEXT' | 'BOOLEAN' | 'INSTANCE_SWAP'; part?: string };

/** The properties a def authors, read straight off `figmaProperties`: `figmaName`, else the key. */
export const authoredProperties = (def: ComponentDef): Authored[] => {
  const fp = def.figmaProperties;
  const name = (k: string, v: unknown): string => (typeof v === 'object' && v !== null && typeof (v as { figmaName?: unknown }).figmaName === 'string' ? (v as { figmaName: string }).figmaName : k);
  const out: Authored[] = [];
  for (const [k, v] of Object.entries(fp?.texts ?? {})) out.push({ name: name(k, v), type: 'TEXT' });
  for (const [k, v] of Object.entries(fp?.booleans ?? {})) out.push({ name: name(k, v), type: 'BOOLEAN' });
  for (const [k, v] of Object.entries(fp?.swaps ?? {})) out.push({ name: name(k, v), type: 'INSTANCE_SWAP', part: typeof v === 'string' ? v : v.part });
  return out;
};

/** The failures for one def's listed properties. Exported for the mutations' own use. */
export const conventionsFailures = (def: ComponentDef, listed: readonly Listed[] | undefined, swapTarget: string): { bad: string[]; nominated: number } => {
  const bad: string[] = [];
  const authored = authoredProperties(def);
  let nominated = 0;
  if (!authored.length) return { bad, nominated };
  if (!listed) return { bad: [`${def.id}: authors ${authored.length} propert${authored.length === 1 ? 'y' : 'ies'} but has no entry in ${FILE}`], nominated };
  const byName = new Map(listed.map((p) => [p.name, p]));
  for (const a of authored) {
    const got = byName.get(a.name);
    if (!got) bad.push(`${def.id}: '${a.name}' is authored but absent from ${FILE}`);
    else if (got.type !== a.type) bad.push(`${def.id}: '${a.name}' is authored as ${a.type} but listed as ${got.type}`);
  }
  bad.push(...orderFailures(def.id, listed, expectedParents(def), slotSwitches(def)));
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { swapDefault?: string }>;
  const swapPartOf = new Map(authored.filter((a) => a.type === 'INSTANCE_SWAP').map((a) => [a.name, a.part!]));
  for (const p of listed) {
    if (p.type !== 'INSTANCE_SWAP') continue;
    const part = swapPartOf.get(p.name);
    if (part === undefined) { bad.push(`${def.id}: '${p.name}' is a swap no 'figmaProperties.swaps' entry authors`); continue; }
    const own = parts[part]?.swapDefault;
    if (own === undefined) {
      nominated++;
      if (p.swapTarget !== swapTarget) bad.push(`${def.id}: '${p.name}' swaps to '${p.swapTarget}', not the plugin's SWAP_TARGET '${swapTarget}' (apps/plugin/src/build-deps.ts)`);
    } else if (!p.swapTarget?.endsWith(`/${own}`)) bad.push(`${def.id}: '${p.name}' swaps to '${p.swapTarget}', but its part '${part}' names its own default '${own}'`);
  }
  return { bad, nominated };
};

if (isEntry(import.meta.url)) {
  let file: { components?: { list?: Array<{ id: string; properties?: Listed[] }> } };
  try { file = JSON.parse(readFileSync(join(repo, FILE), 'utf8')); } catch (e) { console.error(`❌ lint-conventions-properties: cannot read ${FILE}: ${(e as Error).message}`); process.exit(1); }
  const inFile = new Map((file.components?.list ?? []).map((c) => [c.id, c.properties]));
  const failures: string[] = [];
  let sets = 0, props = 0, nominated = 0;
  for (const def of componentDefs) {
    const authored = authoredProperties(def);
    if (!authored.length) continue;
    sets++;
    props += authored.length;
    const r = conventionsFailures(def, inFile.get(def.id), SWAP_TARGET);
    nominated += r.nominated;
    failures.push(...r.bad);
  }
  if (sets < MIN_SETS) failures.push(`only ${sets} def(s) author properties; the floor is ${MIN_SETS} — the registry or 'figmaProperties' stopped yielding them`);
  if (nominated === 0) failures.push(`no swap in ${FILE} is held to the plugin's SWAP_TARGET — the swap-target arm checked nothing`);
  if (failures.length) {
    console.error(`❌ lint-conventions-properties: ${failures.length} failure(s) (#5577 N2)`);
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`✓ lint-conventions-properties: ${sets} set(s), ${props} authored propert${props === 1 ? 'y' : 'ies'} — each listed in ${FILE} with its type, in the shell's order, and ${nominated} swap(s) on the plugin's SWAP_TARGET '${SWAP_TARGET}' (#5577 N2).`);
}
