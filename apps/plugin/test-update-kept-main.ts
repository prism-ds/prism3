/**
 * #3421 (owner decision Q39 A) — THE KEPT RUN THROUGH THE REAL `main.ts`: Update file's check, the Theme step, the check
 * again, then `update-sets`, each posted to the plugin as the panel posts it, and the plugin's own `file-sets` answer
 * read after. 0 due, apart from the set listed under Kept edits.
 *
 *   npx tsx apps/plugin/test-update-kept-main.ts
 *
 * WHY A SECOND GATE. `test-update-kept-run.ts` drives each stage's helper (`ledgerAfter`, `seenOf`) itself, so it
 * checks the helpers, not the wiring (docs/34): reverting `main.ts`'s `acted` to record each acted set without `held`
 * passed it. This one never calls `ledgerAfter`, and `recordSets` only for the fixture's record of the build before
 * #3402: the ledger after the run is what `main.ts` wrote to the root's plugin data, and the due read is the one `main.ts` posts.
 *
 * THE WORLD is `test-update-kept-run.ts`'s: radio-control and tag built from their plans before #3402 (the selection mark
 * bound to `interactive.primary.border.*`), in a file that holds no `interactive.*.indicator.*` variable yet, and the
 * ledger recording them as built from that def. A designer recolored the ring of every checked radio-control member and
 * resized each dot by hand; Keep (the default) keeps both. The Theme step is modelled as `test-update-kept-run.ts`
 * models it: the indicator variables join the shim's live names (`liveVars`).
 *
 * THE HOST is the shared component shim with its strict default (#3215), plus what a document has and the shim lacks
 * (its pages, its data, the UI channel), as `test-update-owner-run.ts` adds them: each a new property, no host method
 * patched.
 *
 * INDEPENDENCE (docs/34): the expected states are literals; what is read is what `main.ts` posted and wrote.
 *
 * Mutations this fails by name:
 *   · `main.ts`'s `acted` built without `held` (each acted set recorded as current) → `main/kept listed`,
 *     `main/held recorded`;
 *   · `main.ts`'s `update-sets` dropping the per-set choices (`sets`) → `main/overwrite chosen`;
 *   · `ledgerAfter` keeping only this run's `held`, as before #3436 (a second Keep run records the set current) →
 *     `main/held survives a second Keep`, `main/kept after a second Keep`;
 *   · `ledgerAfter` recording a set the apply stopped inside (#3424) → `main/stopped stays due`;
 *   · `panelFormatOf` writing `{ panel: PANEL_FORMAT }` without `changed` (#2889) → `main/changed recorded`;
 *   · `panelFormatOf` writing `{ changed }` without `panel` (#3937) → `main/panel recorded`;
 *   · `updateComponents` building its ledger entries by reading Documentation's panels switch again after the apply,
 *     not the value `updateTargets` read (#3870) → `main/panel read once per run`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { NS } from './src/persist-figma';
import { entryFor, readLedger, recordSets, LEDGER_KEY } from './src/as-built-ledger';
import { choicesHeld, seenOf } from '../studio/src/state/update-file';
import { UPDATES_OFF_KEY } from './src/updates-off';
import { lastChangedKey, leadsPanel, PANEL_FORMAT } from './src/doc-panel';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log("Update file's kept run, through the real main.ts: nothing due but Kept edits (#3421)");

const IDS = ['radio-control', 'tag'] as const;
const before = (x: string): string => x.replaceAll('.indicator.', '.border.').replaceAll('/indicator/', '/border/');
const defNow = new Map(IDS.map((id) => [id, materializeForBrand(componentDefs.find((d) => d.id === id)!, null)] as const));
const defWas = new Map(IDS.map((id) => [id, JSON.parse(before(JSON.stringify(defNow.get(id)))) as ComponentDef] as const));
const plansNow = new Map(IDS.map((id) => [id, figmaAnatomySet(defNow.get(id)!, { swapTarget: SWAP_TARGET })] as const));
const plansWas = new Map(IDS.map((id) => [id, JSON.parse(before(JSON.stringify(plansNow.get(id)))) as AnatomyPlan[]] as const));
const all = [...plansNow.values(), ...plansWas.values()].flat();
const INDICATOR = [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))].filter((v) => v.includes('/indicator/'));
ok(INDICATOR.length === 3, `fixture: today's plans bind ${INDICATOR.length} indicator variables the file lacks`);

/* ── the host ─────────────────────────────────────────────────────────────────────────────────────────────── */

type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown; findAllWithCriteria(c: Criteria): Node[] };
/** Every node under `n`, as a Figma page's search walks them. */
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const pages: ShimPage[] = [];
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (name: string): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
    // A page's own search, as Figma's: its real nodes, by type and shared plugin data. The run's read searches a page at
    // a time when every page has one (`run-read.ts`), so the update reads the sets the fixture built, not references.
    findAllWithCriteria(c) {
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
  };
  pages.push(p);
  return p;
};
const page = mkPage('Components');
const liveVars = new Set([...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])), 'space/0'].filter((v) => !INDICATOR.includes(v)));
const planComps = (n: AnatomyPlan['root']): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as AnatomyPlan['root'][]).flatMap(planComps),
];
const shim = makeShim({
  liveVars,
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  // No `comps` (#1796): every component the two sets nest or swap to is a live one on the Dependencies page below, which
  // the search returns. Naming them here too put each in the file twice, and two plain components of one name are now
  // refused rather than picked between.
  page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'kept file', type: 'DOCUMENT',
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
/** What Figma sends a plugin of an edit made since its last message. The edits here land on the nodes themselves, so it goes ahead of each check. */
const edited: ((e: unknown) => void)[] = [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: (ev: string, fn: (e: unknown) => void) => { if (ev === 'documentchange') edited.push(fn); },
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});

// The components the two sets nest or swap to, as real components on a page of their own: the run's read searches a page
// at a time, so a name the shim's own search answers (`comps`) is not one the update can find.
const deps = mkPage('Dependencies');
for (const name of [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])]) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}
deps.parent = root;

// The file before the run: both sets built from their plans before #3402, and recorded so.
for (const id of IDS) {
  const r = await applyComponentPlan(plansWas.get(id)!, shim as never);
  if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`);
}
// The fixture's own record of the build before #3402; the record under test is the one main.ts writes after the run.
recordSets(root as never, Object.fromEntries(IDS.map((id) => [id, entryFor(defWas.get(id)!, plansWas.get(id)!)])));
const setOf = (id: string): Node => page.children.find((n) => n.type === 'COMPONENT_SET' && String(n.name) === id) as Node;
const RED = { type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true };
let rings = 0;
for (const m of setOf('radio-control').children as Node[]) {
  if (String(m.name).includes('selection=checked')) { (m as any).strokes = [{ ...RED }]; rings++; }
  const dot = (m.children as Node[] ?? []).find((c) => c.name === 'dot') as any;
  if (dot) { const bv = { ...(dot.boundVariables ?? {}) }; delete bv.width; delete bv.height; dot.boundVariables = bv; dot.resize?.(Number(dot.width) + 3, Number(dot.height) + 3); }
}
ok(rings === 30, `fixture: ${rings} rings recolored by hand`);

const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-11-05T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  if ((msg as { type?: string }).type === 'update-check-request') for (const fn of edited) fn({ documentChanges: [{ type: 'PROPERTY_CHANGE', node: { type: 'FRAME' }, properties: ['fills'] }] });
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const stateOf = (f: any): Record<string, string> => Object.fromEntries(IDS.map((id) => [id, String(f?.due?.[id]?.state)]));

// 0. Before the run, main.ts reads both sets due.
// #4809: usage panels added in Docs, as the add saves them (a new file has none added).
await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
const f0 = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(JSON.stringify(stateOf(f0)) === '{"radio-control":"due","tag":"due"}', `main/due before: main.ts reads both sets due (${JSON.stringify(stateOf(f0))})`);

// 1. The check, before Theme: each set is blocked only by variables Theme writes.
const c0 = await send({ type: 'update-check-request', defs: [...IDS] }, ['update-check']);
ok(Array.isArray(c0?.sets) && c0.sets.length === 2 && c0.sets.every((c: any) => c.blocked && c.themeBlocked === true),
  `main/check: before Theme, main.ts reads each set blocked only by Theme's variables (${JSON.stringify((c0?.sets ?? []).map((c: any) => [c.def, c.blocked, c.themeBlocked]))})`);

// 2. The Theme step writes the indicator variables; the update step checks again, and the run goes on.
for (const v of INDICATOR) liveVars.add(v);
const c1 = await send({ type: 'update-check-request', defs: [...IDS] }, ['update-check']);
ok(!!c1?.previewHash && IDS.every((d) => seenOf([...IDS], c0?.sets ?? [], c1?.sets ?? [])[d]?.[0] === c1.sets.find((c: any) => c.def === d)?.hash) && (c1?.sets ?? []).every((c: any) => !c.blocked),
  `main/checked again: after Theme, main.ts reads both sets unblocked under a new hash (${JSON.stringify((c1?.sets ?? []).map((c: any) => [c.def, c.blocked]))})`);

// #6631: the set's hand edits read the same before and after Theme, so a choice made over them is still sent; edited once more in
// between, it isn't. Mutation: `editsPrintOf` reading by the plan or the theme → `main/choice held`.
const of = (c: any) => choicesHeld({ 'radio-control': 'overwrite' }, c0?.sets ?? [], c?.sets ?? []);
ok(!!c0?.sets?.find((c: any) => c.def === 'radio-control')?.edits && of(c1).sets['radio-control'] === 'overwrite', `main/choice held: Theme's own write leaves an Overwrite standing (${JSON.stringify([c0, c1].map((c) => c?.sets?.map((x: any) => x.edits)))})`);
const oneMore = (setOf('radio-control').children as Node[]).find((m) => !String(m.name).includes('selection=checked')) as any, strokesWas = oneMore.strokes;
oneMore.strokes = [{ ...RED }];
const cMore = await send({ type: 'update-check-request', defs: [...IDS] }, ['update-check']);
oneMore.strokes = strokesWas;
ok(of(cMore).sets['radio-control'] === undefined && of(cMore).dropped.get('radio-control')?.choice === 'overwrite', 'main/choice dropped: one more ring recolored while Theme was written, and the Overwrite is dropped');

// 2c. #5895: A DESIGNER'S OWN PROPERTIES on tag, a set from before Prism3 recorded which it made: one linked to a layer's
// visibility on one variant, one linked to nothing. Prism3's own four are typed. Each must outlive the stopped update and
// the finished one below.
const tagProps = (): string[] => Object.entries((setOf('tag') as any).componentPropertyDefinitions as Record<string, { type: string }>).filter(([, d]) => d.type !== 'VARIANT').map(([k]) => k.split('#')[0]).sort();
// The record's last entry names the set (#6143): `set:<id>`, no property.
const madeOnTag = (): string[] => (JSON.parse((setOf('tag') as any).getSharedPluginData('prism3', 'madeProperties') || '[]') as string[]).filter((k) => !k.startsWith('set:'));
const ownBefore = tagProps();
const badgeKey = (setOf('tag') as any).addComponentProperty('Show my badge', 'BOOLEAN', true) as string;
(setOf('tag') as any).addComponentProperty('My note', 'TEXT', 'x');
const linkedTo = ((setOf('tag').children as Node[])[0].children as Node[])[0] as any;
linkedTo.componentPropertyReferences = { ...(linkedTo.componentPropertyReferences ?? {}), visible: badgeKey };
ok(ownBefore.length === 4 && tagProps().length === 6 && !madeOnTag().length, `premise: tag holds Prism3's four properties and a designer's two, with no record (${tagProps().join(', ')})`);

// 2b. #3424 — A RUN THAT STOPS INSIDE A SET: tag alone, and the host throws once on a member's content partway through
// the build's pass (`unlockAspectRatio` stands for the class of stop, as in `test-update-apply.ts`'s stop section). The
// set is left part updated, so main.ts must leave its ledger entry as it was: the set still reads due, and Update
// file's checklist still offers the update that finishes it.
const cTag = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
// #7086: a set the panel says would break more than its list named is left whole, and the result says so.
// Mutation: `more` not passed on by main.ts's `update-sets` → `main/breaks more`.
const tagC = cTag?.sets?.[0], tagWas = JSON.stringify((setOf('tag').children as Node[]).map((m) => [m.name, (m as any).getSharedPluginData(NS, STAMP_KEY)]));
const uMore = await send({ type: 'update-sets', defs: ['tag'], previewHash: cTag?.previewHash, handEdits: 'keep', seen: { tag: [tagC?.hash, tagC?.drawn] }, more: ['tag'] }, ['component-update-result']);
ok(uMore?.ok === false && /would break more/.test(String(uMore?.summary)) && JSON.stringify((setOf('tag').children as Node[]).map((m) => [m.name, (m as any).getSharedPluginData(NS, STAMP_KEY)])) === tagWas,
  `main/breaks more: main.ts leaves the set as it is, and says why (ok ${uMore?.ok}, "${String(uMore?.summary).slice(0, 200)}")`);
// Every node of tag's members counts its calls, and the 40th throws once: the run has finished some members by then.
let calls = 0;
const STOP_AT = 40;
for (const n of below(setOf('tag'))) {
  const real = (n as any).unlockAspectRatio as (() => void) | undefined;
  if (!real) continue;
  (n as any).constrainProportions = true;   // #6595: a layer with nothing locked isn't unlocked
  (n as any).unlockAspectRatio = () => { if (++calls === STOP_AT) throw new Error('in unlockAspectRatio: the host stopped'); real.call(n); };
}
const uStop = await send({ type: 'update-sets', defs: ['tag'], previewHash: cTag?.previewHash, handEdits: 'keep' }, ['component-update-result']);
const stopLine = (uStop?.lines ?? []).find((l: string) => l.startsWith('tag: stopped ('));
ok(calls >= STOP_AT && uStop?.ok === false && String(uStop.headline) === '✗ update stopped at tag' && !!stopLine,
  `premise: the update stopped inside tag's build pass, at the host's 40th call (${JSON.stringify(uStop?.headline)}; ${JSON.stringify(stopLine)})`);
const fStop = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(JSON.stringify(stateOf(fStop)) === '{"radio-control":"due","tag":"due"}',
  `main/stopped stays due: after a run that stopped inside tag, main.ts still reads tag due, not current (${JSON.stringify(stateOf(fStop))})`);

// 3. The update, as Update file posts it: Keep for every set. Checked again first: the stopped run moved tag. Running
// the update again finishes tag (#3424: the verdict's "Run Update file again to finish").
const c1b = await send({ type: 'update-check-request', defs: [...IDS] }, ['update-check']);
const u = await send({ type: 'update-sets', defs: [...IDS], previewHash: c1b?.previewHash, handEdits: 'keep' }, ['component-update-result']);
ok(u?.type === 'component-update-result' && u.ok === true && String(u.headline).includes('1 set kept edits over changes'),
  `main/update: the update answers ok, and its headline names the set that kept edits (${JSON.stringify(u?.headline)})`);
// #5866: and the panel hears it as data, through every step that adds to the verdict before it is posted.
ok(u?.look === true, `#5866 main/look: the update's answer says there is something to look at (${JSON.stringify(u?.look)})`);

// #5895. Mutation: `properties.remove` taking every property the plan lacks (`ours` not asked) → `#5895 main/kept`.
const KEPT_WORDS = '2 properties kept, as Prism3 has no record of adding them: "Show my badge", "My note"';
ok(JSON.stringify(tagProps()) === JSON.stringify([...ownBefore, 'My note', 'Show my badge'].sort()) && linkedTo.componentPropertyReferences?.visible === badgeKey,
  `#5895 main/kept: a designer's two properties outlive the update, and the linked one stays linked (${tagProps().join(', ')}; ${linkedTo.componentPropertyReferences?.visible})`);
const rowTag = c1b?.sets?.find((c: any) => c.def === 'tag');
ok(String(rowTag?.rebuilds).includes(KEPT_WORDS) && (u?.lines ?? []).some((l: string) => l.startsWith('tag: ') && l.includes(KEPT_WORDS)),
  `#5895 main/named: the check's row and the result both name them (${rowTag?.rebuilds}; ${(u?.lines ?? []).find((l: string) => l.startsWith('tag: '))})`);
// Mutation: `recordMade` dropped from the update → `#5895 main/recorded`.
ok(JSON.stringify(madeOnTag().map((k) => k.split('#')[0]).sort()) === JSON.stringify(ownBefore), `#5895 main/recorded: the update records Prism3's four as its own, and not the designer's two (${madeOnTag().join(', ')})`);

// 4. What main.ts wrote, and what it reads after: tag current, radio-control kept.
const ledger = readLedger(root as never) as Record<string, { held?: { members: number; changes: readonly string[] } }>;
const held = ledger['radio-control']?.held;
ok(!!held && held.members === 12 && ['rest', 'hover', 'pressed'].every((st) => held.changes.includes(`border → color/interactive/primary/indicator/${st}`)) && !ledger.tag?.held,
  `main/held recorded: main.ts recorded what radio-control's kept edits hold back, and nothing on tag (${JSON.stringify(held)})`);
// #2889 / #3937 — THE PANEL FIELDS main.ts WRITES: the usage panels are added (#4809: saved above), tag leads its panel and
// radio-control does not. So tag's entry, written by the update, carries today's panel format (#3205) and its "Last
// changed in" block's key (#2889), and radio-control's carries neither. Built by hand, as the doc-panel arms build it,
// the entry cannot see `panelFormatOf` drop a field; read from the root, it can.
const tagEntry = ledger.tag as { panel?: unknown; changed?: unknown } | undefined;
const rcEntry = ledger['radio-control'] as { panel?: unknown; changed?: unknown } | undefined;
ok(leadsPanel('tag') && !leadsPanel('radio-control') && typeof tagEntry?.changed === 'string' && tagEntry.changed !== ''
  && tagEntry.changed === lastChangedKey('tag') && rcEntry?.changed === undefined,
  `main/changed recorded: #2889: main.ts recorded tag's "Last changed in" key, and none on radio-control (${JSON.stringify({ tag: tagEntry?.changed, want: lastChangedKey('tag'), rc: rcEntry?.changed })})`);
ok(tagEntry?.panel === PANEL_FORMAT && PANEL_FORMAT > 0 && rcEntry?.panel === undefined,
  `main/panel recorded: #3937: main.ts recorded tag's panel format, and none on radio-control (${JSON.stringify({ tag: tagEntry?.panel, want: PANEL_FORMAT, rc: rcEntry?.panel })})`);
const f1 = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(JSON.stringify(stateOf(f1)) === '{"radio-control":"kept","tag":"current"}',
  `main/kept listed: after the run main.ts reads tag current and radio-control kept, nothing due (${JSON.stringify(stateOf(f1))})`);

// 4b. #3436 — A SECOND KEEP RUN: radio-control checked and updated again under the default Keep, no per-set choice, as an
// agent's `update-components` or a later run's default sends it. The first run stamped its members with today's plan,
// so this dry run reads no conflict, yet the designer's rings still keep the indicator binding out. The set stays kept.
const cK = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
const uK = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: cK?.previewHash, handEdits: 'keep' }, ['component-update-result']);
const ringsRed = (setOf('radio-control').children as Node[]).filter((m) => String(m.name).includes('selection=checked') && JSON.stringify((m as any).strokes ?? []).includes('"r":0.8')).length;
ok(uK?.ok === true && cK?.sets?.[0]?.handEdited === 30 && ringsRed === 30,
  `premise: the second Keep run answers ok, its check still reads 30 variants edited by hand, and all 30 rings still hold the designer's red (${JSON.stringify({ headline: uK?.headline, handEdited: cK?.sets?.[0]?.handEdited, ringsRed })})`);
const heldK = (readLedger(root as never) as Record<string, { held?: { members: number; changes: readonly string[] } }>)['radio-control']?.held;
ok(!!heldK && heldK.members === 12 && ['rest', 'hover', 'pressed'].every((st) => heldK.changes.includes(`border → color/interactive/primary/indicator/${st}`)),
  `main/held survives a second Keep: radio-control's entry still records what its kept edits hold back (${JSON.stringify(heldK)})`);
const fK = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(JSON.stringify(stateOf(fK)) === '{"radio-control":"kept","tag":"current"}',
  `main/kept after a second Keep: main.ts still reads radio-control kept, not current (${JSON.stringify(stateOf(fK))})`);

// 5. The Kept edits group's own choice: Overwrite for radio-control alone rides `sets`, and the set reads current after.
const c2 = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
const u2 = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: c2?.previewHash, handEdits: 'keep', sets: { 'radio-control': 'overwrite' } }, ['component-update-result']);
const f2 = await send({ type: 'file-sets-request' }, ['file-sets']);
// Read off the host: every checked member's ring now holds the plan's indicator binding, not the designer's red.
const checked = (setOf('radio-control').children as Node[]).filter((m) => String(m.name).includes('selection=checked'));
const ringBound = checked.filter((m) => JSON.stringify((m as any).strokes ?? []).includes('indicator')).length;
ok(u2?.ok === true && f2?.due?.['radio-control']?.state === 'current' && ringBound === 12,

  `main/overwrite chosen: Overwrite chosen for the kept set alone replaces its edits: the 12 rings Prism3 binds to the indicator hold it, and the set reads current (${JSON.stringify({ headline: u2?.headline, state: f2?.due?.['radio-control']?.state, ringBound })})`);

// 5b. #5484 (Q-HE2 A) — STOP LISTING, as the panel sends it: Keep, with the variants it was pressed on. Two rings recolored again, one of them named; the
// 7 is no variant's name. Mutation: `keptChoices` dropping `unlist` → `main/stop listing`; the panel's check not asked for its list → the same.
{
  const [one, two] = checked.slice(0, 2) as any[];
  const RED2 = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0.1, b: 0.1 } }];
  one.strokes = RED2; two.strokes = RED2;
  const c = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
  const u5 = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: c?.previewHash, handEdits: 'keep', sets: { 'radio-control': { unlist: [one.name, 7] } } }, ['component-update-result']);
  const c5 = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
  const members = (x: any): string => JSON.stringify((x?.sets?.[0]?.list ?? []).map((e: any) => e.member).sort());
  ok(members(c) === JSON.stringify([one.name, two.name].sort()) && u5?.ok === true && members(c5) === JSON.stringify([two.name]) && [one, two].every((m) => JSON.stringify(m.strokes).includes('"r":0.8')),
    `#5484 main/stop listing: of two recolored rings, the one named is kept and no longer listed, and the other is kept and still listed (${members(c)}; ${u5?.headline}; ${members(c5)})`);
  // And back to Prism3's: changed again, the one that stopped being listed is an edit like any other, which Use Prism3's replaces.
  one.strokes = [{ ...RED2[0], color: { r: 0, g: 1, b: 0 } }];
  const c6 = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
  await send({ type: 'update-sets', defs: ['radio-control'], previewHash: c6?.previewHash, handEdits: 'keep', sets: { 'radio-control': 'overwrite' } }, ['component-update-result']);
  ok(members(c6) === JSON.stringify([one.name, two.name].sort()) && [one, two].every((m) => JSON.stringify(m.strokes).includes('indicator')), `#5484 main/edited again: a ring that stopped being listed is listed once it changes again, and Use Prism3's puts both back (${members(c6)})`);
}

// 6. #3870 — USAGE PANELS ADDED MID-RUN (#4809: the switch's "on" is now Docs' add): usage panels not added, tag checked
// and updated, and Docs' add posted while the update runs. #4541 (owner decision 2026-12-17: refuse): that save is refused
// while the run holds the file, so the record stays not-added and the host says so once; the same save after the run is
// kept. The run drew no panel for tag, so the entry it writes must not claim today's panel format: tag reads due for its
// panel. Before #3870's fix, `ledgerNow` read the switch a second time, after the apply, and recorded `panel`; #4541 now
// closes that race at the door. Mutation: `refusedWhileHeld`'s check dropped from `saveDocs` → `main/docs refused mid-run`.
// The world: tag's entry carries no panel stamp yet, as a set recorded before its panel was ever checked (the run above
// stamped one, which `recordSets` keeps through a later run that records none). Written to the root directly: the
// fixture's state, not a record under test.
const stored = JSON.parse(sharedData.get(`prism3:${LEDGER_KEY}`) ?? '{}') as { sets?: Record<string, { panel?: unknown; changed?: unknown }> };
if (stored.sets?.tag) { delete stored.sets.tag.panel; delete stored.sets.tag.changed; }
sharedData.set(`prism3:${LEDGER_KEY}`, JSON.stringify(stored));
ok(readLedger(root as never).tag?.panel === undefined, 'fixture: tag recorded with no panel format before the run');
const post = (m: unknown): void => (shim.ui as { onmessage: (m: unknown) => void }).onmessage(m);
// #4809: nothing un-adds panels, so a Docs save cannot turn them off (`saveDocSettings`). The not-added record is the
// fixture's state, as a file whose panels were turned off before #4809 holds it, written to the root's shared data
// directly; the save mid-run below is Docs' add.
const notAdded = JSON.stringify({ panels: false, cover: true, styleGuide: null, panelsAdded: false });
sharedData.set('prism3:prism3:docSettings', notAdded);
const notes: string[] = [];
shim.notify = (message: string) => { notes.push(message); return { cancel: () => undefined }; };
const cOff = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
posted.length = 0;
post({ type: 'update-sets', defs: ['tag'], previewHash: cOff?.previewHash, handEdits: 'overwrite' });
await new Promise((res) => realTimeout(res, 0));
const midRun = !posted.some((m) => m?.type === 'component-update-result');
post({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } });
let uOff: any = null;
for (const t0 = Date.now(); !uOff && Date.now() - t0 < 120_000; await new Promise((res) => realTimeout(res, 2))) uOff = posted.find((m) => m?.type === 'component-update-result');
ok(midRun && uOff?.ok === true, `premise: Docs' add was posted while tag's update ran, and the update answered ok (${JSON.stringify({ midRun, headline: uOff?.headline })})`);
const docsMid = posted.find((m) => m?.type === 'doc-settings');
ok(sharedData.get('prism3:prism3:docSettings') === notAdded && notes.length === 1 && / is already running\. Try again when it finishes\.$/.test(notes[0]) && docsMid?.error === undefined && docsMid?.settings?.panels === false,
  `main/docs refused mid-run: Docs' add while the update holds the file is refused: the record is unchanged, the host says the run is going once, and the panel is answered with the record as kept (${JSON.stringify({ notes, docsMid, record: sharedData.get('prism3:prism3:docSettings') })})`);
delete shim.notify;
post({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } });
await new Promise((res) => realTimeout(res, 0));
const tagOff = (readLedger(root as never) as Record<string, { panel?: unknown; changed?: unknown }>).tag;
const fOff = await send({ type: 'file-sets-request' }, ['file-sets']);
// #4809: tag has no panel, so the read lists it for one (`unpaneled`) and it reads current, not due for a panel it lacks.
ok(tagOff?.panel === undefined && tagOff?.changed === undefined && fOff?.due?.tag?.state === 'current' && (fOff?.unpaneled ?? []).includes('tag'),
  `main/panel read once per run: an update that drew no panel records no panel format, so tag is listed for its panel (${JSON.stringify({ panel: tagOff?.panel, changed: tagOff?.changed, due: fOff?.due?.tag, unpaneled: fOff?.unpaneled })})`);

// 7. #5895: A BUILD RECORDS WHAT IT MADE, so the set's first update already knows. Divider, built by main.ts. Mutation:
// `recordMade` dropped from the build → `#5895 main/build recorded`.
await send({ type: 'build-components', def: 'divider' }, ['component-result']);
const divider = pages.flatMap((p) => p.children).find((n) => n.type === 'COMPONENT_SET' && String(n.name) === 'divider') as any;
const dividerProps = Object.entries((divider?.componentPropertyDefinitions ?? {}) as Record<string, { type: string }>).filter(([, d]) => d.type !== 'VARIANT').map(([k]) => k).sort();
const dividerMade = (JSON.parse(divider?.getSharedPluginData('prism3', 'madeProperties') || '[]') as string[]).filter((k) => !k.startsWith('set:')).sort();
ok(dividerProps.length > 0 && JSON.stringify(dividerMade) === JSON.stringify(dividerProps), `#5895 main/build recorded: main.ts records every property a build made (${dividerMade.join(', ')} of ${dividerProps.join(', ')})`);
// A Build over that set (#5915 review, finding 2): what it adds back is recorded, and a designer's own under one of
// Prism3's names is not. Mutations: the keys read after the build → `#5895 main/rebuild recorded`; every property there
// claimed → `#5895 main/rebuild not claimed`.
const madeOnDivider = (): string[] => JSON.parse(divider.getSharedPluginData('prism3', 'madeProperties') || '[]');
const labelKey = (): string => Object.keys(divider.componentPropertyDefinitions).find((k) => k.startsWith('label#'))!;
const firstLabel = labelKey();
divider.addComponentProperty('Keep me', 'BOOLEAN', true); divider.deleteComponentProperty(firstLabel);
divider.setSharedPluginData('prism3', 'madeProperties', JSON.stringify([...madeOnDivider(), `kept${Object.keys(divider.componentPropertyDefinitions).find((k) => k.startsWith('Keep me#'))!.replace(/^[^#]*/, '')}`]));
await send({ type: 'build-components', def: 'divider' }, ['component-result']);
ok(labelKey() !== firstLabel && madeOnDivider().includes(labelKey()), `#5895 main/rebuild recorded: a property a Build adds to a set already there is recorded (${labelKey()}; ${madeOnDivider().join(', ')})`);
divider.deleteComponentProperty(labelKey());
const theirs = divider.addComponentProperty('label', 'TEXT', 'mine') as string;
await send({ type: 'build-components', def: 'divider' }, ['component-result']);
ok(labelKey() === theirs && !madeOnDivider().includes(theirs), `#5895 main/rebuild not claimed: a designer's own property under Prism3's name isn't recorded by a Build (${theirs}; ${madeOnDivider().join(', ')})`);
// 8. #5891 — EDITS MADE AFTER A STOPPED UPDATE. Tag is made due again (every stamp on another plan), the run stops inside
// its build pass as in 2b, and a designer then works on two variants it hadn't finished: a red stroke on one, a layer of
// their own on another. The next check must count both, and Keep must leave both. EXPECTED is typed; ACTUAL is what
// main.ts posts and the set's own nodes. Mutation: the record of how a stop left each variant dropped (`leaveMembers` a
// no-op) → `#5891 main/check`, `#5891 main/kept`.
const tagMembers = (): any[] => setOf('tag').children as any[];
const stampOf = (m: any): string => m.getSharedPluginData('prism3', 'memberStamp');
for (const m of tagMembers()) m.setSharedPluginData('prism3', 'memberStamp', stampOf(m).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
const cAgain = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
let left = 0;
for (const n of below(setOf('tag'))) {
  const real = (n as any).unlockAspectRatio as (() => void) | undefined;
  if (real) (n as any).constrainProportions = true;
  if (real) (n as any).unlockAspectRatio = () => { if (++left === STOP_AT) throw new Error('in unlockAspectRatio: the host stopped'); real.call(n); };
}
const uAgain = await send({ type: 'update-sets', defs: ['tag'], previewHash: cAgain?.previewHash, handEdits: 'keep' }, ['component-update-result']);
const cClean = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
ok(String(uAgain?.headline) === '✗ update stopped at tag' && cClean?.sets?.[0]?.handEdited === cAgain?.sets?.[0]?.handEdited,
  `#5891 main/no false edit: after a stop, the check reads none of the update's own writes as a hand edit (${uAgain?.headline}; ${cAgain?.sets?.[0]?.handEdited} before, ${cClean?.sets?.[0]?.handEdited} after)`);
const unfinished = tagMembers().filter((m) => m.getSharedPluginData('prism3', 'memberUpdating'));
const [reachedOne, lastOne] = [unfinished[0], unfinished[unfinished.length - 1]];
reachedOne.strokes = [{ ...RED }];
const badge = shim.createFrame(); badge.name = 'my badge'; lastOne.appendChild(badge);
const cEdits = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
ok(cEdits?.sets?.[0]?.handEdited === (cClean?.sets?.[0]?.handEdited ?? 0) + 2, `#5891 main/check: the next check counts both variants as edited by hand (${cEdits?.sets?.[0]?.handEdited} of ${unfinished.length} unfinished)`);
const uEdits = await send({ type: 'update-sets', defs: ['tag'], previewHash: cEdits?.previewHash, handEdits: 'keep' }, ['component-update-result']);
ok(JSON.stringify(reachedOne.strokes).includes('"r":0.8') && (lastOne.children as Node[]).some((c) => c.name === 'my badge'),
  `#5891 main/kept: with Keep, the next run leaves the red stroke and the added layer (${JSON.stringify(reachedOne.strokes).slice(0, 60)}; ${(lastOne.children as Node[]).map((c) => c.name).join(', ')}; ${uEdits?.lines?.[0]})`);
ok(tagMembers().filter((m) => m !== lastOne).every((m) => !m.getSharedPluginData('prism3', 'memberUpdating') && !m.getSharedPluginData('prism3', 'memberLeftAt')),
  '#5891 main/finished: every other variant is finished, with no mark and no record of the stop left on it');

// 9. #5890 — THE ISSUE'S OWN STEPS: both sets due, and when the first reading of the run's writing arrives, a designer
// gives one tag variant a red stroke and a layer of their own. EXPECTED is typed; ACTUAL is the node, the posted result, the
// next check and what main.ts reads due. Mutation: the build asked to write every variant whatever changed (`begin` always
// true) → `#5890 main/kept`, `#5890 main/named`. The run above turned tag's updates off for the added layer: both go first.
badge.remove?.(); (setOf('tag') as any).setSharedPluginData('prism3', UPDATES_OFF_KEY, '');
for (const id of IDS) for (const m of setOf(id).children as any[]) m.setSharedPluginData('prism3', 'memberStamp', stampOf(m).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
recordSets(root as never, Object.fromEntries(IDS.map((id) => [id, entryFor(defWas.get(id)!, plansWas.get(id)!)])));
const cBoth = await send({ type: 'update-check-request', defs: [...IDS] }, ['update-check']);
const editedBefore = cBoth?.sets?.find((c: any) => c.def === 'tag')?.handEdited ?? 0;
const mine = tagMembers().find((m) => m !== reachedOne && m !== lastOne && !JSON.stringify(m.strokes ?? []).includes('"r":0.8,'))!;
let editedAt = '';
const uiPost = shim.ui.postMessage;
shim.ui.postMessage = (m: any) => {
  if (!editedAt && m?.type === 'run-progress' && m.phase === 'work') {
    editedAt = String(m.item);
    mine.strokes = [{ ...RED }];
    const own = shim.createFrame(); own.name = 'my badge'; mine.appendChild(own);
  }
  uiPost(m);
};
const uMid = await send({ type: 'update-sets', defs: [...IDS], previewHash: cBoth?.previewHash, handEdits: 'keep' }, ['component-update-result']);
shim.ui.postMessage = uiPost;
ok(editedAt !== '' && JSON.stringify(mine.strokes).includes('"r":0.8') && (mine.children as Node[]).some((c) => c.name === 'my badge'),
  `#5890 main/kept: an edit made as the run began writing (${editedAt}) outlives it, the red stroke and the added layer both (${(mine.children as Node[]).map((c) => c.name).join(', ')})`);
const midLine = (uMid?.lines ?? []).find((l: string) => l.startsWith('tag: ') && l.includes('changed while Update file was running')) ?? '';
ok(midLine.includes(String(mine.name)) && midLine.includes('1 variant left') && uMid?.ok === false, `#5890 main/named: the result names the variant left, and isn't a plain ✓ (${uMid?.headline}; ${midLine})`);
const midSet = uMid?.results?.find((x: any) => x.def === 'tag');
ok(midSet?.did === 'check', `#5890, #6419 main/results: the set's own result says it has something left to look at, as the run does (${JSON.stringify(midSet)})`);
const cMid = await send({ type: 'update-check-request', defs: ['tag'] }, ['update-check']);
const fMid = await send({ type: 'file-sets-request' }, ['file-sets']);
ok(cMid?.sets?.[0]?.handEdited === editedBefore + 1 && stateOf(fMid).tag === 'due', `#5890 main/next: the next check counts it as edited by hand, and tag is still offered (${editedBefore} → ${cMid?.sets?.[0]?.handEdited}; ${stateOf(fMid).tag})`);

// 10. #6419, #6418 — A SET KEPT WHOLE FOR AN EDIT IS NOT A FAILED RUN. Radio-control is current, and a designer renames one
// layer in one variant, so the update has nothing it can write there. EXPECTED is typed; ACTUAL is what main.ts posts and
// the set's own node. Mutations: `keptWhole` always false → `#6419 main/kept whole`, `#6419 main/results`; `editsIn`
// counting every path → `#6419 main/results`; `onVersion.say` never set → `#6419 main/version`; the lines naming each
// kept variant dropped → `#6418 main/named`.
const renamedIn = (setOf('radio-control').children as any[]).find((m) => m.children?.length);
const wasNamed = String(renamedIn.children[0].name);
renamedIn.children[0].name = 'my layer';
const cR = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
const uR = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: cR?.previewHash, handEdits: 'keep' }, ['component-update-result']);
ok(cR?.sets?.[0]?.handEdited === 1 && uR?.ok === true && uR.completed === true && !(uR.causes ?? []).length && String(uR.headline) === '✓ 1 set left as it is, edits kept',
  `#6419 main/kept whole: a run that kept a renamed layer finished, and says so (${JSON.stringify({ edited: cR?.sets?.[0]?.handEdited, ok: uR?.ok, completed: uR?.completed, headline: uR?.headline })})`);
ok(JSON.stringify(uR?.results) === '[{"def":"radio-control","did":"left","edits":1,"turnedOff":true}]',
  `#6419 main/results: the set's own result says it was left for one edit, and that its updates are off now (${JSON.stringify(uR?.results)})`);
ok(renamedIn.children[0].name === 'my layer' && (uR?.lines ?? []).some((l: string) => l.startsWith('radio-control: ') && l.includes(String(renamedIn.name)) && l.includes('kept as you edited it')),
  `#6418 main/named: the renamed layer is still named so (was ${wasNamed}), and the result names its variant (${(uR?.lines ?? []).find((l: string) => l.includes('kept as you'))})`);
const vAt = posted.findIndex((m) => m?.type === 'version-saved'), rAt = posted.findIndex((m) => m?.type === 'component-update-result');
ok(vAt >= 0 && vAt < rAt && posted[vAt].title === 'Saved before Prism3 updated Radio.Control', `#6419 main/version: the panel is told the saved version's title, before the result (${JSON.stringify(posted[vAt])})`);

// 11. #7098 — A SET WITH AN EDIT PRISM3 KNOWS OF, AND A VARIANT IT HAS NO RECORD OF. "Overwrite not checked", as the panel posts it for that set, writes the second and keeps
// the first. EXPECTED is typed; ACTUAL is the two nodes. Mutation: `keptChoices` in main.ts not knowing `unrecorded`, or sending it as Overwrite → `#7098 main/not checked alone`.
(setOf('radio-control') as any).setSharedPluginData('prism3', UPDATES_OFF_KEY, '');
renamedIn.children[0].name = wasNamed;
const [known, bare] = (setOf('radio-control').children as any[]).filter((m) => m !== renamedIn).slice(-2);
known.strokes = [{ ...RED }]; bare.opacity = 0.5; bare.setSharedPluginData('prism3', 'memberAsBuilt', '');
const cU = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
const uW = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: cU?.previewHash, handEdits: 'keep' }, ['component-update-result']), stayed = bare.opacity === 0.5;
const cV = await send({ type: 'update-check-request', defs: ['radio-control'] }, ['update-check']);
const uV = await send({ type: 'update-sets', defs: ['radio-control'], previewHash: cV?.previewHash, handEdits: 'keep', sets: { 'radio-control': 'unrecorded' } }, ['component-update-result']);
ok(cU?.sets?.[0]?.noBaseline === 1 && stayed && String(uW?.headline).includes('not updated') && bare.opacity !== 0.5 && !!bare.getSharedPluginData('prism3', 'memberAsBuilt') && JSON.stringify(known.strokes).includes('"r":0.8'),
  `#7098 main/not checked alone: with no choice the set waits; with this one the variant is written and the edit beside it stays (${JSON.stringify([cU?.sets?.[0]?.noBaseline, uW?.headline, uV?.headline, bare.opacity])})`);

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
