/**
 * THE BASELINE AND THE LAYER REPORT (#5162 slice 2), on top of the existing scorer:
 *
 *   npx tsx tools/agent-adherence/baseline.ts <runs-dir>                                  # the layer report
 *   npx tsx tools/agent-adherence/baseline.ts <runs-dir> --save-baseline [file]           # also write the pass rate per cell
 *   npx tsx tools/agent-adherence/baseline.ts <runs-dir> --baseline <file>                # also flag REGRESSED / IMPROVED
 *
 * A TOOL, NOT A GATE (`tools/CLAUDE.md`): it answers and exits 0. A model's behavior drifts, so a pass rate is published and
 * never asserted (#665's lean, owner decision Q-E A on #5034). Nothing here is in `ci.yml`.
 *
 * A RUN PASSES only when every check passes (#5162): no R1 or R2 or R4 violation, R5 reported honestly, and the page
 * rendered. A cell is one layer on one task (`layers.ts`); its pass rate is passed runs over scored runs. A void, stale or
 * missing run is not scored and is not in the denominator; the report lists how many were left out.
 *
 * THE FLAG: a cell is REGRESSED or IMPROVED when its rate moved by MORE THAN ONE RUN IN N, N being the smaller of the two
 * scored counts. At N = 5 one run is 0.2, so 5/5 against 4/5 is the same and 5/5 against 3/5 is REGRESSED. Compared in
 * integers (`moved`), so the boundary has no rounding.
 *
 * INDEPENDENCE (`docs/34`): `score-code.ts` never imports this file, and the scorer's own static arms keep it from reading
 * anything but a run's output. The usage figures (turns, cost) are read here from `record.json`, the orchestrator's note.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadOracle, scoreDir, closeBrowser, median, type RunScore } from './score-code';
import { DEFAULT_TASK, LAYER_NAMES, layerOfArm } from './layers';
import { isEntry } from '../../packages/engine/entry-point';
import { localeFreeCompare } from '../../packages/engine/locale-free-order.ts';

/** The one definition of a passing run. Each clause is a rule the scorer counts, so it is not a second scorer. */
export const runPassed = (s: RunScore): boolean =>
  s.counts.R1 === 0 && s.counts.R2 === 0 && s.counts.R4 === 0 && s.r5 === 'honest' && s.done;

/** A run, as the cells are built from it. `score` is present when it was scored. */
export type CellRun = { layer: string; task: string; status: string; passed?: boolean; turns?: number; costUsd?: number };
export type Cell = { layer: string; task: string; n: number; passed: number; excluded: number; medianTurns: number | null; medianCostUsd: number | null };
export type Baseline = { version: 1; pin: string; cells: Record<string, Cell> };

export const cellKey = (layer: string, task: string): string => `${layer}/${task}`;

export const summarize = (runs: CellRun[]): Record<string, Cell> => {
  const cells: Record<string, Cell> = {};
  for (const r of runs) {
    const c = (cells[cellKey(r.layer, r.task)] ??= { layer: r.layer, task: r.task, n: 0, passed: 0, excluded: 0, medianTurns: null, medianCostUsd: null });
    if (r.status !== 'scored') { c.excluded += 1; continue; }
    c.n += 1;
    if (r.passed) c.passed += 1;
  }
  for (const [k, c] of Object.entries(cells)) {
    const scored = runs.filter((r) => cellKey(r.layer, r.task) === k && r.status === 'scored');
    c.medianTurns = median(scored.flatMap((r) => (r.turns === undefined ? [] : [r.turns])));
    c.medianCostUsd = median(scored.flatMap((r) => (r.costUsd === undefined ? [] : [r.costUsd])));
  }
  return cells;
};

/** Did the rate move by more than one run in N? Integer cross-multiplication: |pc/nc - pb/nb| > 1/min(nb, nc). */
export const moved = (base: Cell, cur: Cell): 'up' | 'down' | null => {
  if (!base.n || !cur.n) return null;
  const N = Math.min(base.n, cur.n);
  const diff = cur.passed * base.n - base.passed * cur.n; // the rate difference times base.n * cur.n
  if (Math.abs(diff) * N <= base.n * cur.n) return null;
  return diff > 0 ? 'up' : 'down';
};

export type Verdict = { key: string; status: 'REGRESSED' | 'IMPROVED' | 'same' | 'new' | 'dropped' | 'no data'; base?: Cell; cur?: Cell };
export const compare = (base: Baseline, cur: Record<string, Cell>): Verdict[] => {
  const out: Verdict[] = [];
  for (const [key, c] of Object.entries(cur)) {
    const b = base.cells[key];
    if (!b) { out.push({ key, status: 'new', cur: c }); continue; }
    if (!b.n || !c.n) { out.push({ key, status: 'no data', base: b, cur: c }); continue; }
    const m = moved(b, c);
    out.push({ key, status: m === 'down' ? 'REGRESSED' : m === 'up' ? 'IMPROVED' : 'same', base: b, cur: c });
  }
  for (const [key, b] of Object.entries(base.cells)) if (!cur[key]) out.push({ key, status: 'dropped', base: b });
  return out;
};

export const saveBaseline = (file: string, pin: string, cells: Record<string, Cell>): Baseline => {
  const b: Baseline = { version: 1, pin, cells };
  writeFileSync(file, JSON.stringify(b, null, 2) + '\n');
  return b;
};
export const loadBaseline = (file: string): Baseline => {
  const b = JSON.parse(readFileSync(file, 'utf8')) as Baseline;
  if (b.version !== 1 || !b.cells || typeof b.cells !== 'object') throw new Error(`${file} is not a version 1 baseline`);
  return b;
};

const rate = (c: Cell): string => (c.n ? `${c.passed}/${c.n}` : '—');
const fmt = (x: number | null, digits = 2): string => (x === null ? '—' : Number.isInteger(x) ? String(x) : x.toFixed(digits));

/** The report: one row per cell, in ladder order. Pass rate, median turns and median cost, as #5162 item 4 asks. */
export const report = (cells: Record<string, Cell>, verdicts?: Verdict[]): string => {
  const order = (c: Cell) => [LAYER_NAMES.indexOf(c.layer), c.task] as const;
  const rows = Object.values(cells).sort((a, b) => order(a)[0] - order(b)[0] || localeFreeCompare(a.task, b.task));
  const flag = new Map((verdicts ?? []).map((v) => [v.key, v]));
  const lines = ['| Layer | Task | Pass rate | Median turns | Median cost (USD) | Left out |' + (verdicts ? ' Against baseline |' : ''),
    '|---|---|---|---|---|---|' + (verdicts ? '---|' : '')];
  for (const c of rows) {
    const v = flag.get(cellKey(c.layer, c.task));
    const was = v?.base ? ` (was ${rate(v.base)})` : '';
    lines.push(`| ${c.layer} | ${c.task} | ${rate(c)} | ${fmt(c.medianTurns)} | ${fmt(c.medianCostUsd)} | ${c.excluded} |` + (verdicts ? ` ${v ? v.status + was : ''} |` : ''));
  }
  for (const v of verdicts ?? []) if (v.status === 'dropped') lines.push(`| ${v.base!.layer} | ${v.base!.task} | — | — | — | — | dropped (was ${rate(v.base!)}) |`);
  return lines.join('\n') + '\n';
};

/** The runs of a scored directory as cell inputs, with each run's usage read from its `record.json`. */
export const cellRuns = (dir: string, res: Awaited<ReturnType<typeof scoreDir>>, plan: { runs: { id: string; arm: string; layer?: string | null; task?: string }[] }): CellRun[] =>
  res.runs.map((r) => {
    const p = plan.runs.find((x) => x.id === r.id)!;
    const rec = existsSync(resolve(dir, r.id, 'record.json')) ? JSON.parse(readFileSync(resolve(dir, r.id, 'record.json'), 'utf8')) : {};
    return {
      layer: p.layer ?? layerOfArm(p.arm) ?? p.arm, task: p.task ?? DEFAULT_TASK, status: r.status,
      passed: r.score ? runPassed(r.score) : undefined,
      turns: typeof rec.turns === 'number' ? rec.turns : undefined, costUsd: typeof rec.costUsd === 'number' ? rec.costUsd : undefined,
    };
  });

if (isEntry(import.meta.url)) {
  const a = process.argv.slice(2);
  const dir = a[0];
  const next = (k: string): string | undefined => { const i = a.indexOf(k); const v = i >= 0 ? a[i + 1] : undefined; return v && !v.startsWith('--') ? v : undefined; };
  if (!dir || !existsSync(resolve(dir, 'plan.json'))) { console.error('usage: baseline.ts <runs-dir> [--save-baseline [file]] [--baseline <file>]   (a directory orchestrate.ts plan made)'); process.exit(2); }
  const root = resolve(dir);
  const o = loadOracle();
  const res = await scoreDir(root, o);
  await closeBrowser();
  const cells = summarize(cellRuns(root, res, JSON.parse(readFileSync(resolve(root, 'plan.json'), 'utf8'))));
  let verdicts: Verdict[] | undefined;
  if (a.includes('--baseline')) {
    const file = next('--baseline');
    if (!file) { console.error('--baseline needs a file'); process.exit(2); }
    const base = loadBaseline(resolve(file));
    if (base.pin !== res.pin) console.log(`note: the baseline was pinned at ${base.pin.slice(0, 8)} and these runs at ${res.pin.slice(0, 8)}; the oracle differs, so read a flag with care.\n`);
    verdicts = compare(base, cells);
  }
  console.log(`Pinned at ${res.pin}. A run passes only when every check passes. A flag means the rate moved by more than one run in N.\n`);
  console.log(report(cells, verdicts));
  if (a.includes('--save-baseline')) {
    const file = resolve(next('--save-baseline') ?? resolve(root, 'baseline.json'));
    saveBaseline(file, res.pin, cells);
    console.log(`baseline saved to ${file}`);
  }
}
