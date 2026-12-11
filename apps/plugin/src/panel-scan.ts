/**
 * START'S FILE SCAN (#2075 S2, owner decisions Q-SR1 A, Q-SA11 A; #2853 Q1 A): the panel's "From this Figma file". It
 * reads the canvas selection, or the current page when nothing is selected, a batch at a time, posting how far it has
 * got after each batch, and ends with the one-pass report (`assembleFacts`), byte for byte what `scan-facts` and the
 * capture script assemble from the same steps (`file-facts-run.ts`).
 *
 * READ-ONLY, as every facts scan is: it loads the current page and reads. It never changes the selection, the current
 * page, plugin data or `clientStorage`. Each batch yields to the host first, so a large page does not freeze Figma.
 * Main thread only; it ships in both released plugins (Q-SA11 A).
 */
import { assembleFacts, mergeFactsParts, type FactsPart, type FileFactsReport } from '@prism3/engine/figma';
import type { FactsHost } from './file-facts-figma';
import { factsBatch, factsDefs } from './file-facts-run';

/** One reading for Start's scope line: what is read, its top-level layers, and the layers read so far. */
export type ScanProgress = { from: 'selection' | 'current-page'; frames: number; layers: number };

/** How long one batch may walk before it yields and reports (the bridge command's default budget). */
export const PANEL_BATCH_MS = 200;

export async function scanForPanel(
  host: FactsHost,
  progress: (p: ScanProgress) => void,
  opts: { now?: () => number; yieldToHost?: () => Promise<void> } = {},
): Promise<FileFactsReport> {
  const now = opts.now ?? (() => Date.now());
  const yieldToHost = opts.yieldToHost ?? (() => new Promise<void>((r) => setTimeout(r, 0)));
  const defs = await factsDefs(host, { from: 'selection' });
  const from = defs.scope.from === 'selection' ? 'selection' : 'current-page';
  const parts: FactsPart[] = [defs.part];
  let layers = 0;
  for (const p of defs.plan) {
    let frames = p.roots ? p.roots.length : 0;
    progress({ from, frames, layers });
    for (let cursor = 0, total = 1; cursor < total;) {
      await yieldToHost();
      const b = await factsBatch(host, { name: `panel-${p.index}-${cursor}`, page: p.page, index: p.index, roots: p.roots, from: cursor, budget: PANEL_BATCH_MS }, now(), now);
      parts.push(b.out.part);
      layers += b.out.part.coverage.layers;
      total = b.meta.total;
      frames = b.meta.total;
      cursor = b.meta.to;
      progress({ from, frames, layers });
    }
  }
  return assembleFacts(mergeFactsParts(parts), defs.scope);
}
