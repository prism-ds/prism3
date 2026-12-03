/**
 * The host side of the resumable capture (#2853): the one module `scan-script.ts` bundles into a `use_figma` script.
 * It runs part 1's own adapter (`figmaFactsSource`) and the engine's resumable scan (`scanFactsPart`,
 * `mergeFactsParts`), and returns the step's text. Slicing, caching and the return envelope are the printed script's
 * job, not this module's, so a slice read needs none of this code.
 *
 * Two steps, each short enough for the host's execution deadline:
 *   · `defs`: resolves the scope and lists every local variable, collection and style (a definitions part over no
 *     pages), plus the plan: the pages in scope, in file order, with each page's named layers for a layer scope. For
 *     `--scope file`, or a list of page ids only, it loads no page; `selection` loads the current page; a list naming
 *     any layer id loads every page, as the one-pass scan does, because a layer id can sit on any page.
 *   · `batch`: loads one page and walks its top-level layers (or its named layers) from `from`, one usage part per
 *     layer, until `to`, or, with no `to`, until the time budget is spent (always at least one layer). The walk
 *     starts fresh at each top-level layer, so the batch boundary moves no count.
 *
 * The two steps are the plugin's own (`apps/plugin/src/file-facts-run.ts`), which the dev build's bridge command
 * `scan-facts` runs too; this module only puts each step's result into the text the printed script slices.
 *
 * READ-ONLY, as the one-pass scan is: it loads pages and reads. It never changes the selection or the current page.
 */
import { factsBatch, factsDefs, type BatchArgs as RunBatchArgs, type BatchMeta, type PlanPage } from '../../apps/plugin/src/file-facts-run';
import type { ScopeChoice } from '../../apps/plugin/src/file-facts-figma';
import type { FactsHost } from '../../apps/plugin/src/file-facts-figma';

export type { BatchMeta, PlanPage };
export type DefsArgs = { kind: 'defs'; scope: ScopeChoice };
export type BatchArgs = { kind: 'batch' } & RunBatchArgs;

export async function defs(host: FactsHost, args: DefsArgs): Promise<string> {
  const d = await factsDefs(host, args.scope);
  return JSON.stringify({ kind: 'defs', scope: d.scope, plan: d.plan, part: d.part });
}

export async function batch(host: FactsHost, args: BatchArgs, started: number, now: () => number): Promise<{ meta: BatchMeta; text: string }> {
  const { kind: _kind, ...spec } = args;
  const r = await factsBatch(host, spec, started, now);
  return { meta: r.meta, text: JSON.stringify(r.out) };
}
