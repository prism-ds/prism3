/**
 * WHETHER WHAT A LAYER SCAN READ HAS CHANGED SINCE (#5563, R5 A). Remap's page keeps its place while somebody works on the
 * canvas, so its list can be of a frame that is no longer like that. This says so, once; Apply checks each layer by itself.
 *
 * `nodechange` ON THE PAGES READ, not the document's `documentchange`: that one needs every page loaded, which freezes a large
 * file. It hears a teammate's edits as well as this person's. The page in view is followed from the start of the scan, since that
 * is where somebody edits while it runs; the others from its end. Nothing listens before a scan or once the change is said.
 *
 * WHAT COUNTS. A layer that was read, or one put inside what was read. Moving or resizing a layer changes none of the values a
 * scan reads, so neither counts, nor does what a plugin or a prototype keeps on a layer. Any other property does, one this
 * doesn't know too: a needless "scan again" costs less than a list nobody was told is old. A variable's own value is no
 * layer's change, and isn't heard.
 *
 * Reads only. `test-scan-changed.ts` drives it over a page of its own.
 */
import type { LayerScan } from './layer-scan-types';

type Layer = { readonly id: string; readonly removed?: boolean; readonly parent?: Layer | null };
export type LayerChange = { readonly type: string; readonly id: string; readonly node: Layer; readonly properties?: readonly string[] };
type Heard = (e: { nodeChanges: readonly LayerChange[] }) => void;
export type ChangePage = { readonly id: string; on?(type: 'nodechange', fn: Heard): void; off?(type: 'nodechange', fn: Heard): void };

/** Properties that hold nothing a scan reads. */
const QUIET: ReadonlySet<string> = new Set([
  'x', 'y', 'width', 'height', 'relativeTransform', 'rotation', 'constraints', 'constrainProportions', 'layoutGrids', 'guides', 'gridStyleId', 'pluginData',
  'exportSettings', 'expanded', 'autoRename', 'reactions', 'flowStartingPoints', 'prototypeStartNode', 'prototypeBackgrounds', 'overflowDirection', 'handleMirroring',
]);

export type ChangeWatch = {
  /** A scan starts, with this page in view: whatever the last one watched is let go. */
  readonly start: (inView: ChangePage) => void;
  /** It ended with this, read on these pages. */
  readonly read: (scan: LayerScan, pages: readonly ChangePage[]) => void;
  readonly stop: () => void;
};
export const changeWatch = (said: () => void): ChangeWatch => {
  let pages: ChangePage[] = [];
  let early: LayerChange[] = [];
  let layers: ReadonlySet<string> | null = null;
  let roots: ReadonlySet<string> = new Set();
  const counts = (c: LayerChange): boolean => {
    if (c.type === 'PROPERTY_CHANGE' && c.properties?.every((p) => QUIET.has(p))) return false;
    if (layers!.has(c.id)) return true;
    // Made in, or moved into, what was read. A deleted layer has no parent left to ask, and one that was read has its id above.
    for (let n: Layer | null | undefined = c.node.removed ? null : c.node.parent; n; n = n.parent) if (layers!.has(n.id) || roots.has(n.id)) return true;
    return false;
  };
  const hear = (changes: readonly LayerChange[]): void => {
    if (!layers) { early.push(...changes); return; }
    if (changes.some(counts)) { stop(); said(); }
  };
  const heard: Heard = (e) => hear(e.nodeChanges);
  const follow = (p: ChangePage): void => {
    if (pages.some((x) => x.id === p.id)) return;
    try { p.on!('nodechange', heard); pages.push(p); } catch { /* a host without it, or a page not loaded: Apply still checks each layer */ }
  };
  const stop = (): void => { for (const p of pages) p.off?.('nodechange', heard); pages = []; early = []; layers = null; };
  return {
    stop,
    start: (inView) => { stop(); follow(inView); },
    read: (scan, on) => {
      layers = new Set(scan.layers.map((l) => l.id));
      roots = new Set([...scan.scope.ids, ...(scan.scope.from === 'whole-file' ? on.map((p) => p.id) : [])]);
      for (const p of on) follow(p);
      const was = early;
      early = [];
      hear(was);
    },
  };
};
