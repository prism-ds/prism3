/**
 * START'S FILE SCAN (#2075 S2, owner decisions Q-SR1 A, Q-SA11 A; #2853 Q1 A): the panel's "From this Figma file". It
 * reads what the scope control says (the canvas selection, the current page or the whole file), or the selection, or the
 * page when nothing is selected, when no scope is named, a batch at a time, posting how far it has
 * got after each batch, and ends with the one-pass report (`assembleFacts`), byte for byte what `scan-facts` and the
 * capture script assemble from the same steps (`file-facts-run.ts`).
 *
 * READ-ONLY, as every facts scan is: it loads the current page and reads. It never changes the selection, the current
 * page, plugin data or `clientStorage`. Each batch yields to the host first, so a large page does not freeze Figma, and
 * since #5563 a batch pauses inside a frame too (`scanTick`), so one very large frame does not either. The same change
 * lets a caller name another scope (`choice`) and stop the scan (`stopped`): it then returns what it has, `partial`.
 * Start's scope control asks for both, and neither changes the report of a scan that runs to its end.
 * Main thread only; it ships in both released plugins (Q-SA11 A).
 */
import { assembleFacts, mergeFactsParts, type FactsPart, type FactsScope, type FileFactsReport } from '@prism3/engine/figma';
import type { FactsHost, ScopeChoice } from './file-facts-figma';
import { factsBatch, factsDefs } from './file-facts-run';
import { scanTick, type ScanWait } from './pace';

/** One reading for Start's scope line: what is read, its top-level layers, and the layers read so far. Over several pages,
 *  also which page of how many. */
export type ScanProgress = { from: FactsScope['from']; frames: number; layers: number; page?: number; pages?: number };
/** The report, and whether the scan was stopped before its end: then it covers the layers read by that point. */
export type PanelScan = { report: FileFactsReport; partial: boolean };

/** How long one batch may walk before it yields and reports (the bridge command's default budget). */
export const PANEL_BATCH_MS = 200;

export async function scanForPanel(
  host: FactsHost,
  progress: (p: ScanProgress) => void,
  opts: { choice?: ScopeChoice; stopped?: () => boolean } & ScanWait = {},
): Promise<PanelScan> {
  const now = opts.now ?? (() => Date.now());
  const yieldToHost = opts.yieldToHost ?? (() => new Promise<void>((r) => setTimeout(r, 0)));
  const defs = await factsDefs(host, opts.choice ?? { from: 'selection' });
  const from = defs.scope.from;
  let partial = false;
  const stopped = (): boolean => (partial ||= !!opts.stopped?.());
  const tick = scanTick(stopped, { now, yieldToHost });
  const parts: FactsPart[] = [defs.part];
  const read = new Set<string>();
  let layers = 0;
  const many = defs.plan.length > 1;
  for (const [i, p] of defs.plan.entries()) {
    if (partial) break;
    const at = many ? { page: i + 1, pages: defs.plan.length } : {};
    let frames = p.roots ? p.roots.length : 0;
    progress({ from, frames, layers, ...at });
    for (let cursor = 0, total = 1; cursor < total;) {
      await yieldToHost();
      if (stopped()) break;
      const b = await factsBatch(host, { name: `panel-${p.index}-${cursor}`, page: p.page, index: p.index, roots: p.roots, from: cursor, budget: PANEL_BATCH_MS }, now(), now, tick);
      parts.push(b.out.part);
      read.add(p.page);
      layers += b.out.part.coverage.layers;
      total = b.meta.total;
      frames = b.meta.total;
      cursor = b.meta.to;
      progress({ from, frames, layers, ...at });
    }
  }
  const report = assembleFacts(mergeFactsParts(parts), defs.scope);
  // The report counts the scope's pages, which is what a whole scan read. A stopped one read fewer, and says how many.
  if (partial) report.coverage.pages = read.size;
  return { report, partial };
}
