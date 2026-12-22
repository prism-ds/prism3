/**
 * #4437 — UPDATE FILE SAYS SO WHEN IT CAN'T SAVE ITS RECORD, THROUGH THE REAL `main.ts`: Update file's read, its check
 * scoped as the panel scopes it, then `update-sets`, on a host that refuses the as-built record's write.
 *
 *   npx tsx apps/plugin/test-update-record-refused.ts
 *
 * THE BUG (#4162, the owner's 2026-12-17 decision on #4437): every caller of `recordSets` swallowed a refusal
 * (`catch { /* read as due again; the next update records it * / }`). The update wrote the sets, the record didn't land,
 * so the next check read every one of them due again, and nothing said why.
 *
 * THE WORLD: three sets built under today's engine, recorded as a build before #4895 recorded them (no `desc`), so each
 * reads due for its description (the world `test-update-description-main.ts` holds). Then the host's `setPluginData`
 * refuses every `prism3:asBuilt` key, as Figma does past its plugin-data cap.
 *
 * INDEPENDENCE (docs/34): the line is typed here, the draft from #4162 with the three set names, never built by
 * `recordRefusedLine`. What is read after the run is main.ts's own next read of the file, through the panel's parser.
 *
 * Mutations this fails by name:
 *   · the refusal swallowed again (`main.ts`, `unsaved` left empty) → `record refused/said`, `record refused/warns`;
 *   · `withRecordRefused` leaves `ok` and the headline → `record refused/warns`;
 *   · a refusal said when the record landed (`unsaved` always filled) → `record saved/quiet`.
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
import { dueSetsOf, type FileSets } from '../studio/src/state/update-file';
import { leafForDef } from './src/file-taxonomy';
import { toHostMessage } from '../studio/src/write-adapter';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('Update file says so when the host refuses its record, through the real main.ts (#4437)');

const IDS = ['avatar', 'badge', 'divider'] as const;
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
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
let refuse = false;
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'template file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  // #4437: the host refuses the as-built record while `refuse` is on, as Figma refuses a value past its cap. #4154: the
  // record is in shared data.
  setSharedPluginData: (ns: string, k: string, v: string) => { if (refuse && k.startsWith('prism3:asBuilt')) throw new Error('in setSharedPluginData: value too large'); sharedData.set(`${ns}:${k}`, v); },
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
ok(!!atOpen, 'premise: main.ts read the file at open');

const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);
const states = (f: FileSets | null): string[] => IDS.map((id) => String(f?.due?.[id]?.state));

/** One update of the due sets as Update file runs it: the read, the scoped check, then the run. */
const update = async (): Promise<any> => {
  const f = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
  const scope = f ? dueSetsOf(catalog, f) : [];
  const c = await send({ type: 'update-check-request', defs: scope }, ['update-check']);
  return { scope, u: await send({ type: 'update-sets', defs: scope, previewHash: c?.previewHash, handEdits: 'keep' }, ['component-update-result']) };
};

// 1. The host refuses the record: the run writes the sets, and says the file will read them out of date.
refuse = true;
const { scope, u } = await update();
ok(IDS.every((id) => scope.includes(id)), `premise: the panel scopes the update to the three due sets (${JSON.stringify(scope)})`);
// In the run's order, as its own lines name the sets (badge, avatar, divider: the order the check scoped them).
const SAID = "Prism3 couldn't save what this update built, so these sets will read as out of date until the next update: badge, avatar and divider.";
ok(Array.isArray(u?.lines) && u.lines.includes(SAID) && String(u?.summary).includes(SAID),
  `record refused/said: the run's verdict names the three sets the file will read out of date (${JSON.stringify({ lines: u?.lines, summary: u?.summary })})`);
ok(u?.ok === false && String(u?.headline).startsWith('⚠') && (u?.causes ?? []).some((c: any) => c.kind === 'warn' && c.reasons.includes(SAID)),
  `record refused/warns: the run reads as a warning, with the line as its cause (${JSON.stringify({ ok: u?.ok, headline: u?.headline, causes: u?.causes })})`);
// The line's claim, read back: main.ts's next read lists the same three sets due.
const f1 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(states(f1).every((s) => s === 'due'), `record refused/true: the next read lists all three sets due again, as the line says (${JSON.stringify(states(f1))})`);

// 2. The host takes the record: the next update records them, says nothing of a refusal, and the file reads them current.
refuse = false;
const { u: u2 } = await update();
ok(u2?.ok === true && !(u2?.lines ?? []).some((l: string) => l.startsWith("Prism3 couldn't save")),
  `record saved/quiet: an update whose record lands says nothing of a refusal (${JSON.stringify({ ok: u2?.ok, headline: u2?.headline, lines: u2?.lines })})`);
const f2 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(states(f2).every((s) => s === 'current'), `record saved/current: after it every set reads current (${JSON.stringify(states(f2))})`);

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
