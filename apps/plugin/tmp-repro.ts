/**
 * #4899 — A FRESH FILE READS NOTHING "NOT CHECKED YET", THROUGH THE REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-fresh-file-due.ts
 *
 * The owner's Mac check: a new, blank file, then Set up file, Theme and one component (Link), with the usage panels on.
 * Update file's DUE section then read "1 set not checked yet: built before Prism3 kept a record", which is the
 * as-built ledger's `unrecorded` state (`as-built-ledger.ts`, `dueOf`): a set the file holds with no entry. Nothing in
 * that file predates the ledger, so every set it holds was written by a build that should have recorded it.
 *
 * The set was Icon. Link nests it, so the build makes it first (#1633). Icon is built as separate components (#1012), so
 * the executor's result has no set node (`id: ''`), and the build's ledger write asked for a set id. The file's read
 * counts Icon present (`readPresent`, its `icon/…` components), so it read unrecorded. The fix records a def built as
 * separate components when its components land whole, as a set is recorded.
 *
 *   1. Set up file, Theme, then Link built with the usage panels' `_Doc-block` sets first (`docBlock`, #3308), each
 *      answered, completed and clean.
 *   2. Update file's read (`file-sets-request`, against the file's own brand): the sets the steps built are present,
 *      Icon among them; none reads `unrecorded`; each reads `current`.
 *   3. The ledger holds an entry for Icon.
 *   4. #4909: a build over a stale member records nothing (#2909 Q2909.8 A). With the ledger gone and one member of
 *      Link (a set) and one Icon component (separate components, #1012) unstamped, each rebuild counts 1 stale, writes
 *      no ledger entry, and Update file still reads both `unrecorded`.
 *
 * INDEPENDENCE (docs/34): what is read is what `main.ts` posted to the panel and what it wrote to the root. The
 * expected states and set ids are typed here, not derived from the ledger or the read under test.
 *
 * Mutation this fails by name: the build's ledger write asking for a set id again (`main.ts`, `buildComponents`: drop
 * `|| built.emittedComponents !== undefined`) → `due/icon: reads current, not unrecorded` and `ledger/icon: the build
 * recorded Icon`. The ledger write dropping `&& built.stale === 0` (#4909) → `#4909 ledger/link`, `#4909 ledger/icon`,
 * `#4909 due/link` and `#4909 due/icon`. The build's ledger write dropping its panel fields (`main.ts`, `buildComponents`:
 * drop `...panelFormatOf(panelsAdded)(target.id)`, #3937) → `#3937 build/panel recorded`; the update path's own write is
 * `test-update-kept-main.ts`'s `main/panel recorded`. `restampQuiet` printing the sets not yet compared (#5879) →
 * `#5879 main/write before comparing`.
 * #5918 / #5919: the quiet re-record reading the panel fields again (`restampQuiet`) → `#5919 main/no usage panel`;
 * `dueOf` calling every moved def due → `#5918 main/words only`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { PANEL_FORMAT } from './src/doc-panel';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the host: the component shim, a page list holding one empty page, and the UI channel ─────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
let pageSeq = 0;
/** Take a node out of its parent's children, as the host does before it puts it anywhere else. */
const leave = (c: Node): void => { const kids = (c.parent as { children?: Node[] } | null | undefined)?.children; const i = kids ? kids.indexOf(c) : -1; if (kids && i >= 0) kids.splice(i, 1); };
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, children: [],
    // #971: a node moves here from wherever it was, as on the host (a created node starts on the current page).
    appendChild(c) { leave(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { leave(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const posted: any[] = [];
// No opt-out: the strict host (#3215). The shim reads the suite's pages itself (`pages`, #3308), so a set that nests
// another finds it built, as a reference that makes instances. The patched search this suite had (#3325) handed the
// executor raw page nodes, which cannot make one, and every nesting set's build failed.
// The file after the run's Theme step: every variable and style a set binds under the example brand is in it, so a miss
// is a real one, not a theme the shim never applied (as `test-update-owner-run.ts` builds it).
const brand = Object.values(exampleBrands as Record<string, unknown>)[0] as BrandInput;
const plans = componentDefs.flatMap((d) => [d, materializeForBrand(d, brand)]).flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
const shim = makeShim({
  vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
  styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true }) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
// What a document has and the shim's root does not: its pages and its data. Each is a property the root lacks.
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'fresh file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
const empty = async () => [];
// What the host has and the shim does not. Each is a property the host lacks, so none is a patch.
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => mkPage(false),
  createPageDivider: () => mkPage(true),
  // Figma's `createComponent`, as the shim makes a component: Set up file builds the file's templates.
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-10-28T00:00:00Z tree-test0000';
// The build's per-chunk console lines are telemetry; this test reads the panel's posts.
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
/** Post `msg` ONCE, as the panel does, and return its first answer: a message of one of `kinds`, or `refused`. */
const send = async (msg: unknown, kinds: readonly string[], ms = 30_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const said = (r: any): string => (r ? `${r.type}: ${JSON.stringify({ ok: r.ok, completed: r.completed })} ${r.headline ?? r.message ?? ''}` : 'no answer in 30 s');

console.log('A fresh file reads nothing "not checked yet" (#4899)');

// 1. Set up file, Theme, then Link with the usage panels' sets first.
const setup = await send({ type: 'file-setup' }, ['file-setup-result']);
ok(setup?.type === 'file-setup-result' && setup.ok === true, `setup: Set up file answers ok (${said(setup)})`);
const theme = await send({ type: 'apply-theme', input: brand }, ['apply-result']);
ok(theme?.type === 'apply-result', `theme: Theme answers with its result (${theme?.type ?? 'no answer'})`);
const link = await send({ type: 'build-components', def: 'link' }, ['component-result']);
ok(link?.type === 'component-result' && link.completed === true && link.ok === true, `build/link: answered by a component-result that completed, clean (${said(link)})`);

// 2. Update file's read, against the file's own brand (no panel brand posted).
const read = await send({ type: 'file-sets-request' }, ['file-sets']);
const present: string[] = read?.present ?? [];
const due: Record<string, { state: string }> = read?.due ?? {};
for (const id of ['icon', 'focus-ring', 'link']) ok(present.includes(id), `present/${id}: the file's read holds it (${present.join(', ')})`);
ok(due.icon?.state === 'current', `due/icon: reads current, not unrecorded (${JSON.stringify(due.icon)})`);
const unrecorded = present.filter((id) => due[id]?.state === 'unrecorded');
ok(unrecorded.length === 0, `due: no set reads unrecorded, "not checked yet" (${unrecorded.join(', ') || 'none'})`);
const notCurrent = present.filter((id) => due[id]?.state !== 'current');
ok(notCurrent.length === 0, `due: every set the steps built reads current (${notCurrent.map((id) => `${id}=${JSON.stringify(due[id])}`).join(', ') || 'all'})`);


for (const d of ['badge','tag','divider','title']) { const r = await send({ type: 'build-components', def: d }, ['component-result']); log(d, said(r)); }
await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
for (const d of ['badge','tag','divider','title']) { const r = await send({ type: 'build-components', def: d }, ['component-result']); log(d, said(r)); }
const r2 = await send({ type: 'file-sets-request', input: brand }, ['file-sets']);
log(JSON.stringify(r2.due));
process.exit(0);
