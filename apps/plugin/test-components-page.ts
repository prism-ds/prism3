/**
 * #4917 — THE FILE COMPONENTS PAGE IS LAID OUT, NOT STACKED, THROUGH THE REAL `main.ts`, UNDER THE STRICT HOST.
 *
 *   npx tsx apps/plugin/test-components-page.ts
 *
 * The owner's report: on the page Set up file builds the file's own parts onto (`↳ File Components`), many components
 * sat on top of one another. Reproduced here: `buildFileComponents` placed neither of its two sets, so `_Section-header`
 * and `_Headings` both sat at 0,0, one over the other, in every file Set up file built. Every other set on the page was
 * placed right of what the page held, each by its own copy of the rule. Now one rule places them all (`placeClear`,
 * `file-components.ts`): right of everything on the page, 160 clear, tops in line, in a row.
 *
 * THE FLOWS, each from a fresh file unless it says otherwise:
 *   1. `fresh`: Set up file. The page holds its eight nodes in the order typed below, none overlapping, 160 apart.
 *   2. `queued build`: then Link built with Update file's ask (#3308: `_Doc-block`'s four sets first, then `_Doc-block`).
 *      `_Doc-block` lands clear of the rest, and nothing already on the page moves.
 *   3. `second setup`: then Set up file again. Nothing is added and nothing moves.
 *   4. `by hand`: Set up file, Badge, Tag, List item and Divider built without the ask, then Set up file again, which
 *      builds `_Doc-block` (#846). It lands clear, and nothing moves.
 *   5. `panels first`: Set up file, Link built without the ask, then Badge, Tag, Divider and List item each built with
 *      the ask, the order #4835's panels-only run posts them in. `_Doc-block` lands clear, and nothing moves.
 *   6. `existing file`: a file set up before this fix, its `_Headings` over its `_Section-header`, both at 0,0, and its
 *      `_Label` deleted. Set up file (and Update file's Set up file step, which posts the same message) moves `_Headings`
 *      off the pair by `placeClear`, once (#4919, owner decision B; this flips #4917's pin, which held the pair as found),
 *      then rebuilds `_Label` clear of every node. Nothing else moves.
 *   7. `second run`: Set up file again on that file. Nothing moves: the pair is no longer at 0,0.
 *   8. `moved by hand`: the stacked pair dragged together off 0,0. Set up file leaves it as it found it, still stacked.
 *      Then only `_Section-header` dragged off, `_Headings` left at 0,0; and either set at 1,0, the other at 0,0.
 *      Nothing moves in any of them: the pair is tidied only when both sets sit at exactly 0,0.
 *   9. `only …`: either set of the pair deleted, the other at 0,0. Nothing moves, and the missing one is not rebuilt.
 *
 * THE HOST is #3308's (`test-update-doc-block.ts`): the shared component shim with its strict default (#3215), a fresh
 * file's pages added as properties the host lacks, and the shim's own `liveRoot` search over every page. One more opt-in,
 * `setsHug` (#4917): a template set measures what it hugs to, as on the host. Without it every template set measured 0
 * by 0, and a set placed over another read as clear, which is how the stacking passed every suite.
 *
 * INDEPENDENCE (docs/34): the page's order, the gap and the origin are literals typed here; overlap is read off the
 * shim's boxes, which the shim computes from what was built, not from where the plugin put it. "Nothing moves" compares a
 * node's position before a flow with its position after it.
 *
 * MUTATIONS, each failing by name: `placeClear(page, [sh, hd])` dropped from `buildFileComponents` (the defect) →
 * `#4917 fresh: no two top-level nodes … overlap` (`_Section-header × _Headings`), `#4917 fresh: the row starts at 0,0 …`
 * and the same overlap arm in every later flow; `placeClear(page, [set])` dropped from `ensureDocBlock` → `#4917 queued
 * build: no two …` and `… _Doc-block sits 160 right of the row …`, and `#4917 by hand: no two …`, `#4917 panels first:
 * no two …`; `placeClear` measuring none of the page (`others` empty), which stacks every set onto `_Section-header` as
 * the owner's screenshot shows → every `no two …` arm, `#4917 fresh: the page's order …` and `#4917 existing file: the
 * rebuilt _Label …`; the host's `setsHug` off (every template set 0 by 0) → every `no two …` arm, by its "unmeasured" list.
 * #4919's, in `tidyLeftoverPair`: moving both sets → `#4919 existing file: nothing already … moves`; never tidying →
 * `#4919 existing file: _Headings sits 160 right …`; dropping `_Section-header`'s 0,0 check → `#4919 only _Section-header
 * moved: nothing … moves` and `#4919 _Section-header at 1,0: nothing … moves`; allowing 1px off 0,0 → `#4919
 * _Section-header at 1,0: nothing … moves` and `#4919 _Headings at 1,0: nothing … moves`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { themePlans } from './src/apply-theme';
import { fileComponentsPageOf } from './src/file-setup';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the host: #3308's, with template sets that hug ──────────────────────────────────────────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
let pageSeq = 0;
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const posted: any[] = [];
const brand = Object.values(exampleBrands as Record<string, unknown>)[0] as BrandInput;
const plans = componentDefs.flatMap((d) => [d, materializeForBrand(d, brand)]).flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
const shim = makeShim({
  vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
  styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...themePlans(brand).textPlan.map((r) => r.name)])],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, setsHug: true }) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'fresh file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
const empty = async () => [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => { const p = mkPage(false); p.parent = root; return p; },
  createPageDivider: () => { const p = mkPage(true); p.parent = root; return p; },
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-04T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
/** Post `msg` once, as the panel does, and return its first answer of one of `kinds`. */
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
const said = (r: any): string => (r ? JSON.stringify({ type: r.type, ok: r.ok, completed: r.completed, headline: r.headline }) : 'no answer in 120 s');
const freshFile = (): void => {
  pages.splice(0);
  first.children.splice(0);
  pages.push(first);
  first.parent = root;
  pluginData.clear(); sharedData.clear();
};
const setUp = async (arm: string): Promise<void> => {
  const r = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(r?.type === 'file-setup-result' && r.ok === true, `${arm}: Set up file answers ok (${said(r)})`);
};
const build = async (arm: string, id: string, ask: boolean): Promise<void> => {
  const r = await send(ask ? { type: 'build-components', def: id, docBlock: true } : { type: 'build-components', def: id }, ['component-result']);
  ok(r?.type === 'component-result' && r.ok === true && r.completed === true, `${arm}: ${id} builds (${said(r)})`);
};

/* ── what the page holds, read off the shim ──────────────────────────────────────────────────────────────────────── */

type Box = { name: string; x: number; y: number; w: number; h: number };
const page = (): ShimPage => fileComponentsPageOf(shim as never) as unknown as ShimPage;
const boxes = (): Box[] => page().children.map((n) => ({ name: String(n.name), x: Number(n.x) || 0, y: Number(n.y) || 0, w: Number(n.width) || 0, h: Number(n.height) || 0 }));
const meet = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Every pair of top-level nodes on the page whose boxes overlap, by name. */
const overlaps = (bs: readonly Box[] = boxes()): string[] => bs.flatMap((a, i) => bs.slice(i + 1).filter((b) => meet(a, b)).map((b) => `${a.name} × ${b.name}`));
/** A node with no size cannot overlap anything, so an overlap check over it passes for nothing: every node must measure. */
const unmeasured = (): string[] => boxes().filter((b) => b.w <= 0 || b.h <= 0).map((b) => b.name);
const at = (): Map<string, string> => new Map(boxes().map((b) => [b.name, `${b.x},${b.y}`]));
/** The nodes whose position differs between two readings, for every node in the first. */
const moved = (before: Map<string, string>): string[] => { const now = at(); return [...before].filter(([n, p]) => now.get(n) !== p).map(([n, p]) => `${n} ${p} → ${now.get(n) ?? 'gone'}`); };
const clear = (arm: string): void => {
  const o = overlaps();
  ok(o.length === 0 && unmeasured().length === 0, `${arm}: no two top-level nodes on the components page overlap (${o.join(', ') || 'none'}; unmeasured: ${unmeasured().join(', ') || 'none'})`);
};
const still = (arm: string, before: Map<string, string>): void => {
  const m = moved(before);
  ok(m.length === 0, `${arm}: nothing already on the components page moves (${m.join('; ') || 'none moved'})`);
};

/* The page Set up file builds, left to right: the two file components and the furniture templates. The style-guide cells wait
   for the first style guide (#5826). */
const SETUP_ROW = ['_Section-header', '_Headings', '_Label', '_inverse-backdrop'];
const GAP = 160;

console.log('The File Components page is laid out, not stacked (#4917)');

/* ── 1. fresh: Set up file ───────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  await setUp('#4917 fresh');
  clear('#4917 fresh');
  const bs = boxes();
  const row = [...bs].sort((a, b) => a.x - b.x);
  ok(JSON.stringify(row.map((b) => b.name)) === JSON.stringify(SETUP_ROW),
    `#4917 fresh: the page's order, left to right, is the one typed here (${row.map((b) => b.name).join(', ')})`);
  const gaps = row.slice(1).map((b, i) => b.x - (row[i].x + row[i].w));
  ok(row[0]?.x === 0 && bs.every((b) => b.y === 0) && gaps.every((d) => d === GAP),
    `#4917 fresh: the row starts at 0,0, its tops in line, 160 between each node (${row[0]?.x},${row[0]?.y}; gaps ${gaps.join(', ')})`);
}

/* ── 2. queued build: Link with Update file's ask (#3308) ───────────────────────────────────────────────────────── */
{
  // #4835: a new file starts with usage panels not added; Docs' Add (the panel's `doc-settings-save`) adds them, so the
  // ask builds `_Doc-block`. A save writes no node, so the page is as Set up file left it.
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  const before = at();
  await build('#4917 queued build', 'link', true);
  ok(page().children.some((n) => n.name === '_Doc-block'), `#4917 queued build: _Doc-block is on the components page (${boxes().map((b) => b.name).join(', ')})`);
  clear('#4917 queued build');
  still('#4917 queued build', before);
  const doc = boxes().find((b) => b.name === '_Doc-block');
  const right = Math.max(...boxes().filter((b) => b.name !== '_Doc-block').map((b) => b.x + b.w));
  ok(!!doc && doc.x === right + GAP && doc.y === 0, `#4917 queued build: _Doc-block sits 160 right of the row, top in line (${doc?.x},${doc?.y}; the row ends at ${right})`);

  /* ── 3. second setup: nothing added, nothing moved ──────────────────────────────────────────────────────────────── */
  const again = at();
  await setUp('#4917 second setup');
  ok(page().children.length === again.size, `#4917 second setup: adds nothing to the components page (${page().children.length} nodes, was ${again.size})`);
  clear('#4917 second setup');
  still('#4917 second setup', again);
}

/* ── 4. by hand: the four sets built without the ask, then Set up file builds _Doc-block ───────────────────────── */
{
  freshFile();
  await setUp('#4917 by hand');
  for (const id of ['badge', 'tag', 'list-item', 'divider']) await build('#4917 by hand', id, false);
  ok(!page().children.some((n) => n.name === '_Doc-block'), `#4917 by hand: no _Doc-block before the second Set up file (${boxes().map((b) => b.name).join(', ')})`);
  // #5826: Set up file builds it only while Docs keeps a usage panel or a spec.
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: null, styleGuide: null } }, ['doc-settings']);
  const before = at();
  await setUp('#4917 by hand');
  ok(page().children.some((n) => n.name === '_Doc-block'), `#4917 by hand: Set up file builds _Doc-block (${boxes().map((b) => b.name).join(', ')})`);
  clear('#4917 by hand');
  still('#4917 by hand', before);
}

/* ── 5. panels first: #4835's order — Docs adds panels, then the template's sets are built, each with the ask ──── */
{
  freshFile();
  await setUp('#4917 panels first');
  // #4835's order: add usage panels in Docs, then the template's sets are built with the ask.
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await build('#4917 panels first', 'link', false);
  const before = at();
  for (const id of ['badge', 'tag', 'divider', 'list-item']) {
    if (componentDefs.some((d) => d.id === id) && !pages.some((p) => p.children.some((n) => n.type === 'COMPONENT_SET' && n.name === id))) await build('#4917 panels first', id, true);
  }
  ok(page().children.some((n) => n.name === '_Doc-block'), `#4917 panels first: _Doc-block is on the components page (${boxes().map((b) => b.name).join(', ')})`);
  clear('#4917 panels first');
  still('#4917 panels first', before);
}

/* ── 6. existing file: set up before this fix, then Set up file ──────────────────────────────────────────────────── */
/** A file Set up file built before #4917: its `_Headings` at 0,0, over its `_Section-header` (also at 0,0). */
const legacyFile = async (arm: string): Promise<void> => {
  freshFile();
  await setUp(arm);
  const headings = page().children.find((n) => n.name === '_Headings')!;
  headings.x = 0; headings.y = 0;
};
const drop = (name: string): void => { const kids = page().children; kids.splice(kids.findIndex((n) => n.name === name), 1); };
const STACKED = JSON.stringify(['_Section-header × _Headings']);
{
  await legacyFile('#4917 existing file');
  // And its `_Label` was deleted.
  drop('_Label');
  const before = at();
  ok(JSON.stringify(overlaps()) === STACKED,
    `#4917 existing file: the file starts with its _Headings over its _Section-header, and nothing else overlapping (${overlaps().join(', ')})`);
  await setUp('#4917 existing file');
  const label = boxes().find((b) => b.name === '_Label');
  const touching = label ? boxes().filter((b) => b.name !== '_Label' && meet(label, b)).map((b) => b.name) : ['(no _Label)'];
  ok(!!label && label.w > 0 && touching.length === 0, `#4917 existing file: the rebuilt _Label overlaps no node on the page (${touching.join(', ') || 'none'})`);
  // #4919, owner decision B: the leftover pair is moved apart. Flipped from #4917's pin, which held it as found.
  clear('#4919 existing file');
  const row = [...boxes()].sort((a, b) => a.x - b.x);
  ok(JSON.stringify(row.map((b) => b.name)) === JSON.stringify(['_Section-header', '_inverse-backdrop', '_Headings', '_Label']),
    `#4919 existing file: Set up file moves _Headings off _Section-header, to the end of the row, then builds _Label (${row.map((b) => b.name).join(', ')})`);
  const hd = row.find((b) => b.name === '_Headings');
  const ends = Math.max(...row.filter((b) => b.name !== '_Headings' && b.name !== '_Label').map((b) => b.x + b.w));
  ok(!!hd && hd.x === ends + GAP && hd.y === 0, `#4919 existing file: _Headings sits 160 right of what the page held, top in line (${hd?.x},${hd?.y}; the page ended at ${ends})`);
  before.delete('_Headings');
  still('#4919 existing file', before);

  /* ── 7. a second run: the pair is apart now, so nothing moves ─────────────────────────────────────────────────── */
  const again = at();
  await setUp('#4919 second run');
  clear('#4919 second run');
  still('#4919 second run', again);
}

/* ── 8. a pair a designer already moved: left alone, even still stacked ─────────────────────────────────────────── */
{
  await legacyFile('#4919 moved by hand');
  // Dragged together, off 0,0: no longer where Set up file put them, so it is the designer's.
  for (const n of page().children.filter((k) => k.name === '_Section-header' || k.name === '_Headings')) { n.x = -2400; n.y = 800; }
  const before = at();
  await setUp('#4919 moved by hand');
  still('#4919 moved by hand', before);
  ok(JSON.stringify(overlaps()) === STACKED, `#4919 moved by hand: Set up file leaves a pair moved off 0,0 as it found it (${overlaps().join(', ') || 'none'})`);
}
{
  // Only _Section-header dragged off 0,0; _Headings still there. The pair is not both at 0,0, so nothing moves.
  await legacyFile('#4919 only _Section-header moved');
  const sh = page().children.find((k) => k.name === '_Section-header')!;
  sh.x = -2400; sh.y = 800;
  const before = at();
  await setUp('#4919 only _Section-header moved');
  still('#4919 only _Section-header moved', before);
}
for (const [nudged, left] of [['_Section-header', '_Headings'], ['_Headings', '_Section-header']]) {
  // One set 1px off 0,0, the other at 0,0: 0,0 means exactly 0,0, so nothing moves.
  await legacyFile(`#4919 ${nudged} at 1,0`);
  page().children.find((k) => k.name === nudged)!.x = 1;
  const before = at();
  ok(before.get(nudged) === '1,0' && before.get(left) === '0,0', `#4919 ${nudged} at 1,0: the file starts with ${nudged} at 1,0 and ${left} at 0,0 (${before.get(nudged)}; ${before.get(left)})`);
  await setUp(`#4919 ${nudged} at 1,0`);
  still(`#4919 ${nudged} at 1,0`, before);
}

/* ── 9. only one of the pair: nothing to move apart ─────────────────────────────────────────────────────────────── */
for (const [kept, gone] of [['_Section-header', '_Headings'], ['_Headings', '_Section-header']]) {
  await legacyFile(`#4919 only ${kept}`);
  drop(gone);
  const before = at();
  await setUp(`#4919 only ${kept}`);
  still(`#4919 only ${kept}`, before);
  ok(!page().children.some((n) => n.name === gone), `#4919 only ${kept}: Set up file builds no ${gone} beside it (${boxes().map((b) => b.name).join(', ')})`);
}

/* ── Page 1 (#6686): a component built before Set up file ─────────────────────────────────────────────────────────── */
// The build itself removes Figma's own empty "Page 1", and its lines say so. Mutation: the call dropped from `buildOne`.
{
  freshFile();
  Object.assign(first, { remove: () => { pages.splice(pages.indexOf(first), 1); } });
  const r = await send({ type: 'build-components', def: 'divider' }, ['component-result']);
  ok(r?.completed === true && !pages.includes(first) && pages.some((p) => p.name === '↳ Divider') && (r.lines ?? []).some((l: string) => l.startsWith('Removed the empty Page 1')),
    `#6686 build: a first build with no Set up file removes the empty "Page 1" and says so (${pages.map((p) => p.name).join(', ')}; ${JSON.stringify(r?.lines)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
