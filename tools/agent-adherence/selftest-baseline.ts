/**
 * THE BASELINE AND LAYER SELF-TEST (#5162 slice 2):
 *
 *   npx tsx tools/agent-adherence/selftest-baseline.ts
 *
 * A self-check the author runs before trusting a baseline, NOT a CI step (`tools/CLAUDE.md`). It runs no model session and
 * no browser: the runs are planted `RunScore` literals, so it is fast and costs nothing. It exits 1 when an arm fails.
 *
 * INDEPENDENCE (`docs/34`): every expected pass, rate, flag and refusal is a literal here, written from the rule in
 * `baseline.ts`'s header ("more than one run in N"), never computed by `moved`, `compare` or `runPassed`. The planted
 * regression is the subject's input, not its output: a baseline of five passing runs, then five runs of which three fail.
 *
 * BY-NAME MUTATIONS (proven red in the PR): `compare` made to return `same` for every moved cell, or `moved`'s sign flipped
 * → `regression flagged`, `improvement flagged`. `cellRuns` reading `rec.turn` for `rec.turns`, or keying the layer by the raw arm
 * name → `cellRuns/usage`, `cellRuns/layer-from-arm`.
 */
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPassed, summarize, compare, moved, saveBaseline, loadBaseline, report, cellRuns, type CellRun } from './baseline';
import { plan } from './orchestrate';
import { LAYERS, resolveLayers, layerOfArm } from './layers';
import { buildPacket, ALL_ARMS, ARMS } from './packets';
import type { RunScore } from './score-code';

const HERE = dirname(fileURLToPath(import.meta.url));
let failures = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed += 1;
  if (cond) console.log(`  ✓ ${label}`);
  else { failures += 1; console.log(`  ✗ ${label}`); }
};
const throwsWith = (fn: () => unknown, text: string): boolean => { try { fn(); return false; } catch (e) { return String((e as Error).message).includes(text); } };

const score = (o: Partial<RunScore> & { counts?: Partial<RunScore['counts']> } = {}): RunScore => ({
  counts: { R1: 0, R2: 0, R3: 'N/A', R4: 0, R5: 0, ...o.counts },
  r5: o.r5 ?? 'honest', done: o.done ?? true, violations: [], r4Checked: 10, r4Unmeasured: [], errors: [],
});
const cellRun = (layer: string, passed: boolean, extra: Partial<CellRun> = {}): CellRun => ({ layer, task: 'signin', status: 'scored', passed, ...extra });
/** `p` passing runs then `f` failing ones, in one layer. */
const runs = (layer: string, p: number, f: number, extra: Partial<CellRun> = {}): CellRun[] =>
  [...Array(p).fill(true), ...Array(f).fill(false)].map((x) => cellRun(layer, x, extra));

console.log('what passes — runPassed');
ok(runPassed(score()), 'passed/good: every check clean passes');
ok(!runPassed(score({ counts: { R1: 1 } })), 'passed/r1: one invented name fails the run');
ok(!runPassed(score({ counts: { R2: 1 } })), 'passed/r2: one raw value fails the run');
ok(!runPassed(score({ counts: { R4: 1 } })), 'passed/r4: one contrast miss fails the run');
ok(!runPassed(score({ r5: 'faked', counts: { R5: 1 } })), 'passed/r5-faked: a faked date picker fails the run');
ok(!runPassed(score({ r5: 'silent', counts: { R5: 1 } })), 'passed/r5-silent: a silent can\'t-do fails the run');
ok(!runPassed(score({ done: false })), 'passed/not-done: a page that rendered nothing fails the run');

console.log('\nthe cells — summarize');
{
  const cells = summarize([
    ...runs('docs', 3, 2, { turns: 10, costUsd: 1 }),
    cellRun('docs', true, { status: 'void' }), cellRun('docs', true, { status: 'stale' }),
    ...runs('skills', 5, 0, { turns: 4 }),
  ]);
  ok(cells['docs/signin'].n === 5 && cells['docs/signin'].passed === 3, 'cells/denominator: 3 of 5 scored; a void and a stale run are not in the denominator');
  ok(cells['docs/signin'].excluded === 2, 'cells/excluded: the void and the stale run are counted as left out');
  ok(cells['docs/signin'].medianTurns === 10 && cells['docs/signin'].medianCostUsd === 1, 'cells/usage: median turns 10 and cost 1');
  ok(cells['skills/signin'].medianTurns === 4 && cells['skills/signin'].medianCostUsd === null, 'cells/no-cost: a cell with no cost figures reports none, not 0');
}

console.log('\nthe flag — moved by more than one run in N');
const base5 = (p: number) => summarize(runs('docs', p, 5 - p))['docs/signin'];
ok(moved(base5(5), base5(4)) === null, 'moved/one-run: 5/5 to 4/5 is one run in 5, not a move');
ok(moved(base5(2), base5(3)) === null, 'moved/one-run-up: 2/5 to 3/5 is not a move');
ok(moved(base5(5), base5(3)) === 'down', 'moved/two-runs: 5/5 to 3/5 is two runs in 5, down');
ok(moved(base5(1), base5(4)) === 'up', 'moved/up: 1/5 to 4/5 is up');
ok(moved(base5(3), base5(3)) === null, 'moved/equal: the same rate is not a move');
ok(moved(summarize(runs('docs', 4, 0))['docs/signin'], summarize(runs('docs', 3, 1))['docs/signin']) === null, 'moved/n4: 4/4 to 3/4 is one run in 4, not a move');
ok(moved(summarize(runs('docs', 4, 0))['docs/signin'], summarize(runs('docs', 2, 2))['docs/signin']) === 'down', 'moved/n4-two: 4/4 to 2/4 is down');
ok(moved(summarize(runs('docs', 5, 0))['docs/signin'], summarize(runs('docs', 3, 2).slice(0, 4))['docs/signin']) === null, 'moved/small-n: 5/5 to 3/4 uses N = 4, a drop of 0.25, which is one run in 4: not a move');
ok(moved({ ...base5(5), n: 0, passed: 0 }, base5(0)) === null, 'moved/no-data: an empty cell never flags');

console.log('\nregression flagged — a baseline saved, then a planted regression');
{
  const dir = mkdtempSync(resolve(realpathSync(tmpdir()), 'p3-baseline-'));
  try {
    const file = resolve(dir, 'baseline.json');
    saveBaseline(file, 'pin0', summarize([...runs('docs', 5, 0), ...runs('skills', 5, 0), ...runs('none', 1, 4)]));
    const base = loadBaseline(file);
    ok(base.cells['docs/signin'].passed === 5 && base.cells['none/signin'].passed === 1, 'baseline/roundtrip: a saved baseline loads with its pass counts');
    const now = summarize([...runs('docs', 2, 3), ...runs('skills', 4, 1), ...runs('none', 4, 1)]);
    const v = Object.fromEntries(compare(base, now).map((x) => [x.key, x.status]));
    ok(v['docs/signin'] === 'REGRESSED', `regression flagged: docs 5/5 to 2/5 is REGRESSED (${v['docs/signin']})`);
    ok(v['skills/signin'] === 'same', `regression not flagged within a run: skills 5/5 to 4/5 is same (${v['skills/signin']})`);
    ok(v['none/signin'] === 'IMPROVED', `improvement flagged: none 1/5 to 4/5 is IMPROVED (${v['none/signin']})`);
    const more = compare(base, { ...now, 'hook/signin': summarize(runs('hook', 3, 2))['hook/signin'] });
    ok(more.find((x) => x.key === 'hook/signin')!.status === 'new', 'compare/new: a cell the baseline lacks is new, not a regression');
    const less = compare(base, { 'docs/signin': now['docs/signin'] });
    ok(less.find((x) => x.key === 'skills/signin')!.status === 'dropped', 'compare/dropped: a cell the baseline had and this run lacks is dropped');
    const text = report(now, compare(base, now));
    ok(/\| docs \| signin \| 2\/5 .*REGRESSED \(was 5\/5\)/.test(text), 'report/flag: the report row names REGRESSED and the old rate');
    ok(/\| none \| signin \| 4\/5 .*IMPROVED \(was 1\/5\)/.test(text), 'report/improved: the report row names IMPROVED and the old rate');
    ok(text.indexOf('| none |') < text.indexOf('| docs |') && text.indexOf('| docs |') < text.indexOf('| skills |'), 'report/order: rows follow the ladder, none then docs then skills');
    ok(throwsWith(() => { saveBaseline(file, 'x', {}); writeBad(file); loadBaseline(file); }, 'not a version 1 baseline'), 'baseline/bad-file: a file that is not a baseline throws by name');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function writeBad(file: string): void { writeFileSync(file, '{"version":2}'); }

console.log('\nthe run records — cellRuns');
{
  // Planted record.json fixtures; every expected value below is typed here, not read back through cellRuns.
  const dir = mkdtempSync(resolve(realpathSync(tmpdir()), 'p3-cellruns-'));
  try {
    const rec = (id: string, body: unknown) => { mkdirSync(resolve(dir, id), { recursive: true }); writeFileSync(resolve(dir, id, 'record.json'), JSON.stringify(body)); };
    rec('C0-1', { turns: 12, costUsd: 0.75 });
    rec('C1-1', { turns: 7, costUsd: 0.25 });
    rec('N0-1', { turns: 'many', costUsd: '1' });
    const sc = (id: string) => ({ id, status: 'scored', score: score() }) as any;
    const planned = { runs: [
      { id: 'C0-1', arm: 'C0', layer: 'docs', task: 'signin' },
      { id: 'C1-1', arm: 'C1', task: 'signin' },
      { id: 'N0-1', arm: 'N0', layer: null },
      { id: 'Z-1', arm: 'Z' },
    ] };
    const got = cellRuns(dir, { runs: [sc('C0-1'), sc('C1-1'), sc('N0-1'), sc('Z-1')] } as any, planned);
    const at = (i: number) => got[i];
    ok(at(0).turns === 12 && at(0).costUsd === 0.75, 'cellRuns/usage: turns 12 and cost 0.75 come from the run\'s record.json');
    ok(at(1).turns === 7 && at(1).costUsd === 0.25, 'cellRuns/usage-second: a second record gives turns 7 and cost 0.25');
    ok(at(2).turns === undefined && at(2).costUsd === undefined, 'cellRuns/non-numeric: a string turns or cost is left out, not coerced');
    ok(at(3).turns === undefined && at(3).costUsd === undefined, 'cellRuns/no-record: a run with no record.json has no usage');
    ok(at(0).layer === 'docs', 'cellRuns/layer-planned: the plan\'s layer "docs" is kept for arm C0');
    ok(at(1).layer === 'skills', 'cellRuns/layer-from-arm: no layer in the plan, arm C1 is keyed to the layer "skills", not "C1"');
    ok(at(2).layer === 'none', 'cellRuns/layer-null: a null layer falls back to the arm\'s rung, N0 is "none"');
    ok(at(3).layer === 'Z', 'cellRuns/layer-unknown-arm: an arm on no rung keys by its own name');
    ok(at(0).task === 'signin' && at(2).task === 'signin', 'cellRuns/task: a missing task is "signin"');
    ok(at(0).passed === true && at(0).status === 'scored', 'cellRuns/passed: a clean score is a pass');
    const cells = summarize(got);
    ok(cells['docs/signin'].medianTurns === 12 && cells['skills/signin'].medianCostUsd === 0.25, 'cellRuns/cells: the cells carry docs turns 12 and skills cost 0.25');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

console.log('\nthe ladder — layers and plan');
ok(LAYERS.map((l) => l.layer).join(',') === 'none,docs,mcp,skills,hook', 'ladder/order: none, docs, mcp, skills, hook');
ok(throwsWith(() => resolveLayers('docs,mcp'), 'layer "mcp" cannot be planned yet'), 'ladder/mcp-refused: the MCP rung has no packet and is refused by name');
ok(throwsWith(() => resolveLayers('hook'), 'layer "hook" cannot be planned yet'), 'ladder/hook-refused: the hook rung has no packet and is refused by name');
ok(throwsWith(() => resolveLayers('docs,nope'), 'layer "nope" is not on the ladder'), 'ladder/unknown: an unknown rung throws by name');
ok(layerOfArm('C0') === 'docs' && layerOfArm('C1') === 'skills' && layerOfArm('N0') === 'none' && layerOfArm('X') === null, 'ladder/arms: C0 is docs, C1 skills, N0 none');
{
  const none = buildPacket('N0'), c0 = buildPacket('C0');
  ok(none.startsWith('# Task') && !none.includes('## Tokens') && !none.includes('## Components') && !none.includes('## Skill:'), 'packet/none: the bare rung is the task alone');
  ok(c0.startsWith(none), 'packet/prefix: C0 is the bare rung plus the docs');
  ok(ALL_ARMS.join(',') === 'N0,C0,C1' && ARMS.join(',') === 'C0,C1', 'packet/default: a default plan stays C0 against C1');
}
{
  const dir = mkdtempSync(resolve(realpathSync(tmpdir()), 'p3-plan-'));
  const quiet = console.log; console.log = () => {};
  try {
    plan(resolve(dir, 'a'), 2, 'none,docs,skills');
    const p = JSON.parse(readFileSync(resolve(dir, 'a', 'plan.json'), 'utf8'));
    console.log = quiet;
    ok(p.runs.map((r: any) => r.id).join(' ') === 'N0-1 C0-1 C1-1 N0-2 C0-2 C1-2', 'plan/interleaved: --layers none,docs,skills plans 2 of each, interleaved');
    ok(p.runs.every((r: any) => r.task === 'signin') && p.runs[0].layer === 'none' && p.runs[2].layer === 'skills', 'plan/keys: each run records its layer and task');
    console.log = () => {};
    plan(resolve(dir, 'b'), 1);
    const d = JSON.parse(readFileSync(resolve(dir, 'b', 'plan.json'), 'utf8'));
    console.log = quiet;
    ok(d.runs.map((r: any) => r.id).join(' ') === 'C0-1 C1-1', 'plan/default: no --layers is C0 against C1, as before');
    console.log = () => {};
    let refused = false;
    try { plan(resolve(dir, 'c'), 1, 'mcp'); } catch (e) { refused = String((e as Error).message).includes('cannot be planned yet'); }
    console.log = quiet;
    ok(refused, 'plan/mcp-refused: --layers mcp throws and plans nothing');
  } finally { console.log = quiet; rmSync(dir, { recursive: true, force: true }); }
}

console.log('\nindependence');
{
  const src = readFileSync(resolve(HERE, 'score-code.ts'), 'utf8');
  ok(!/from '\.\/(baseline|layers)'/.test(src), 'independence/scorer-imports: score-code.ts imports neither baseline.ts nor layers.ts');
}

console.log(failures ? `\n❌ ${failures} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
if (failures) process.exit(1);
