/**
 * DEV-ONLY AGENT COMMAND `scan-facts` (#2853): the file facts scan (#2075 part 1) run through the desktop bridge, a step
 * at a time, with the scan code already in the plugin, so an agent never pastes it. DEV BUILDS ONLY, like `run-code`
 * (`dev-commands.ts`): the dispatcher reaches this module through a `PRISM3_DEV &&` branch that the release build folds
 * away, and `lint-release-bundle.ts` checks `release/` carries none of it. Where the facts report surfaces in the
 * product is the owner's call (#2075 part 3, `file-facts-figma.ts`), so this is a lane's measuring tool, not a feature.
 *
 * WHY THE BRIDGE AND NOT `use_figma` (#2853, the real host): nothing persists between `use_figma` calls. No global
 * survives, `figma.clientStorage` is not a supported API there ("getAsync"/"setAsync" is not a supported API), and
 * though `new Function` compiles, there is nothing to keep its result in. So every `use_figma` call would carry the
 * about 20,800-character scan, and repeated pastes of that size got the agent's turn stopped. Here the plugin is
 * already loaded and stays loaded while it is paired, so the run lives in this module's memory between calls.
 *
 * THE OPS, one `figma_run {cmd: 'scan-facts', args}` each:
 *   · `{op: 'start', scope, budgetMs?, sliceBytes?}`: resolves the scope (`'file'`, `'selection'`, or a list of page
 *     or layer ids) and reads the definitions and the plan (`factsDefs`). Starts a new run and drops any earlier one.
 *     Returns `{run, pages, next}`.
 *   · `{op: 'batch', run}`: walks the next page's top-level layers from where the last batch stopped until `budgetMs`
 *     (default 3,000) is spent, always at least one layer (`factsBatch`), and keeps the part. Returns
 *     `{run, page, pages, from, to, total, ms, next}`; `next` is `batch` until every page is walked, then `slice`.
 *   · `{op: 'slice', run, k}`: once every page is walked, the report as text, assembled once and kept: slice `k`, cut so
 *     its text costs at most `sliceBytes` (default 24,000) at its widest JSON form (`sliceCuts`), with the whole text's
 *     `length` and `fnv` and the slice count. The slices joined are `JSON.stringify` of the one-pass `scanOpenFile`.
 *   · `{op: 'clear', run?}`: drops the run (any run when `run` is absent). Returns `{cleared}`.
 *
 * THE LIMITS IT KEEPS. Each batch is bounded by `budgetMs`, so one call stays far inside the bridge's own wait
 * (`figma_run`'s 600 s default) and the panel does not freeze. Each slice is bounded by bytes: the bridge's own socket
 * and stdio carry up to 64 MiB a message (`MAX_MESSAGE`, `tools/figma-bridge/server.ts`), so the cap that binds is the
 * MCP client's. The bridge returns the envelope as pretty JSON text, and Claude Code warns above 10,000 tokens, saves a
 * result over 25,000 tokens (`MAX_MCP_OUTPUT_TOKENS`) or over 50,000 characters to a file instead of showing it
 * (code.claude.com/docs/en/mcp, "MCP output limits and warnings"). A 24,000-byte slice keeps the whole envelope under
 * about 25,000 characters; the largest allowed, 40,000, under 50,000 (`test-scan-facts.ts` measures both).
 *
 * WHAT A RUN DOES NOT SURVIVE. A plugin closed or reloaded between calls loses the run: the next op is refused
 * (`bad-args`, no run with that id) and the capture starts again. A page whose top-level layers changed between two of
 * its batches is refused by name; an edit inside a layer between batches is not detected, so don't edit the file
 * during a run.
 *
 * READ-ONLY. It loads pages and reads (`file-facts-run.ts`); it never changes the selection or the current page, and
 * writes nothing to the file, to plugin data or to `clientStorage`. `test-scan-facts.ts` runs every op under a host
 * that records any write.
 */
import { assembleFacts, mergeFactsParts, type FactsPart, type FactsScope } from '@prism3/engine/figma';
import { ReadRefusal } from './agent-reads';
import { SCAN_FACTS, type ScanFactsArgs } from './agent-protocol';
import type { FactsHost } from './file-facts-figma';
import { factsBatch, factsDefs, fnv, sliceCuts, type PlanPage } from './file-facts-run';

export { SCAN_FACTS };
export type { ScanFactsArgs };

export const SCAN_DEFAULT_BUDGET_MS = 3000;
/** The ranges `parseScanFacts` accepts. Its messages spell them out as literals, for the agent reference to read;
 *  `test-scan-facts.ts` holds the two equal. */
export const SCAN_BUDGET_MS = { min: 100, max: 20000 } as const;
export const SCAN_DEFAULT_SLICE_BYTES = 24000;
export const SCAN_SLICE_BYTES = { min: 1000, max: 40000 } as const;

const RUN_RE = /^[0-9a-f]{8}$/;
const intIn = (v: unknown, r: { min: number; max: number }): v is number => Number.isInteger(v) && (v as number) >= r.min && (v as number) <= r.max;

/** `args` as the dispatcher hands them over: the reason they are refused, or the args. */
export const parseScanFacts = (a: Record<string, unknown>): ScanFactsArgs | string => {
  const run = (): string | null => (typeof a.run === 'string' && RUN_RE.test(a.run) ? a.run : null);
  switch (a.op) {
    case 'start': {
      let scope: Extract<ScanFactsArgs, { op: 'start' }>['scope'];
      if (a.scope === 'file') scope = { from: 'whole-file' };
      else if (a.scope === 'selection') scope = { from: 'selection' };
      else if (Array.isArray(a.scope) && a.scope.length > 0 && a.scope.every((x) => typeof x === 'string' && /^[^\s,]+$/.test(x))) scope = { from: 'ids', ids: a.scope as string[] };
      else return "scan-facts start needs args.scope: 'file', 'selection', or a non-empty array of page or layer ids";
      const budgetMs = a.budgetMs === undefined ? SCAN_DEFAULT_BUDGET_MS : a.budgetMs;
      if (!intIn(budgetMs, SCAN_BUDGET_MS)) return 'scan-facts takes args.budgetMs: a whole number from 100 to 20000';
      const sliceBytes = a.sliceBytes === undefined ? SCAN_DEFAULT_SLICE_BYTES : a.sliceBytes;
      if (!intIn(sliceBytes, SCAN_SLICE_BYTES)) return 'scan-facts takes args.sliceBytes: a whole number from 1000 to 40000';
      return { op: 'start', scope, budgetMs, sliceBytes };
    }
    case 'batch': {
      const r = run();
      return r ? { op: 'batch', run: r } : 'scan-facts batch needs args.run: the run id its start returned';
    }
    case 'slice': {
      const r = run();
      if (!r) return 'scan-facts slice needs args.run: the run id its start returned';
      return Number.isInteger(a.k) && (a.k as number) >= 0 ? { op: 'slice', run: r, k: a.k as number } : 'scan-facts slice needs args.k: a slice number from 0';
    }
    case 'clear':
      if (a.run === undefined) return { op: 'clear' };
      return run() ? { op: 'clear', run: a.run as string } : 'scan-facts clear takes args.run: the run id its start returned, or none for any run';
    default:
      return "scan-facts needs args.op: 'start', 'batch', 'slice' or 'clear'";
  }
};

type Run = {
  id: string; scope: FactsScope; plan: PlanPage[]; budgetMs: number; sliceBytes: number;
  parts: FactsPart[]; page: number; cursor: number;
  /** The current page's top-level layers as its first batch saw them: a later batch of that page must see the same. */
  seen: { total: number; ids: string } | null;
  text: string | null;
};

/**
 * The command, with its run kept in this closure: one run at a time, for as long as the plugin stays loaded. `host` is
 * asked at each op (`figma` in `main.ts`). Throws `ReadRefusal` (`bad-args`) for an op this run can't serve.
 */
export const createScanFacts = (opts: { now?: () => number; newId?: () => string } = {}) => {
  const now = opts.now ?? (() => Date.now());
  const newId = opts.newId ?? (() => Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0'));
  let current: Run | null = null;
  const nextOf = (r: Run): 'batch' | 'slice' => (r.page < r.plan.length ? 'batch' : 'slice');
  const mine = (id: string): Run => {
    if (!current || current.id !== id) throw new ReadRefusal(`scan-facts: no run ${id} in this plugin session${current ? '' : ' (the plugin may have been closed or reloaded)'}: start again`);
    return current;
  };
  return async (host: FactsHost, a: ScanFactsArgs, data: (d: Record<string, unknown>) => void): Promise<void> => {
    const t0 = now();
    if (a.op === 'start') {
      const replaced = current ? current.id : null;
      current = null;
      const d = await factsDefs(host, a.scope);
      const r: Run = { id: newId(), scope: d.scope, plan: d.plan, budgetMs: a.budgetMs, sliceBytes: a.sliceBytes, parts: [d.part], page: 0, cursor: 0, seen: null, text: null };
      current = r;
      data({ op: 'start', run: r.id, pages: r.plan.length, replaced, ms: now() - t0, next: nextOf(r) });
      return;
    }
    if (a.op === 'clear') {
      const cleared = !!current && (a.run === undefined || current.id === a.run);
      if (cleared) current = null;
      data({ op: 'clear', cleared });
      return;
    }
    const r = mine(a.run);
    if (a.op === 'batch') {
      if (r.page >= r.plan.length) throw new ReadRefusal(`scan-facts: run ${r.id} has walked every page: read its slices`);
      const p = r.plan[r.page];
      const b = await factsBatch(host, { name: `b${p.index}-${r.cursor}`, page: p.page, index: p.index, roots: p.roots, from: r.cursor, budget: r.budgetMs }, t0, now);
      const m = b.meta;
      if (r.seen && (r.seen.total !== m.total || r.seen.ids !== m.ids)) {
        current = null;
        throw new ReadRefusal(`scan-facts: page ${r.page + 1} of ${r.plan.length} changed its top-level layers between batches; the run is dropped: start again`);
      }
      r.parts.push(b.out.part);
      const page = r.page + 1;
      if (m.to >= m.total) { r.page++; r.cursor = 0; r.seen = null; } else { r.cursor = m.to; r.seen = { total: m.total, ids: m.ids }; }
      data({ op: 'batch', run: r.id, page, pages: r.plan.length, from: m.from, to: m.to, total: m.total, ms: m.ms, next: nextOf(r) });
      return;
    }
    if (r.page < r.plan.length) throw new ReadRefusal(`scan-facts: run ${r.id} has ${r.plan.length - r.page} page(s) left to walk: send batch until next is slice`);
    if (r.text === null) { r.text = JSON.stringify(assembleFacts(mergeFactsParts(r.parts), r.scope)); r.parts = []; }
    const cuts = sliceCuts(r.text, r.sliceBytes);
    const slices = cuts.length - 1;
    if (a.k >= slices) throw new ReadRefusal(`scan-facts: slice ${a.k} does not exist; the report has ${slices} slice(s)`);
    data({ op: 'slice', run: r.id, length: r.text.length, fnv: fnv(r.text), slices, slice: a.k, text: r.text.slice(cuts[a.k], cuts[a.k + 1]) });
  };
};
