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
 * #7135: no links written once a run's last set is built (`linkSheets`) → `#7135 links/with the last one built`; none when a run ends with
 * sets still queued → `#7135 links/a stopped run`; none when those are taken off the queue → `#7135 links/the sets left taken off`; none
 * owed by an update that renames a set → `#7135 links/a set the update renamed`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { DOC_PANEL_LINKS, PANEL_FORMAT, readPanelTag } from './src/doc-panel';
import { usageUnedited } from './src/usage-read';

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
  // The usage sheets on the pages, which the links of a later set are written on (#7135).
  liveSets: true,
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
  getSharedPluginDataKeys: (ns: string) => [...sharedData].flatMap(([k, v]) => (v && k.startsWith(`${ns}:`) ? [k.slice(ns.length + 1)] : [])),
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

// 3. The ledger, read off the root as written.
let sets: Record<string, unknown> = {};
try { sets = JSON.parse(sharedData.get('prism3:prism3:asBuilt') ?? '').sets ?? {}; } catch { /* none */ }
ok('icon' in sets, `ledger/icon: the build recorded Icon (${Object.keys(sets).join(', ')})`);

// 3b. #3937: THE BUILD'S PANEL FIELD, READ OFF THE ROOT AS `main.ts` WROTE IT. With the usage panels added (#4809, as
// Docs' add saves them), a clean build of a set that leads a panel records today's panel format (#3205), which `dueOf`'s
// `panel` reason reads. Link leads its panel; Icon, built first as its dependency, does not. Expected is a literal
// presence and the imported format number; what is read is the root's ledger.
const ledger3937 = (): Record<string, unknown> => { try { return JSON.parse(sharedData.get('prism3:prism3:asBuilt') ?? '').sets ?? {}; } catch { return {}; } };
ok('link' in ledger3937() && (ledger3937().link as { panel?: unknown }).panel === undefined,
  `#3937 build/before: Link's entry from the build without panels carries no panel format (${JSON.stringify(ledger3937().link ?? null).slice(0, 120)})`);
await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
const built3937 = await send({ type: 'build-components', def: 'link' }, ['component-result']);
ok(built3937?.type === 'component-result' && built3937.completed === true && built3937.ok === true && 'link' in ledger3937(),
  `#3937 build/premise: with the usage panels added, Link rebuilds clean and is recorded (${said(built3937)})`);
ok((ledger3937().link as { panel?: unknown } | undefined)?.panel === PANEL_FORMAT && PANEL_FORMAT > 0,
  `#3937 build/panel recorded: the build recorded Link's panel format (${JSON.stringify({ link: (ledger3937().link as { panel?: unknown } | undefined)?.panel, want: PANEL_FORMAT })})`);

// 3b2. #5879: A WRITE BEFORE ANOTHER BUILD'S SETS ARE COMPARED. Nothing has been compared yet (every read so far was
// of this build's own record), which is where a write lands that arrives while the read at open is still comparing. It
// must project no set: all of them in one turn held the thread. Once a read has compared them, the next write records
// them. Projections are counted as `main.ts` logs them (`print` stages).
{
  const at = 'prism3:prism3:asBuilt';
  const builds = (): string[] => Object.values(JSON.parse(sharedData.get(at)!).sets as Record<string, { build?: string }>).map((e) => e.build ?? 'none');
  const mine = builds()[0];
  const edited = JSON.parse(sharedData.get(at)!) as { sets: Record<string, { build?: string }> };
  for (const e of Object.values(edited.sets)) e.build = 'another';
  sharedData.set(at, JSON.stringify(edited));
  const timings: { stage: string }[] = [];
  g.PRISM3_OPEN_TIMINGS = timings;
  const prints = (): number => timings.filter((t) => t.stage === 'print').length;
  /** The write's answer is posted before its quiet re-record runs. */
  const write = async (): Promise<void> => { await send({ type: 'apply-theme', input: brand }, ['apply-result']); await new Promise((res) => realTimeout(res, 250)); };
  await write();
  ok(prints() === 0, `#5879 main/write before comparing: it projects no set (${prints()} projected)`);
  ok(builds().every((b) => b === 'another'), `#5879 main/write before comparing: each set keeps the other build's entry (${builds().join(', ')})`);
  await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(prints() > 0, `#5879 main/comparison: the read compares the other build's sets (${prints()} projected)`);
  await write();
  const after = JSON.parse(sharedData.get(at)!).sets as Record<string, { build?: string }>;
  ok(after.icon.build === mine && after.link.build === mine, `#5879 main/write after comparing: the next write records Icon and Link under this build (${after.icon.build}, ${after.link.build})`);
  // #5919: Focus ring, built as Link's dependency, leads a panel and has none drawn. It was read due for one, and skipped.
  ok(after['focus-ring'].build === mine, `#5919 main/no usage panel: Focus ring, which has no panel, is recorded with them (${after['focus-ring'].build})`);
  delete g.PRISM3_OPEN_TIMINGS;
}

// 3c. #5879: ANOTHER BUILD'S RECORD, THROUGH `main.ts`. The record is edited to what another build of the same version
// leaves: its own build, and for Link another plan. Icon, whose plan is the same, stays current; Link reads due.
{
  const at = 'prism3:prism3:asBuilt';
  const mine = sharedData.get(at)!;
  const edited = JSON.parse(mine) as { sets: Record<string, { build?: string; print: { plan: string } }> };
  ok(!!edited.sets.link.build && edited.sets.link.build === edited.sets.icon.build, `#5879 main/build recorded: each entry names the build that wrote it (${edited.sets.link.build})`);
  edited.sets.link.build = edited.sets.icon.build = 'another';
  edited.sets.link.print.plan = '0'.repeat(16);
  sharedData.set(at, JSON.stringify(edited));
  const other = (await send({ type: 'file-sets-request' }, ['file-sets']))?.due ?? {};
  ok(other.link?.state === 'due' && other.link?.reason === 'engine', `#5879 main/plan moved: Link, drawn by another build from another plan, reads due (${JSON.stringify(other.link)})`);
  ok(other.icon?.state === 'current', `#5879 main/same plan: Icon, drawn by another build from the same plan, reads current (${JSON.stringify(other.icon)})`);
  sharedData.set(at, mine);
}

// 3d. #5918: A DEF WHOSE WORDS MOVED, THROUGH `main.ts`. Each entry is edited to what another build with other words
// leaves: another build and def hash, the same plan and description. No layer differs, so none is due, and the next write
// records each under today's definition. (A set whose usage panel shows the words: `test-docs-choices.ts`.)
{
  const at = 'prism3:prism3:asBuilt', IDS5918 = ['icon', 'focus-ring', 'link'];
  type E = { build?: string; def: string };
  const mine = sharedData.get(at)!, same = JSON.parse(mine).sets as Record<string, E>;
  const o = JSON.parse(mine) as { sets: Record<string, E> };
  for (const id of IDS5918) Object.assign(o.sets[id], { build: 'another', def: 'f'.repeat(16) });
  sharedData.set(at, JSON.stringify(o));
  const a = (await send({ type: 'file-sets-request' }, ['file-sets']))?.due ?? {};
  ok(IDS5918.every((id) => a[id]?.state === 'current'), `#5918 main/words only: no set is offered when only its definition's words moved (${JSON.stringify(IDS5918.map((id) => a[id]))})`);
  await send({ type: 'apply-theme', input: brand }, ['apply-result']);
  await new Promise((res) => realTimeout(res, 250));
  const w = JSON.parse(sharedData.get(at)!).sets as Record<string, E>;
  ok(IDS5918.every((id) => w[id].def === same[id].def && w[id].build === same[id].build), `#5918 main/words only, recorded: the next write records each under today's definition and build (${JSON.stringify(IDS5918.map((id) => w[id].build))})`);
  sharedData.set(at, mine);
}

// 4. #4909: A BUILD OVER A STALE MEMBER RECORDS NOTHING. The ledger write (`buildComponents`) is guarded by
// `built.stale === 0` (#2909 Q2909.8 A): a set holding a member from another plan still is what it was. Planted here as
// a file that holds Link and Icon with no record (the ledger key gone, as a file built before the ledger) and one member
// of each whose stamp is not this plan's (blanked, the stamp an unstamped member reads: unknown provenance is stale,
// `planHalf`). The rebuild of each counts that member stale and leaves the ledger as it was: no entry, read unrecorded.
const all = (n: { children?: unknown[] }): any[] => (n.children ?? []).flatMap((c: any) => [c, ...all(c)]);
const nodes = pages.flatMap((p) => all(p as { children?: unknown[] }));
const linkSet = nodes.find((n) => n.type === 'COMPONENT_SET' && n.name === 'link');
const linkMember = (linkSet?.children ?? []).find((c: any) => c.type === 'COMPONENT');
const iconComp = nodes.find((n) => n.type === 'COMPONENT' && String(n.name).startsWith('icon/'));
ok(!!linkMember && !!iconComp, `#4909 planted/found: the file holds a Link member and an Icon component (${linkMember?.name ?? 'no link member'}; ${iconComp?.name ?? 'no icon'})`);
const STAMP_NS = 'prism3';
const STAMP_K = 'memberStamp';
for (const n of [linkMember, iconComp]) n?.setSharedPluginData(STAMP_NS, STAMP_K, '');
sharedData.delete('prism3:prism3:asBuilt');
ok(linkMember?.getSharedPluginData(STAMP_NS, STAMP_K) === '' && iconComp?.getSharedPluginData(STAMP_NS, STAMP_K) === '' && !sharedData.has('prism3:prism3:asBuilt'),
  '#4909 planted/state: each planted member reads unstamped, and the root holds no ledger');
const ledgerSets = (): Record<string, unknown> => { try { return JSON.parse(sharedData.get('prism3:prism3:asBuilt') ?? '').sets ?? {}; } catch { return {}; } };
for (const id of ['link', 'icon']) {
  const again = await send({ type: 'build-components', def: id }, ['component-result']);
  // The guard's precondition, read off the build's own result: the planted member was counted stale. Without it the
  // arms below would hold for a build that never reached the guard's other side.
  ok(again?.type === 'component-result' && again.completed === true && /\b1 stale\b/.test(JSON.stringify(again)),
    `#4909 stale/${id}: the rebuild over the planted member completes and counts 1 stale (${said(again)})`);
  ok(!(id in ledgerSets()), `#4909 ledger/${id}: a build over a stale member records no entry for it (${Object.keys(ledgerSets()).join(', ') || 'none'})`);
}
const reread = await send({ type: 'file-sets-request' }, ['file-sets']);
for (const id of ['link', 'icon'])
  ok(reread?.due?.[id]?.state === 'unrecorded', `#4909 due/${id}: Update file still reads it unrecorded, as before the build (${JSON.stringify(reread?.due?.[id])})`);

// 5. #7135: A PART BUILT BEFORE WHAT HOLDS IT, THROUGH `main.ts`. Link's sheets name Card row and Step item, which are built after it. With
// the run's last queued set built, and not before, Link's sheets hold their links, on the sheets as they were drawn.
{
  const onPage = (): any[] => pages.flatMap((p) => all(p as { children?: unknown[] })), idOf = (name: string): string => String(onPage().find((n) => n.type === 'COMPONENT_SET' && n.name === name)?.id);
  const sheets = (): any => onPage().find((n) => { const t = n.type === 'FRAME' && readPanelTag(n); return t && t.state === 'live' && t.def === 'link'; });
  const links = (): Record<string, string> => JSON.parse(sheets()?.getSharedPluginData(STAMP_NS, DOC_PANEL_LINKS) || '{}');
  const was = sheets();
  ok(!!was && !links()['card-row'] && !links()['step-item'], `#7135 links/premise: Link's sheets are drawn, and link neither (${Object.keys(links()).join(', ')})`);
  /** The links are written after the answer, so they are waited for. */
  const settled = async (id: string): Promise<boolean> => { for (let i = 0; i < 1500 && !links()[id]; i++) await new Promise((r) => realTimeout(r, 2)); return !!links()[id] && links()[id] === idOf(id); };
  /** A build once the links before it are done with the file, which they hold as they're written. */
  const build = async (def: string): Promise<any> => { for (;;) { const r = await send({ type: 'build-components', def }, ['component-result']); if (r?.type !== 'refused') return r; await new Promise((res) => realTimeout(res, 5)); } };
  const q = await send({ type: 'add-queue', ids: ['card-row', 'steps', 'breadcrumbs'], on: true }, ['add-queue']);
  ok(['card-row', 'steps', 'breadcrumbs'].every((id) => q?.queued?.includes(id)), `#7135 links/premise: three sets are queued (${q?.queued})`);
  const one = await build('card-row');
  ok(one?.completed === true && !links()['card-row'], `#7135 links/not before the last: nothing is written on Link's sheets while a set is queued (${said(one)})`);
  // Stopped there: the panel sends no more builds, and the run ends with a queue write of no ids, its other sets still queued.
  const end = await send({ type: 'add-queue', ids: [], on: false }, ['add-queue']);
  ok(end?.queued?.length === 2 && await settled('card-row'), `#7135 links/a stopped run: Link's sheets link the set it built (${JSON.stringify(links())}; ${end?.queued})`);
  const two = await build('steps');
  ok(two?.completed === true && !links()['step-item'], `#7135 links/not before the last, again (${said(two)})`);
  const off = await send({ type: 'add-queue', ids: ['breadcrumbs'], on: false }, ['add-queue']);
  ok(off?.queued?.length === 0 && await settled('step-item'), `#7135 links/the sets left taken off the queue: Link's sheets link the ones that were built (${JSON.stringify(links())})`);
  await send({ type: 'add-queue', ids: ['breadcrumbs'], on: true }, ['add-queue']);
  const last = await build('breadcrumbs');
  ok(last?.completed === true && links().breadcrumbs === idOf('breadcrumbs') && links()['step-item'] === idOf('step-item'), `#7135 links/with the last one built, Link's sheets link it (${JSON.stringify(links())}; ${said(last)})`);
  ok(sheets() === was && await usageUnedited(null, was), '#7135 links/the sheets are the ones that were there, and read as nobody’s');

  // A set under its component's earlier name has no link, and the update that gives it today's name owes it one.
  const made = await build('tabs'), tabs = onPage().find((n) => { const t = n.type === 'FRAME' && readPanelTag(n); return t && t.state === 'live' && t.def === 'tabs'; });
  const tabLinks = (): Record<string, string> => JSON.parse(tabs?.getSharedPluginData(STAMP_NS, DOC_PANEL_LINKS) || '{}'), item = onPage().find((n) => n.type === 'COMPONENT_SET' && n.name === 'tab-item');
  ok(made?.completed === true && tabLinks()['tab-item'] === String(item?.id), `#7135 links/premise: Tabs' sheets link Tab item (${JSON.stringify(tabLinks())}; ${said(made)})`);
  item.name = 'tab'; await build('divider');
  ok(!tabLinks()['tab-item'], `#7135 links/premise: and not under its earlier name (${JSON.stringify(tabLinks())})`);
  const check = await send({ type: 'update-check-request', defs: ['tab-item'] }, ['update-check']);
  const done = await send({ type: 'update-sets', handEdits: 'keep', defs: ['tab-item'], previewHash: check?.previewHash }, ['component-update-result']);
  await send({ type: 'add-queue', ids: [], on: false }, ['add-queue']);
  for (let i = 0; i < 1500 && !tabLinks()['tab-item']; i++) await new Promise((r) => realTimeout(r, 2));
  ok(item.name === 'tab-item' && tabLinks()['tab-item'] === String(item.id), `#7135 links/a set the update renamed is linked when the run ends (${item.name}; ${JSON.stringify(tabLinks())}; ${said(check)}; ${said(done)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
