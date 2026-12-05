/**
 * #4895 — A FILE WHOSE SETS HOLD THE SUMMARY ALONE, THROUGH THE REAL `main.ts`: Update file's read, its check scoped as
 * the panel scopes it, then `update-sets`, each posted as the panel posts it and read back through the panel's own parser.
 *
 *   npx tsx apps/plugin/test-update-description-main.ts
 *
 * THE OWNER'S MAC CHECK (2026-12-04, PR #4895, comment 7423699333): on a duplicate of the template, every set held the
 * summary alone with a matching Prism3 description record. The bridge's dry run (`update-plan.ts`) named a description
 * row for each set, but the panel's Update file listed none, and its run rewrote only the three sets it touched for other
 * reasons. The panel runs only the sets the as-built ledger reads due (`dueOf`), and neither the entry's def hash nor its
 * plan print sees the description: #4886 moved the composer, not a def byte, and a plan holds no description. So every
 * set read current, was never checked, and its description was never rewritten.
 *
 * THE WORLD: four sets built under today's engine and revision, recorded in the ledger as a build before #4895 recorded
 * them (no `desc`). Three hold their summary alone, with Prism3's record of it; the fourth holds a description a designer
 * typed over Prism3's. Usage panels are off in Docs, so a missing panel makes no set due and the description is the only
 * difference the file has.
 *
 * INDEPENDENCE (docs/34): the description each set should get is typed here from the def's fields
 * (summary, "Use when:", "Avoid when:"), never by `componentDescription`. What is read after the run is the shim's own
 * nodes, never the apply's report. The due read is parsed by the panel's `toHostMessage` and scoped by its `dueSetsOf`.
 *
 * Mutations this fails by name:
 *   · `dueOf`'s description arm removed (`as-built-ledger.ts`), the Mac check's world → `description/at open`,
 *     `description/due`, `description/check` and `description/run`;
 *   · `entryFor` records no `desc` → the same four;
 *   · the apply's `ledgerAfter` records the entry without its `desc` → `description/settled`;
 *   · the panel's parser drops the `description` reason (`write-adapter.ts`) → the four above and `description/settled`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { entryFor, recordSets } from './src/as-built-ledger';
import { writeDocSettings } from './src/doc-settings';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { dueSetsOf, UPDATE_COPY, type FileSets } from '../studio/src/state/update-file';
import { leafForDef } from './src/file-taxonomy';
import { toHostMessage } from '../studio/src/write-adapter';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('Update file on a file whose sets hold the summary alone, through the real main.ts (#4895)');

const SUMMARY_ONLY = ['avatar', 'badge', 'divider'] as const;
const EDITED = 'tag';
const IDS = [...SUMMARY_ONLY, EDITED] as const;
const DESIGNER = 'Our own note: use for filters on the results page.';
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
/** The text the owner approved (#4886, 2026-12-03), typed here: the summary, then the two labeled lines, no backticks. */
const composed = (id: string): string => {
  const d = defOf(id);
  return [d.summary, `Use when: ${d.ai.whenToUse}`, `Avoid when: ${d.ai.avoidWhen}`].map((l) => l.replaceAll('`', '')).join('\n');
};
const plans = new Map(IDS.map((id) => [id, figmaAnatomySet(materializeForBrand(defOf(id), null), { swapTarget: SWAP_TARGET })] as const));
const all = [...plans.values()].flat();
type PlanNode = AnatomyPlan['root'];

/* ── the host, as `test-update-renamed-main.ts` holds it ──────────────────────────────────────────────────────── */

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
  vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'template file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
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
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});

// What the sets nest or swap to, as live components on a page of their own.
const planComps = (n: PlanNode): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as PlanNode[]).flatMap(planComps),
];
const deps = mkPage('Dependencies');
for (const name of new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}
deps.parent = root;

// The file as the template held it: each set built with the summary alone as its description, which Prism3 recorded.
for (const id of IDS) {
  const r = await applyComponentPlan(plans.get(id)!, shim as never, { description: defOf(id).summary });
  if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`);
}
const setOf = (id: string): Record<string, any> | undefined => pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === id) as Record<string, any> | undefined;
// The designer's own words over Prism3's on one set; its record still names the summary, so it reads as edited.
setOf(EDITED)!.description = DESIGNER;
ok(SUMMARY_ONLY.every((id) => setOf(id)?.description === defOf(id).summary) && setOf(EDITED)?.description === DESIGNER
  && IDS.every((id) => composed(id).split('\n').length === 3 && composed(id) !== defOf(id).summary),
  `fixture: three sets hold the summary alone, one holds a designer's text (${JSON.stringify(IDS.map((id) => String(setOf(id)?.description ?? 'absent').slice(0, 40)))})`);
// The ledger as a build before #4895 recorded it: today's def, revision, engine and print, and no `desc`.
recordSets(root as never, Object.fromEntries(IDS.map((id) => {
  const { desc: _none, ...before } = entryFor(materializeForBrand(defOf(id), null), plans.get(id)!);
  return [id, before];
})));
writeDocSettings(root as never, { panels: false, cover: false });

const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-04T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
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
/** The panel's own reading of what `main.ts` posted, as the iframe receives it. */
const asPanel = (m: unknown): FileSets | null => (m ? toHostMessage({ pluginMessage: m }) as unknown as FileSets | null : null);
const whys = (f: FileSets | null): Record<string, string> => Object.fromEntries(IDS.map((id) => {
  const d = f?.due?.[id];
  return [id, d?.state === 'due' ? UPDATE_COPY.dueWhy(d) : String(d?.state)];
}));

posted.length = 0;
(shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'ui-ready' });
const atOpen = await (async () => {
  const t0 = Date.now();
  while (Date.now() - t0 < 120_000) {
    if (posted.some((m) => m?.type === 'hand-edits' && m.done === true)) return posted.find((m) => m?.type === 'file-sets' && m.partial === true) ?? null;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
})();
const open = asPanel(atOpen);
ok(IDS.every((id) => open?.due?.[id]?.state === 'due'),
  `description/at open: the read at open, from the ledger alone, reads each of the four sets due (${JSON.stringify(whys(open))})`);

const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);

// 1. The full read, as the panel reads it: every set is listed under Due, for its description.
const f0 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
const scope = f0 ? dueSetsOf(catalog, f0) : [];
ok(IDS.every((id) => scope.includes(id)) && IDS.every((id) => whys(f0)[id] === 'Due · its description changed'),
  `description/due: the panel lists all four sets under Due, each because its description changed (${JSON.stringify({ scope, why: whys(f0) })})`);

// 2. The check, scoped as Update file scopes it: the three summary-only sets each have a change; the edited one has none.
const c0 = await send({ type: 'update-check-request', defs: scope }, ['update-check']);
const checked = (id: string): any => (c0?.sets ?? []).find((x: any) => x.def === id);
ok(SUMMARY_ONLY.every((id) => checked(id) && !checked(id).blocked && !checked(id).upToDate) && checked(EDITED)?.upToDate === true,
  `description/check: the check finds a change on each summary-only set and none on the designer's (${JSON.stringify(IDS.map((id) => [id, checked(id)?.upToDate, checked(id)?.blocked]))})`);

// 3. The update, as Update file posts it, then the descriptions as the file holds them.
const u = await send({ type: 'update-sets', defs: scope, previewHash: c0?.previewHash, handEdits: 'keep' }, ['component-update-result']);
ok(SUMMARY_ONLY.every((id) => setOf(id)?.description === composed(id)) && setOf(EDITED)?.description === DESIGNER,
  `description/run: the panel's run writes the summary, "Use when:" and "Avoid when:" lines on each summary-only set, and keeps the designer's text (${JSON.stringify({ headline: u?.headline, now: IDS.map((id) => String(setOf(id)?.description ?? 'absent').split('\n').length) })})`);

// #4938: the run's headline counts the three sets it wrote, in the panel's own words for them ("3 sets updated",
// `STRIP_COPY.updated`), and not the designer's set it left; never "already up to date". Typed here. Mutation: the
// verdict's `described` arm dropped (`applyVerdict`, update-apply.ts) → `description/headline`.
ok(u?.headline === '✓ 3 sets updated' && u?.sets === 3,
  `description/headline: the panel's run reads as three sets updated (${JSON.stringify({ headline: u?.headline, sets: u?.sets })})`);

// 4. Settled: the run recorded every set it acted on, so nothing reads due again, the designer's set included.
const f1 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(IDS.every((id) => f1?.due?.[id]?.state === 'current'),
  `description/settled: after the run main.ts reads all four sets current (${JSON.stringify(Object.fromEntries(IDS.map((id) => [id, f1?.due?.[id]?.state])))})`);

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
