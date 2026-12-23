/**
 * WHAT ONE TREE'S PLUGIN RECORDS FOR A FILE IT BUILT, for `lint-older-file-due.ts` (#5879). Run once over the base's
 * tree and once over this one, each in its own process, so each side is that tree's own code from the defs to the record:
 *
 *   npx tsx apps/plugin/built-record.ts --tree <dir> --out <file> [--record <the base's output>]
 *
 * For each brand: every set's plans, hashed here and not by the ledger (`plans`), and the record that tree writes
 * (`shared`, `own`: the root's plugin data). With `--record`, the brands are the base's, and `due` is what this tree
 * reads for the base's record. `planted` is a set whose record says another build drew it from another plan, with the
 * def, version and revision unchanged: the change nothing but the plan shows.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (k: string): string | undefined => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1]; };
const tree = resolve(arg('--tree')!);
const from = arg('--record');
const older = from ? JSON.parse(readFileSync(from, 'utf8')) as Built : null;
(globalThis as Record<string, unknown>).PRISM3_BUILD = older ? 'this tree' : 'the base';

type Data = Record<string, string>;
export type Built = { brands: Record<string, { brand: unknown; plans: Record<string, string>; shared: Data; own: Data; due?: Record<string, { state: string; reason?: string }>; planted?: { set: string; state: string } }> };

const load = async (p: string): Promise<any> => import(pathToFileURL(resolve(tree, p)).href);
const { componentDefs, figmaAnatomySet } = await load('packages/engine/index-components.ts');
const { EXAMPLE_BRANDS_JSON } = await load('packages/engine/index.ts');
const L = await load('apps/plugin/src/as-built-ledger.ts');
const { materializerFor } = await load('apps/plugin/src/brand-def.ts');
const { SWAP_TARGET } = await load('apps/plugin/src/build-deps.ts');

/** The first example brand, and one with the levers that reshape the most sets moved. */
const first = Object.values(EXAMPLE_BRANDS_JSON as Record<string, object>)[0];
const brands: Record<string, unknown> = older ? Object.fromEntries(Object.entries(older.brands).map(([k, b]) => [k, b.brand]))
  : { default: first, levers: { ...first, density: 'compact', controlShape: 'pill', fieldStyle: 'underline', tagStyle: 'underline' } };

const rootOf = (shared: Data, own: Data) => ({
  getSharedPluginData: (ns: string, k: string) => shared[`${ns}|${k}`] ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { shared[`${ns}|${k}`] = v; },
  getPluginData: (k: string) => own[k] ?? '', setPluginData: (k: string, v: string) => { own[k] = v; },
});
const out: Built = { brands: {} };
for (const [name, brand] of Object.entries(brands)) {
  const mat = materializerFor(brand);
  const entries: Record<string, any> = {}, plans: Record<string, string> = {};
  for (const d of componentDefs.filter((x: { figmaProperties?: unknown }) => x.figmaProperties)) {
    const m = mat(d);
    const p = figmaAnatomySet(m, { swapTarget: SWAP_TARGET });
    entries[d.id] = L.entryFor(m, p);
    plans[d.id] = createHash('sha256').update(JSON.stringify(p)).digest('hex');
  }
  const shared: Data = {}, own: Data = {};
  L.recordSets(rootOf(shared, own), entries);
  out.brands[name] = { brand, plans, shared, own };
  if (!older) continue;
  const now = (id: string) => { if (!entries[id]) return null; const { print, ...e } = entries[id]; return e; };
  // As `main.ts` reads it: the prints of only the sets `needsPrint` names.
  const read = (ledger: any, ids: string[]) => { const asked = L.needsPrint(ledger, ids, now); return L.dueOf(ledger, ids, now, (id: string) => (asked.includes(id) ? entries[id].print : null)); };
  const b = older.brands[name];
  out.brands[name].due = read(L.readLedger(rootOf(b.shared, b.own)), Object.keys(entries));
  const set = Object.keys(entries)[0];
  const was = { ...entries[set], build: 'another', print: { ...entries[set].print, plan: '0'.repeat(16) } };
  out.brands[name].planted = { set, state: read({ [set]: was }, [set])[set].state };
}
writeFileSync(arg('--out')!, JSON.stringify(out));
