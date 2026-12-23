/**
 * The resumable file facts scan's two steps (#2853), shared by every way of running it: the bridge command `scan-facts`
 * (`scan-facts.ts`, run state kept in the plugin's memory), Start's scan (`panel-scan.ts`, #2075 S2) and the `use_figma` capture
 * (`tools/file-seed-comparison/scan-runtime.ts`, which bundles this module). Moved here from `scan-runtime.ts` so the
 * two paths run the same code, not two copies of it.
 *
 *   · `factsDefs`: resolves the scope and lists every local variable, collection and style (a definitions part over no
 *     pages), plus the plan: the pages in scope, in file order, with each page's named layers for a layer scope. For
 *     the whole file, or a list of page ids only, it loads no page; `selection` loads the current page; a list naming
 *     any layer id loads every page, as the one-pass scan does, because a layer id can sit on any page.
 *   · `factsBatch`: loads one page and walks its top-level layers (or its named layers) from `from`, one usage part per
 *     layer, until `to`, or, with no `to`, until the time budget is spent (always at least one layer). The walk starts
 *     fresh at each top-level layer (`file-facts.ts`, THE RESUMABLE SCAN), so where a batch stops moves no count.
 *
 * `assembleFacts(mergeFactsParts([defs.part, ...every batch's part]), defs.scope)` is the one-pass report, byte for
 * byte (`scan-script.ts selftest`, `test-scan-facts.ts`).
 *
 * READ-ONLY, as the one-pass scan is: it loads pages and reads. It never changes the selection or the current page.
 * Main thread only. Both released plugins carry it since #2075 S2 (Q-SA11 A, `lint-release-bundle.ts`).
 */
import { figmaFactsSource, type FactsHost, type ScopeChoice } from './file-facts-figma';
import { mergeFactsParts, scanFactsPart, type FactsPage, type FactsPart, type FactsScope, type ScanTick } from '@prism3/engine/figma';

export type PlanPage = { page: string; index: number; roots: string[] | null };
export type FactsDefs = { scope: FactsScope; plan: PlanPage[]; part: FactsPart };
export type BatchArgs = { name: string; page: string; index: number; roots: string[] | null; from: number; to?: number; budget: number };
export type BatchMeta = { name: string; page: string; from: number; to: number; total: number; ids: string; ms: number };
export type FactsBatch = { meta: BatchMeta; out: { kind: 'batch'; page: string; index: number; from: number; to: number; part: FactsPart } };

/** FNV-1a over UTF-16 code units, as hex. The same function as `scan-script.ts`'s, which inlines its own copy. */
export const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

/**
 * Where to cut `text` so each slice costs at most `budget` bytes, each character counted at its widest JSON form
 * so a slice fits whether its host sends UTF-8 or ASCII-escaped JSON: a quote or backslash 2, a control character 2 or 6,
 * any non-ASCII UTF-16 unit 6 (its `\uXXXX` escape). Used by `scan-facts.ts`, and inlined by `scan-script.ts` into its
 * printed scripts with `toString()`, so it must stay one self-contained function declaration. Returns the cut points, first 0 and last `text.length`; a surrogate pair is never split.
 */
export function sliceCuts(text: string, budget: number): number[] {
  const cuts = [0];
  let cost = 0;
  for (let i = 0; i < text.length;) {
    const u = text.charCodeAt(i);
    const pair = u >= 0xd800 && u <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff;
    const w = pair ? 2 : 1;
    const c = pair ? 12 : u === 0x22 || u === 0x5c ? 2 : u < 0x20 ? (u === 8 || u === 9 || u === 10 || u === 12 || u === 13 ? 2 : 6) : u < 0x80 ? 1 : 6;
    if (cost + c > budget && i > cuts[cuts.length - 1]) { cuts.push(i); cost = 0; }
    cost += c;
    i += w;
  }
  if (cuts[cuts.length - 1] !== text.length || text.length === 0) cuts.push(text.length);
  return cuts;
}

type Page = FactsHost['root']['children'][number];
/** The host with only these pages in its root, so the adapter loads and reads nothing else. */
const narrowed = (host: FactsHost, pages: readonly Page[]): FactsHost => ({
  variables: host.variables,
  getLocalPaintStylesAsync: () => host.getLocalPaintStylesAsync(),
  getLocalTextStylesAsync: () => host.getLocalTextStylesAsync(),
  getLocalEffectStylesAsync: () => host.getLocalEffectStylesAsync(),
  getLocalGridStylesAsync: () => host.getLocalGridStylesAsync(),
  getStyleByIdAsync: (id) => host.getStyleByIdAsync(id),
  root: { children: pages },
  currentPage: host.currentPage,
});

export async function factsDefs(host: FactsHost, scope: ScopeChoice): Promise<FactsDefs> {
  // The whole file, or a list of page ids only, needs page ids and names: shells, so no page loads. `scopePages` reads
  // nothing else for either: it searches page children only for an id that is not a page id (#2853 review).
  const pageIds = new Set(host.root.children.map((p) => p.id));
  const pagesOnly = scope.from === 'whole-file' || (scope.from === 'ids' && scope.ids.length > 0 && scope.ids.every((id) => pageIds.has(id)));
  const shells = pagesOnly ? host.root.children.map((p) => ({ id: p.id, name: p.name, children: [] as FactsPage['children'] })) : null;
  const src = await figmaFactsSource(shells ? narrowed(host, shells) : host, scope);
  const sc = src.scope as FactsScope;
  const plan: PlanPage[] = src.pages.map((p, i) => ({ page: p.id, index: sc.pages[i].index, roots: sc.kind === 'nodes' ? p.children.map((n) => n.id) : null }));
  const part = await scanFactsPart({ ...src, pages: [] }, { definitions: true });
  return { scope: sc, plan, part };
}

/** `tick` (#5563) is offered at every layer (`scanFactsPart`), so a batch pauses inside one very large layer and can stop
 *  there; without it a batch holds the thread for each top-level layer whole, as before. */
export async function factsBatch(host: FactsHost, args: BatchArgs, started: number, now: () => number, tick?: ScanTick): Promise<FactsBatch> {
  const page = host.root.children.find((p) => p.id === args.page);
  if (!page) throw new Error(`p3ff: no page with id ${args.page} in this file: the file changed since the plan was made`);
  const src = await figmaFactsSource(narrowed(host, [page]), args.roots ? { from: 'ids', ids: args.roots } : { from: 'whole-file' });
  const kids = src.pages[0]?.children ?? [];
  const scope: FactsScope = { kind: 'pages', from: 'ids', ids: [page.id], pages: [{ id: page.id, name: page.name, index: args.index }] };
  const parts: FactsPart[] = [];
  let i = args.from;
  while (i < kids.length && (args.to !== undefined ? i < args.to : i === args.from || now() - started < args.budget)) {
    parts.push(await scanFactsPart({ ...src, scope, pages: [{ id: page.id, name: page.name, children: [kids[i]] }] }, { definitions: false, ...(tick ? { tick } : {}) }));
    i++;
  }
  if (args.to !== undefined && i !== args.to) throw new Error(`p3ff: page ${args.page} has ${kids.length} top-level layers, fewer than the batch's end ${args.to}: the file changed`);
  const meta: BatchMeta = { name: args.name, page: page.id, from: args.from, to: i, total: kids.length, ids: fnv(kids.map((n) => n.id).join('\n')), ms: now() - started };
  return { meta, out: { kind: 'batch', page: page.id, index: args.index, from: args.from, to: i, part: mergeFactsParts(parts) } };
}
