/**
 * #4994 PR A — THE AGENT'S `update-file` PLANS AND RUNS UPDATE FILE AS THE PANEL DOES, THROUGH THE REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-update-file-command.ts
 *
 * WHY. JOB 129's panel listed nothing to update while the bridge's `update-components` listed 74: the panel scopes its
 * check to the as-built ledger's due list (`state/update-file.ts`), the bridge dry-runs every set. `update-file` runs the
 * panel's own rules (`state/update-scope.ts`) over the panel's own read (`readFileSets`) and check (`checkScoped`), then
 * the panel's own apply (`updateComponents`, the `update-sets` action).
 *
 * THE WORLD, in the shared component shim (the host of `test-update-renamed-main.ts`), five sets with no nested set:
 *   · skeleton    built from an earlier def (its ledger entry's `def` hash moved): Due, and the update can act on it;
 *   · tooltip     the same, and a variable it binds is gone from the file: Due, but blocked (Can't update yet);
 *   · focus-ring  the same, with its updates turned off by the designer: Updates off, never due;
 *   · spinner     built, with no ledger entry: Not checked yet;
 *   · tag         not in the file, in the add queue: To add.
 * (and the icon the sets swap to, a stand-in component named `icon/…`, reads as the Icon set with no entry: Not checked yet.)
 *
 * THE TWO PATHS over that one state:
 *   PANEL   the messages Update file's checklist posts (`file-sets-request`, then `update-check-request` over the scope its
 *           rules give, with the panel's own catalog `catalogOf(componentDefs, …)`), read with the rules the shell reads;
 *   AGENT   `update-file` as a desktop-bridge command (`agent-command`), its result's `updateFile` data.
 * INDEPENDENCE (docs/34): neither path is the other's oracle. Each is held to the hand-typed groups, scope and update list
 * below; then the agent's check is compared with the panel's (hash and every set). What the apply did is read off the
 * file afterwards (`file-sets`, a fresh read), never from the apply's report.
 *
 * Arms, each failing by name:
 *   panel/groups      the panel's rules read the groups below from `main.ts`'s `file-sets`.
 *   agent/groups      `update-file`'s dry run lists the same groups, literally.
 *   agent/scope       its check covers exactly the panel's scope (skeleton, tooltip), with the panel's hash and sets.
 *   agent/updates     the sets the update would act on: skeleton (tooltip is blocked).
 *   agent/preview     the dry run writes nothing and is not announced (no busy mark, `agent-run-notice.ts`).
 *   apply/stale       a confirm with a hash the file does not match is refused in `update-components`' words, nothing written.
 *   apply/runs        a confirm with the check's hash is announced and runs the update over skeleton alone, in its words.
 *   apply/after       a fresh read: skeleton current; tooltip still due; focus-ring off; spinner not checked; tag queued.
 *   hold/panel        while the confirm writes, the panel's own Update file run (`update-sets`) is refused by the write's hold.
 *   #5006 (owner decision, 2026-12-17): then spinner is recorded with kept changes and usage panels are added, in a file
 *   with no `_Doc-block` and none of the four sets it is made from.
 *   #5006 wait/panel  the panel's rules would build the template's sets first (`panelsFirstOf`), for focus-ring, skeleton.
 *   #5006 wait/check  `update-file` still lists the Usage panels group, leaves those same sets out of `updates`, and names
 *                     them, what `_Doc-block` lacks and `build-components` (`panelsLeftOut`, its verdict's last line).
 *   #5006 wait/confirm its confirm updates and writes nothing, with the same line.
 *   kept/groups       then the template is in (a stand-in `_Doc-block`): with no choice, spinner is listed and left out,
 *                     and the Usage panels group (focus-ring, skeleton) is checked and runs.
 *   kept/choice       spinner's own overwrite (`choices.sets`) brings it into the check and the update, as the panel's
 *                     checklist does with that choice, under the panel's hash.
 *   kept/runs         the confirm with that choice runs over the panels group and spinner.
 *   kept/after        a fresh read finds spinner current.
 *   #5309 (the owner's decision on #4994, 2026-12-13): `update-components` with no def is an alias of `update-file`.
 *   alias/check       its dry run gives update-file's data and verdict, writes nothing and is not announced.
 *   alias/def         with a def it is unchanged: its own preview of that set (`update`), no `updateFile`.
 *   alias/stale       its stale confirm is refused as update-file's is.
 *   alias/choice      its check takes update-file's `choices`, and gives the same check with spinner's overwrite.
 *   alias/runs        its confirm, under its own check's hash, runs what update-file's check and confirm run (the
 *                     stand-in removed and spinner's kept change recorded again, so both runs update spinner).
 *
 * BY-NAME MUTATIONS (each proven red, then restored; listed in the PR): `updateFile`'s scope as every present set
 * (`[...f.present]`) → `agent/scope`; its updates as the Due sets unfiltered (`due`) → `agent/updates`, `apply/runs`; its
 * Theme and Set up file left ticked as `defaultTicks` opens them on a file not set up (a Theme-blocked set then counts as
 * updatable) → `agent/updates`, `apply/runs`; the hash comparison dropped → `apply/stale`; `'update-file'` dropped from
 * `agent-run-notice.ts`'s PREVIEWS → `agent/preview`; the shared `dueSetsOf` (`update-scope.ts`) also reading Updates off
 * sets as due → `panel/groups` and `agent/groups` together, the one rule both paths run; `ACTIONS.updateFile` left
 * unguarded (the bare `updateFile`) → `hold/panel`; `staleRefusal` always saying the file changed → `apply/stale`,
 * `#5622 another check's hash`, `#5622 update-components`; always saying no check gave it → `#5622 file moved`; the per-set choices ignored (`kept: new Map()` in `updateFile`) →
 * `kept/choice`, `kept/runs`, `kept/after`; the alias broken (`agent-dispatch.ts`'s `update-components` route sending a
 * no-def call to `updateComponents` again) → `alias/check`, `alias/stale`, `alias/choice`, `alias/runs`; #5006: `updateFile`
 * no longer reading `panelsWaitOf` (its `waits` false) → `#5006 wait/check`, `#5006 wait/confirm`; `panelsWaitOf`
 * (`update-scope.ts`) ignoring `docBlockLacks` (the template already in the file) → `kept/groups`, `kept/choice`,
 * `kept/runs`; #5402: a row left out of `groups` in `main.ts`, or `themeRow` read against the file's brand alone, or the
 * guides, the specs or the cover not listed → `#5402 rows/…`; the line that names the rows dropped → `#5402 rows/…: the check names`.
 */
import { readFileSync } from 'node:fs';
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { entryFor, recordSets } from './src/as-built-ledger';
import { writeUpdatesOff } from './src/updates-off';
import { setQueued } from './src/add-queue';
import { readDocSettings, writeDocSettings } from './src/doc-settings';
import { persistInput } from './src/persist-figma';
import { emissionOf, stampEmission } from './src/theme-emission';
import { themePlans } from './src/apply-theme';
import { stampLeftOut } from './src/theme-left-out';
import { PRIMITIVE_PAGE, SEMANTIC_PAGE } from './src/style-guide';
import { guidesRunOf, readSaved } from '../studio/src/state/style-guides';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { envelope } from './agent-snippets';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { blockedDueOf, checkScopeOf, defaultTicks, dueSetsOf, keptSetsOf, offSetsOf, panelSetsOf, panelsFirstOf, setupRowOf, themeDueOf, unrecordedOf, updateDefsOf, type FileSets } from '../studio/src/state/update-file';
import { leafForDef } from './src/file-taxonomy';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/** Two lists of the Queue's rows, whatever order their kinds were written in. */
const sameRows = (a: any, b: any): boolean => !!a && !!b && same(Object.entries(a).sort(), Object.entries(b).sort());

console.log('update-file plans and runs Update file as the panel does, through the real main.ts (#4994 PR A)');

/* ── hand-typed expectations ─────────────────────────────────────────────────────────────────────────────── */
// `icon` is Not checked yet too: the icon the sets swap to stands in the file as a component named `icon/…` (Dependencies,
// below), which reads as the Icon set present with no ledger entry, as it would in a real file.
const GROUPS = { setup: 'missing', theme: 'brand', toAdd: ['tag'], due: ['skeleton'], blocked: ['tooltip'], kept: [], off: ['focus-ring'], notChecked: ['icon', 'spinner'], panels: [], guides: [], specs: [], cover: 'missing' };
const SCOPE = ['skeleton', 'tooltip'];
const UPDATES = ['skeleton'];
const REFUSED_LINE = 'Nothing was updated: the file changed since the check. Run the check again, then confirm the new one.';
const NOT_GIVEN_LINE = "Nothing was updated: that previewHash isn't one this check has given since the plugin opened. Run the check, then confirm with the previewHash it gives.";

/* ── the world ───────────────────────────────────────────────────────────────────────────────────────────── */
const BUILT = ['skeleton', 'tooltip', 'focus-ring', 'spinner'] as const;
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
const plans = new Map(BUILT.map((id) => [id, plansOf(id)] as const));
const all = [...plans.values()].flat();
const varsOf = (id: string): string[] => [...new Set(plans.get(id)!.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
const liveVars = new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']);
// The variable tooltip loses: one it binds that no other set here binds, so only tooltip is blocked.
const others = new Set(BUILT.filter((id) => id !== 'tooltip').flatMap(varsOf));
const GONE = varsOf('tooltip').find((v) => !others.has(v));
if (!GONE) throw new Error('fixture: tooltip binds no variable of its own');

type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown; findAllWithCriteria(c: Criteria): Node[] };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const pages: ShimPage[] = [];
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (name: string): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
    findAllWithCriteria(c) {
      if (c.types?.includes('COMPONENT')) shim.root.findAllWithCriteria({ types: ['COMPONENT'] });
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
  };
  pages.push(p);
  return p;
};
const page = mkPage('Components');
const shim = makeShim({
  liveVars,
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'update-file test file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { if (v === '') sharedData.delete(`${ns}:${k}`); else sharedData.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...sharedData.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
const posted: any[] = [];
const empty = async () => [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  notify: () => ({ cancel: () => undefined }),
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});
// No collections, as a file with no theme: the style-guide tables are read from them (#6134).
shim.variables.getLocalVariableCollectionsAsync = empty;
// What the sets swap to (the icon swap target, the focus ring's own name), as live components on a page of their own.
const deps = mkPage('Dependencies');
deps.parent = root;
for (const name of [SWAP_TARGET]) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}
for (const id of BUILT) {
  const r = await applyComponentPlan(plans.get(id)!, shim as never, id === 'spinner' && componentDefs.find((d) => d.id === id)?.figmaProperties?.emitAsComponents ? { emitAsComponents: true } : undefined);
  if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`);
}
const setOf = (id: string): Node | undefined => pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === id);
// The ledger: three sets built from a def that has moved since; spinner has no entry.
const moved = (id: string) => ({ ...entryFor(materializeForBrand(componentDefs.find((d) => d.id === id)!, null)), def: 'built-before-4994' });
recordSets(root as never, { skeleton: moved('skeleton'), tooltip: moved('tooltip'), 'focus-ring': moved('focus-ring') });
writeUpdatesOff(setOf('focus-ring'), 'designer');
setQueued(root as never, ['tag'], true);
writeDocSettings(root as never, { panels: false, cover: true, styleGuide: null });
liveVars.delete(GONE);
ok(!!setOf('skeleton') && !!setOf('tooltip') && !!setOf('focus-ring') && !setOf('tag'), `fixture: skeleton, tooltip and focus-ring are sets in the file, tag is not (tooltip loses ${GONE})`);

const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_DEV = false; g.PRISM3_BUILD = '2026-12-06T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
await import('./src/main');

const realTimeout = globalThis.setTimeout;
const wait = async (pred: () => any, ms = 180_000): Promise<any> => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const r = pred(); if (r) return r; await new Promise((res) => realTimeout(res, 2)); }
  return null;
};
const send = async (msg: unknown, kinds: readonly string[]): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  return wait(() => posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type)));
};
/** One `update-file` over the desktop bridge's path: its result, and whether its start was announced busy. `during`, if
 *  given, runs once the command has been announced as started, while it runs. */
const agent = async (args: Record<string, unknown>, during?: () => void, cmd = 'update-file'): Promise<{ result: any; busy: boolean }> => {
  const c = envelope(cmd, args);
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-command', command: c });
  if (during) { await wait(() => posted.some((m) => m?.type === 'agent-started' && m.id === c.id)); during(); }
  const r = await wait(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === c.id));
  return { result: r?.result, busy: posted.some((m) => m?.type === 'agent-started' && m.id === c.id && m.busy === true) };
};
const stateOf = (f: any) => Object.fromEntries(BUILT.map((id) => [id, f?.due?.[id]?.state ?? 'unrecorded']));

// The open's own reads, waited out whole.
posted.length = 0;
(shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'ui-ready' });
await wait(() => posted.some((m) => m?.type === 'hand-edits' && m.done === true));
(shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-link', on: true });

/* ── PANEL ───────────────────────────────────────────────────────────────────────────────────────────────── */
const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);
const f0 = await send({ type: 'file-sets-request' }, ['file-sets']) as FileSets & { queued: string[] };
const f = { ...f0, error: f0?.error ?? null } as FileSets;
// Theme and Set up file unticked: the run `update-file` stands for has neither step (an agent sends `apply-theme` and
// `file-setup`), and this file is not set up, where the checklist would open with both ticked.
const ticks = { ...defaultTicks(catalog, f, f0?.queued ?? null), setup: false, theme: false };
const pDue = dueSetsOf(catalog, f), pKept = keptSetsOf(catalog, f), pPanels = panelSetsOf(catalog, f, f0?.queued ?? null);
const pScope = checkScopeOf(pDue, ticks, pPanels, pKept);
const pc = await send({ type: 'update-check-request', defs: pScope }, ['update-check']);
const pBlocked = blockedDueOf(pDue, pc, false);
const panelGroups = { setup: setupRowOf(f), theme: 'brand', toAdd: f0?.queued, due: pDue.filter((id) => !pBlocked.includes(id)), blocked: pBlocked, kept: pKept, off: offSetsOf(catalog, f), notChecked: unrecordedOf(catalog, f), panels: pPanels, guides: [], specs: [...(f.specs ?? [])], cover: f.cover ?? null };
ok(sameRows(panelGroups, GROUPS) && same(pScope, SCOPE), `panel/groups: the panel's rules over main.ts's read give the groups and scope typed here (${JSON.stringify({ panelGroups, pScope })})`);

/* ── AGENT ───────────────────────────────────────────────────────────────────────────────────────────────── */
// The file's data less the agent link's own records (`prism3agent`: the link record names each command it ran).
const fileData = (): string => JSON.stringify([[...sharedData].filter(([k]) => !k.startsWith('prism3agent:')), [...pluginData]]);
const fileBefore = fileData();
const dry = await agent({});
const u = dry.result?.result?.data?.updateFile;
ok(!!u && sameRows(u?.groups, GROUPS), `agent/groups: update-file's dry run lists the groups typed here (${JSON.stringify(u?.groups ?? dry.result?.error)})`);
ok(same(u?.sets?.map((s: any) => s.def), SCOPE) && u?.previewHash === pc?.previewHash && same(u?.sets, pc?.sets),
  `agent/scope: its check covers the panel's scope, with the panel's previewHash and every set as the panel's check reads it (${JSON.stringify({ sets: u?.sets?.map((s: any) => s.def), hash: [u?.previewHash, pc?.previewHash] })})`);
ok(same(u?.updates, UPDATES) && same(updateDefsOf(ticks, pc, pPanels, pKept), UPDATES) && u?.sets?.find((s: any) => s.def === 'tooltip')?.blocked === true,
  `agent/updates: the update would act on skeleton alone, as the panel's rule says; tooltip reads blocked (${JSON.stringify({ updates: u?.updates, tooltip: u?.sets?.find((s: any) => s.def === 'tooltip')?.reasons })})`);
ok(!dry.busy && fileData() === fileBefore,
  `agent/preview: the dry run writes nothing to the file's data and is not announced as a write (busy: ${dry.busy})`);

// #5309 (the owner's decision on #4994, 2026-12-13): `update-components` with no def is an alias of `update-file`. Its
// dry run gives update-file's data and verdict, writes nothing and is not announced; with a def it is its own check.
const aliasDry = await agent({}, undefined, 'update-components');
const ad = aliasDry.result?.result?.data;
ok(aliasDry.result?.cmd === 'update-components' && !!ad?.updateFile && same(ad, dry.result?.result?.data) && same(aliasDry.result?.result?.verdict, dry.result?.result?.verdict) && !aliasDry.busy && fileData() === fileBefore,
  `#5309 alias/check: update-components with no def gives update-file's check, data and verdict alike, and writes nothing (${JSON.stringify({ keys: Object.keys(ad ?? {}), hash: [ad?.updateFile?.previewHash, u?.previewHash], groups: ad?.updateFile?.groups, error: aliasDry.result?.error })})`);
const defDry = await agent({ def: 'skeleton' }, undefined, 'update-components');
const dd = defDry.result?.result?.data;
ok(dd?.update?.mode === 'preview' && dd?.updateFile === undefined && same(dd?.update?.sets?.map((x: any) => x.def ?? x.set), ['skeleton']),
  `#5309 alias/def: update-components with a def is unchanged, its own preview of that set (${JSON.stringify({ keys: Object.keys(dd ?? {}), mode: dd?.update?.mode, sets: dd?.update?.sets?.map((x: any) => x.def ?? x.set), error: defDry.result?.error })})`);

/* ── APPLY ───────────────────────────────────────────────────────────────────────────────────────────────── */
const stale = await agent({ confirm: true, previewHash: 'not-the-check' });
const fStale = await send({ type: 'file-sets-request' }, ['file-sets']);
const sv = stale.result?.result?.verdict;
ok(sv?.headline === '✗ update refused' && String(sv?.summary).startsWith(`${NOT_GIVEN_LINE} Built from `) && stateOf(fStale).skeleton === 'due',
  `apply/stale: a confirm with a hash no check gave is refused and told so (#5622), nothing updated (${JSON.stringify({ headline: sv?.headline, summary: sv?.summary, skeleton: stateOf(fStale).skeleton })})`);
// #5309: the alias's confirm is update-file's: the same refusal, word for word, and the same data.
const aliasStale = await agent({ confirm: true, previewHash: 'not-the-check' }, undefined, 'update-components');
ok(same(aliasStale.result?.result?.verdict, stale.result?.result?.verdict) && same(Object.keys(aliasStale.result?.result?.data ?? {}).sort(), Object.keys(stale.result?.result?.data ?? {}).sort()),
  `#5309 alias/stale: update-components with no def refuses a stale confirm as update-file does, verdict and data alike (${JSON.stringify({ alias: aliasStale.result?.result?.verdict?.summary, file: sv?.summary, keys: [Object.keys(aliasStale.result?.result?.data ?? {}), Object.keys(stale.result?.result?.data ?? {})] })})`);
// #5622: each path that refuses a hash, with its own sentence. The file moves past a hash the check gave (the variable
// tooltip lost comes back, so its blocker goes): the file did change, and the line says so. A hash `update-components`
// gave for one set is not one `update-file`'s check gave. `update-components` tells the two apart the same way.
const summaryOf = (x: { result: any }): string => String(x.result?.result?.verdict?.summary ?? '');
liveVars.add(GONE);
const fileMoved = await agent({ confirm: true, previewHash: u?.previewHash });
const defGiven = dd?.update?.previewHash;
liveVars.delete(GONE);
ok(typeof u?.previewHash === 'string' && summaryOf(fileMoved).startsWith(`${REFUSED_LINE} Built from `),
  `#5622 file moved: a hash the check gave, past which the file has moved, is refused as changed since the check (${summaryOf(fileMoved).slice(0, 160)})`);
const otherCheck = await agent({ confirm: true, previewHash: defGiven });
ok(typeof defGiven === 'string' && defGiven !== u?.previewHash && summaryOf(otherCheck).startsWith(`${NOT_GIVEN_LINE} Built from `),
  `#5622 another check's hash: update-file refuses the hash update-components gave for one set as not its own (${summaryOf(otherCheck).slice(0, 160)})`);
const defNever = await agent({ def: 'skeleton', confirm: true, previewHash: 'not-the-check' }, undefined, 'update-components');
const tipGiven = (await agent({ def: 'tooltip' }, undefined, 'update-components')).result?.result?.data?.update?.previewHash;
liveVars.add(GONE);
const defMoved = await agent({ def: 'tooltip', confirm: true, previewHash: tipGiven }, undefined, 'update-components');
liveVars.delete(GONE);
ok(summaryOf(defNever).startsWith(`${NOT_GIVEN_LINE} Built from `) && typeof tipGiven === 'string' && summaryOf(defMoved).startsWith(`${REFUSED_LINE} Built from `),
  `#5622 update-components: a hash no check gave and a file that moved are each told apart (${summaryOf(defNever).slice(0, 120)} | ${summaryOf(defMoved).slice(0, 120)})`);
// While the confirm writes, the panel's own Update file run (`update-sets`) is sent: the write's hold (`guarded`) refuses
// it in the guard's words, as it would a second click. The panel's message carries a hash no check gave, so if it were
// let through it would answer as a stale update (`component-update-result`), not as a refusal.
const run = await agent({ confirm: true, previewHash: u?.previewHash }, () => {
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'update-sets', defs: ['tooltip'], previewHash: 'panel-mid-run', handEdits: 'keep' });
});
const midRun = posted.filter((m) => m?.type === 'refused' || (m?.type === 'component-update-result' && m?.headline === '✗ update refused'));
ok(midRun.length === 1 && midRun[0].type === 'refused' && midRun[0].code === 'busy' && midRun[0].agent === false && midRun[0].held === 'build-components' && midRun[0].cmd === 'build-components',
  `hold/panel: a panel Update file run sent while update-file's confirm writes is refused by the write's hold, in the guard's words (${JSON.stringify(midRun.map((m) => ({ type: m.type, code: m.code, agent: m.agent, held: m.held, cmd: m.cmd, headline: m.headline })))})`);
const rv = run.result?.result?.verdict;
const outcomes: any[] = run.result?.result?.data?.update?.outcomes ?? [];
// skeleton's drawing already matches today's plan (only its ledger entry names an earlier def), so the update finds it
// up to date and records it so: the verdict says that, in the update's own words.
ok(run.busy && rv?.headline === '✓ already up to date' && same(outcomes.map((o) => o.def), UPDATES) && String(rv?.summary ?? '').startsWith('skeleton: already up to date.\n'),
  `apply/runs: a confirm with the check's hash is announced and runs the update over skeleton alone (${JSON.stringify({ busy: run.busy, headline: rv?.headline, outcomes: outcomes.map((o) => o.def), summary: String(rv?.summary ?? '').slice(0, 200), error: run.result?.error })})`);
const fAfter = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(same(stateOf(fAfter), { skeleton: 'current', tooltip: 'due', 'focus-ring': 'off', spinner: 'unrecorded' }) && same(fAfter?.queued, ['tag']),
  `apply/after: a fresh read finds skeleton current, tooltip still due, focus-ring off, spinner not checked, tag queued (${JSON.stringify({ state: stateOf(fAfter), queued: fAfter?.queued })})`);

/* ── KEPT EDITS AND USAGE PANELS ─────────────────────────────────────────────────────────────────────────────── */
// The world moves on: spinner's entry is recorded as today's def builds it, with changes its last update held back for
// kept hand edits (Kept edits, #3421); and Documentation adds usage panels, so the sets with none are the Usage panels
// group (#3137). The held change is a literal.
const spinnerDef = materializeForBrand(componentDefs.find((d) => d.id === 'spinner')!, null);
recordSets(root as never, { spinner: { ...entryFor(spinnerDef, figmaAnatomySet(spinnerDef, { swapTarget: SWAP_TARGET })), held: { members: 1, changes: ['a change kept back'] } } });
writeDocSettings(root as never, { panels: true, cover: true, styleGuide: null });
// Hand-typed: spinner under Kept edits; the Usage panels group is the sets with no panel, less the Due sets and the queue
// (focus-ring and skeleton; tooltip is due); tooltip still blocked. The panels group is ticked by default, so its sets
// are checked and run; spinner joins only with a choice other than Keep.
const KEPT_GROUPS = { setup: 'missing', theme: 'brand', toAdd: ['tag'], due: [], blocked: ['tooltip'], kept: ['spinner'], off: ['focus-ring'], notChecked: ['icon'], panels: ['focus-ring', 'skeleton'], guides: [], specs: [], cover: 'missing' };
const KEPT_SCOPE = ['focus-ring', 'skeleton', 'tooltip'];
const KEPT_UPDATES = ['focus-ring', 'skeleton'];
const CHOSEN_SCOPE = ['focus-ring', 'spinner', 'skeleton', 'tooltip'];
const CHOSEN_UPDATES = ['focus-ring', 'skeleton', 'spinner'];
// The panel's rule lists its scope Due first, then the panels group, then the Kept edits sets run; the check reads them in
// catalog order (above).
const CHOSEN_PANEL_SCOPE = ['tooltip', 'focus-ring', 'skeleton', 'spinner'];
const CHOICE = { sets: { spinner: { handEdits: 'overwrite' } } };

// #5006 (owner decision, 2026-12-17): THE PANELS WAIT ON THE TEMPLATE. Usage panels are added, and the file has no
// `_Doc-block` and none of the four sets it is made from. The panel's Update file would build them first
// (`panelsFirstOf`: the queued Tag, the one of the four the queue holds). The agent's `update-file` runs no sets step, so
// it leaves the Usage panels group out of its update, still lists the group, and names what it left out and
// `build-components`, in its data and its verdict. Both paths agree: the sets the panel builds the template for are
// the sets the command leaves out. Every expected value is typed here.
const LACKS = ['badge', 'tag', 'list-item', 'divider'];
const LEFT_OUT = { sets: ['focus-ring', 'skeleton'], lacks: LACKS, run: 'build-components' };
const LEFT_OUT_LINE = 'Usage panels left out: focus-ring, skeleton. This file has no _Doc-block. Run build-components first (it builds badge, tag, list-item, divider and _Doc-block), then update-file again.';
// The verdict's summary, as the agent reads it, ends with the line on a line of its own, then the build clause (#2177).
const LEFT_OUT_TAIL = `\n${LEFT_OUT_LINE} Built from tree-test0000 at 2026-12-06T00:00:00Z.`;
{
  const fw = await send({ type: 'file-sets-request' }, ['file-sets']) as FileSets & { queued: string[] };
  const fwf = { ...fw, error: fw?.error ?? null } as FileSets;
  const wTicks = { ...defaultTicks(catalog, fwf, fw?.queued ?? null), setup: false, theme: false };
  const wPanels = panelSetsOf(catalog, fwf, fw?.queued ?? null);
  const wc = await send({ type: 'update-check-request', defs: checkScopeOf(dueSetsOf(catalog, fwf), wTicks, wPanels, keptSetsOf(catalog, fwf)) }, ['update-check']);
  const wPanelDefs = updateDefsOf(wTicks, wc, wPanels, keptSetsOf(catalog, fwf)).filter((id) => wPanels.includes(id));
  const wFirst = panelsFirstOf(catalog, fwf, fw?.queued ?? [], true, wPanelDefs);
  ok(same(fw?.docBlockLacks, LACKS) && same(wPanelDefs, LEFT_OUT.sets) && same(wFirst, ['tag']),
    `#5006 wait/panel: the panel's run would build the template's sets first (the queued Tag) before drawing the Usage panels group's focus-ring and skeleton (${JSON.stringify({ lacks: fw?.docBlockLacks, panelDefs: wPanelDefs, first: wFirst })})`);
  const before = fileData();
  const wDry = await agent({});
  const w0 = wDry.result?.result?.data?.updateFile;
  const wSummary = String(wDry.result?.result?.verdict?.summary ?? '');
  ok(sameRows(w0?.groups, KEPT_GROUPS) && same(w0?.updates, []) && same(w0?.panelsLeftOut, LEFT_OUT) && same(w0?.panelsLeftOut?.sets, wPanelDefs)
    && wSummary.endsWith(LEFT_OUT_TAIL) && fileData() === before,
    `#5006 wait/check: update-file lists the Usage panels group, leaves it out of the update, the same sets the panel builds the template for, and its verdict names them and build-components on its last line, ahead of the build clause (${JSON.stringify({ groups: w0?.groups?.panels, updates: w0?.updates, leftOut: w0?.panelsLeftOut, tail: wSummary.slice(-320), error: wDry.result?.error })})`);
  const wRun = await agent({ confirm: true, previewHash: w0?.previewHash });
  const wOut: any[] = wRun.result?.result?.data?.update?.outcomes ?? [];
  ok(wOut.length === 0 && String(wRun.result?.result?.verdict?.summary ?? '').endsWith(LEFT_OUT_TAIL) && fileData() === before,
    `#5006 wait/confirm: its confirm updates nothing, writes nothing, and says the same line (${JSON.stringify({ outcomes: wOut.map((o) => o.def), headline: wRun.result?.result?.verdict?.headline, tail: String(wRun.result?.result?.verdict?.summary ?? '').slice(-320), error: wRun.result?.error })})`);
}
// Then the template is in the file (a stand-in `_Doc-block`, one variant, as `test-build-completed.ts` makes it): nothing
// waits, so the Usage panels group runs, as the arms below read it. (mutation: `panelsWaitOf` ignoring `docBlockLacks`
// → `kept/groups`)
const standIn = (() => {
  const block = shim.createComponentFromNode(shim.createFrame());
  block.name = 'Type=Heading, Size=sm';
  page.appendChild(block);
  const set = shim.combineAsVariants([block], page);
  set.name = '_Doc-block';
  return set;
})();
const keptDry = await agent({});
const k0 = keptDry.result?.result?.data?.updateFile;
ok(sameRows(k0?.groups, KEPT_GROUPS) && same(k0?.sets?.map((x: any) => x.def), KEPT_SCOPE) && same(k0?.updates, KEPT_UPDATES),
  `kept/groups: with no choice, spinner is listed under Kept edits and left out; the Usage panels group is checked and runs (${JSON.stringify({ groups: k0?.groups, sets: k0?.sets?.map((x: any) => x.def), updates: k0?.updates, error: keptDry.result?.error })})`);
const keptChosen = await agent({ choices: CHOICE });
const k1 = keptChosen.result?.result?.data?.updateFile;
// The panel's own rules, with spinner's choice in the checklist (`ticks.kept`), over the same read: the same scope and hash.
const fk = await send({ type: 'file-sets-request' }, ['file-sets']) as FileSets & { queued: string[] };
const fkf = { ...fk, error: fk?.error ?? null } as FileSets;
const kTicks = { ...defaultTicks(catalog, fkf, fk?.queued ?? null), setup: false, theme: false, kept: new Map([['spinner', 'overwrite' as const]]) };
const kScope = checkScopeOf(dueSetsOf(catalog, fkf), kTicks, panelSetsOf(catalog, fkf, fk?.queued ?? null), keptSetsOf(catalog, fkf));
const kc = await send({ type: 'update-check-request', defs: kScope }, ['update-check']);
ok(same(k1?.sets?.map((x: any) => x.def), CHOSEN_SCOPE) && same(k1?.updates, CHOSEN_UPDATES) && same(kScope, CHOSEN_PANEL_SCOPE) && k1?.previewHash === kc?.previewHash,
  `kept/choice: spinner's own overwrite brings it into the check and the update, as the panel's checklist does with that choice, under the panel's hash (${JSON.stringify({ sets: k1?.sets?.map((x: any) => x.def), updates: k1?.updates, panelScope: kScope, hash: [k1?.previewHash, kc?.previewHash] })})`);
// #5309: the alias takes update-file's choices at its check too.
const aliasChosen = await agent({ choices: CHOICE }, undefined, 'update-components');
ok(same(aliasChosen.result?.result?.data, keptChosen.result?.result?.data) && same(aliasChosen.result?.result?.verdict, keptChosen.result?.result?.verdict),
  `#5309 alias/choice: update-components with no def and spinner's overwrite checks as update-file does with it (${JSON.stringify({ sets: aliasChosen.result?.result?.data?.updateFile?.sets?.map((x: any) => x.def), updates: aliasChosen.result?.result?.data?.updateFile?.updates, error: aliasChosen.result?.error })})`);
const keptRun = await agent({ confirm: true, previewHash: k1?.previewHash, choices: CHOICE });
const kOutcomes: any[] = keptRun.result?.result?.data?.update?.outcomes ?? [];
ok(keptRun.busy && same(kOutcomes.map((o) => o.def), ['focus-ring', 'spinner', 'skeleton']),
  `kept/runs: the confirm with that choice runs the update over the panels group and spinner (${JSON.stringify({ busy: keptRun.busy, outcomes: kOutcomes.map((o) => o.def), headline: keptRun.result?.result?.verdict?.headline, error: keptRun.result?.error })})`);
const fKept = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(same(stateOf(fKept), { skeleton: 'current', tooltip: 'due', 'focus-ring': 'off', spinner: 'current' }),
  `kept/after: a fresh read finds spinner current, its kept changes written (${JSON.stringify(stateOf(fKept))})`);

// The stand-in template goes again (it has one variant, so a panel drawn from it is a warning), so the Usage panels group
// waits as in the #5006 arms, and spinner's held change is recorded again: the alias arms below compare the two
// commands over spinner's update alone.
standIn.remove();
const holdSpinner = (): void => recordSets(root as never, { spinner: { ...entryFor(spinnerDef, figmaAnatomySet(spinnerDef, { swapTarget: SWAP_TARGET })), held: { members: 1, changes: ['a change kept back'] } } });
holdSpinner();
// #5309: then the alias's confirm, under its own check's hash, runs what update-file's own check and confirm run on the
// same file: the same update list, verdict and outcomes. Spinner is overwritten again, so both runs have work.
const fileCheck = await agent({ choices: CHOICE });
const aliasCheck = await agent({ choices: CHOICE }, undefined, 'update-components');
const ac = aliasCheck.result?.result?.data?.updateFile;
const aliasRun = await agent({ confirm: true, previewHash: ac?.previewHash, choices: CHOICE }, undefined, 'update-components');
// The alias's run wrote spinner; held again, the file is as update-file's own check read it.
holdSpinner();
const fileRun = await agent({ confirm: true, previewHash: fileCheck.result?.result?.data?.updateFile?.previewHash, choices: CHOICE });
const outs = (r: any) => (r.result?.result?.data?.update?.outcomes ?? []).map((o: any) => o.def);
ok(same(ac, fileCheck.result?.result?.data?.updateFile) && aliasRun.busy && aliasRun.result?.ok === true && same(outs(aliasRun), outs(fileRun)) && outs(aliasRun).length > 0
  && aliasRun.result?.result?.verdict?.headline === fileRun.result?.result?.verdict?.headline,
  `#5309 alias/runs: the alias's confirm is announced and runs update-file's update, outcomes and headline alike (${JSON.stringify({ alias: outs(aliasRun), file: outs(fileRun), headlines: [aliasRun.result?.result?.verdict?.headline, fileRun.result?.result?.verdict?.headline], error: aliasRun.result?.error ?? fileRun.result?.error })})`);

// #6134: Figma refuses the read the style-guide tables are listed from. The check says they were left out, and a confirmed run
// that is otherwise done is a warning, with Figma's words in the cause alone. With style guides kept at None nothing is owed, so
// nothing is said. (mutations: the catch keeping no error → `check`, `run`; the choice not asked → `None`; the run left ✓ → `run`)
{
  const LINE = 'Style guides were left out, because Prism3 couldn’t read the file’s variables and styles. Run update-file again.';
  // The grid styles: only the tables' read asks for them, so the check itself still reads the file.
  const host = shim as unknown as { getLocalGridStylesAsync: () => Promise<unknown> }, read = host.getLocalGridStylesAsync;
  const refuse = async <T>(run: () => Promise<T>): Promise<T> => { host.getLocalGridStylesAsync = async () => { throw new Error('figma-refused-the-read'); }; try { return await run(); } finally { host.getLocalGridStylesAsync = read; } };
  const verdict = (r: any): { ok?: boolean; headline?: string; summary?: string; completed?: boolean } => r.result?.result?.verdict ?? {};
  const said = (r: any): string => String(verdict(r).summary ?? '');
  const was = readDocSettings(root as never);
  holdSpinner();
  const check = await refuse(() => agent({ choices: CHOICE }));
  ok(said(check).includes(LINE) && !said(check).includes('figma-refused'), `#6134 check: a refused read is said, in Prism3's words (${JSON.stringify(verdict(check)).slice(0, 700)})`);
  const run = await refuse(() => agent({ confirm: true, previewHash: check.result?.result?.data?.updateFile?.previewHash, choices: CHOICE }));
  ok(outs(run).join() === 'spinner' && said(run).includes(LINE) && String(verdict(run).headline).startsWith('⚠') && verdict(run).ok === false && verdict(run).completed === true, `#6134 run: a run that updated its sets is a warning that says it (${JSON.stringify(verdict(run)).slice(0, 700)})`);
  const last = (await agent({ limit: 1 }, undefined, 'activity')).result?.result?.data?.runs?.[0];
  ok(JSON.stringify(last?.causes ?? []).includes('figma-refused') && !String(last?.summary).includes('figma-refused'), `#6134 cause: Figma's own words are in the run's cause alone (${JSON.stringify(last?.causes)})`);
  writeDocSettings(root as never, { ...was, styleGuide: { choice: 'none' } } as never);
  holdSpinner();
  const none = await refuse(() => agent({ choices: CHOICE }));
  const noneRun = await refuse(() => agent({ confirm: true, previewHash: none.result?.result?.data?.updateFile?.previewHash, choices: CHOICE }));
  ok(outs(noneRun).join() === 'spinner' && !said(none).includes('Style guides') && !said(noneRun).includes('Style guides') && String(verdict(noneRun).headline).startsWith('✓'), `#6134 None: a file that keeps no style guides is told nothing, and its run is ✓ (${verdict(noneRun).headline})`);
  writeDocSettings(root as never, was as never);
}

/* ── EVERY ROW ───────────────────────────────────────────────────────────────────────────────────────────── */
// #5402: each kind of row the Queue draws, listed by the panel and by the agent, in files where each kind is there and
// where it isn't. The panel's side is its own messages and rules; the rows are typed here. The style guides need
// collections, which the stand-in has none of.
const local = shim.variables.getLocalVariablesAsync as () => Promise<unknown[]>;
const color = (id: string, name: string, col: string, mode: string) => ({ id, name, variableCollectionId: col, resolvedType: 'COLOR', description: '', valuesByMode: { [mode]: { r: 1, g: 0, b: 0, a: 1 } } });
shim.variables.getLocalVariableCollectionsAsync = async () => [
  { id: 'C:ramp', name: 'pds3.core.color.palette', modes: [{ modeId: 'r:0', name: 'Mode 1' }], defaultModeId: 'r:0', variableIds: ['V:r'], getSharedPluginData: () => '', getPluginData: () => '' },
];
shim.variables.getLocalVariablesAsync = async () => [...await local(), color('V:r', 'ramp/100', 'C:ramp', 'r:0')];
const TABLES = ['color|C:ramp|ramp', 'typography|text-styles|body/sm'];
const BRAND = exampleBrands['aurora'] as unknown as BrandInput, OTHER = { ...BRAND, name: 'Another' };
type Rows = { setup: string | null; theme: boolean; toAdd: string[]; due: string[]; blocked: string[]; kept: string[]; off: string[]; notChecked: string[]; panels: string[]; guides: string[]; specs: string[]; cover: string | null };
const panelRows = async (input: BrandInput): Promise<Rows> => {
  const live = await send({ type: 'due-request', input, seq: 1 }, ['file-due']);
  const r0 = await send({ type: 'file-sets-request' }, ['file-sets']) as FileSets & { queued: string[] };
  const r = { ...r0, error: r0?.error ?? null } as FileSets;
  const cat = (await send({ type: 'style-guide-catalog-request' }, ['style-guide-catalog']))?.catalog;
  const d = dueSetsOf(catalog, r), p = panelSetsOf(catalog, r, r0.queued);
  const c = await send({ type: 'update-check-request', defs: checkScopeOf(d, { panels: p.length > 0 }, p) }, ['update-check']);
  const b = blockedDueOf(d, c, false);
  return { setup: setupRowOf(r), theme: !r.setUp || themeDueOf({ ...live, error: live?.error ?? null }), toAdd: r0.queued, due: d.filter((id) => !b.includes(id)), blocked: b, kept: keptSetsOf(catalog, r),
    off: offSetsOf(catalog, r), notChecked: unrecordedOf(catalog, r), panels: p, guides: [...guidesRunOf(cat, readSaved(readDocSettings(root as never).styleGuide))].map((i) => cat.tables[i].key),
    specs: [...(r.specs ?? [])], cover: r.cover ?? null };
};
const rows = async (name: string, input: BrandInput, theme: string | null, want: Omit<Rows, 'theme'>, line: string): Promise<void> => {
  const panel = await panelRows(input);
  const r = await agent({});
  const g0 = r.result?.result?.data?.updateFile?.groups;
  ok(sameRows(panel, { ...want, theme: theme !== null }) && sameRows(g0, { ...want, theme }),
    `#5402 rows/${name}: the panel's Queue and update-file list the same rows, the ones typed here (${JSON.stringify({ panel, agent: g0 ?? r.result?.error })})`);
  const said = String(r.result?.result?.verdict?.summary ?? '').split('\n').find((x) => x.startsWith('Also in the Queue'))?.replace(/ Built from .*$/, '') ?? null;
  ok(!!g0 && said === line, `#5402 rows/${name}: the check names the rows it doesn't run (${said})`);
};
// The reference an agent reads names every row the check answers with. (mutation: a row's name dropped from `update-file`'s
// description → `rows/documented`)
const described = String((JSON.parse(readFileSync(new URL('../../docs/public/reference/commands.json', import.meta.url), 'utf8')) as { agentLink: { commands: Array<{ name: string; description: string }> } })
  .agentLink.commands.find((c) => c.name === 'update-file')?.description).match(/groups \{(.*?)\}/)?.[1] ?? '';
const undocumented = Object.keys(u?.groups ?? { none: 1 }).filter((k) => !new RegExp(`(^|, )\\s*${k}\\b`).test(described));
ok(undocumented.length === 0, `#5402 rows/documented: commands.json names every row in groups (missing: ${undocumented.join(', ') || 'none'})`);
const SETS = { toAdd: ['tag'], due: [], blocked: ['tooltip'], kept: [], off: ['focus-ring'], notChecked: ['icon'] };
const NOTHING = { panels: [], guides: [], specs: [], cover: null };
const DOCS = { panels: ['focus-ring', 'skeleton'], guides: TABLES, specs: ['skeleton'], cover: 'missing' };
writeDocSettings(root as never, { panels: true, cover: true, specs: { choice: 'chosen', list: ['skeleton'] }, styleGuide: { choice: 'all' } });
persistInput(root as never, BRAND);
await rows('all of them', BRAND, 'engine', { setup: 'missing', ...SETS, ...DOCS },
  'Also in the Queue, and not run by this command: Set up file (file-setup), Theme (apply-theme), Cover (file-setup).');
writeDocSettings(root as never, { panels: false, cover: false, specs: { choice: 'none', list: [] }, styleGuide: { choice: 'none' } });
stampEmission(root as never, emissionOf(themePlans(BRAND)));
await rows('theme current', BRAND, 'setup', { setup: 'missing', ...SETS, ...NOTHING }, 'Also in the Queue, and not run by this command: Set up file (file-setup), Theme (apply-theme).');
// The token pages and one template: set up, still lacking what Set up file owns.
for (const name of [PRIMITIVE_PAGE, SEMANTIC_PAGE]) mkPage(name).parent = root;
const template = shim.createComponentFromNode(shim.createFrame());
template.name = 'a=b';
deps.appendChild(template);
shim.combineAsVariants([template], deps).name = '_Headings';
await rows('set up', BRAND, null, { setup: 'incomplete', ...SETS, ...NOTHING }, 'Also in the Queue, and not run by this command: Set up file (file-setup).');
// #6017: a font the last Theme run lacked, first still missing, then on this computer: the row is listed only then.
// (mutation: `themeRow` not asking `themeFontsNow` → `rows/a font is back`)
stampLeftOut(root as never, emissionOf(themePlans(BRAND)), [{ family: 'Rare Sans', style: 'Bold' }], new Map([['Inter', ['Regular']]]));
await rows('a font still missing', BRAND, null, { setup: 'incomplete', ...SETS, ...NOTHING }, 'Also in the Queue, and not run by this command: Set up file (file-setup).');
shim.listAvailableFontsAsync = async () => [{ fontName: { family: 'Rare Sans', style: 'Bold' } }];
await rows('a font is back', BRAND, 'fonts', { setup: 'incomplete', ...SETS, ...NOTHING }, 'Also in the Queue, and not run by this command: Set up file (file-setup), Theme (apply-theme).');
await rows('another brand on screen', OTHER, 'brand', { setup: 'incomplete', ...SETS, ...NOTHING }, 'Also in the Queue, and not run by this command: Set up file (file-setup), Theme (apply-theme).');

console.log = log;
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
