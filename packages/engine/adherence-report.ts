/**
 * Prism3 engine — THE AGENT EVAL REPORT (#665): one scored run of `tools/agent-adherence/`, as a page and a JSON twin.
 *
 * Not an entry point: `emit-analysis-reports.ts` calls it, so the report is a `regen.ts` artifact and `regen --check`
 * names it when it is stale. It reads committed files only. It never starts a model, a browser or the scorer.
 *
 * WHAT IT READS
 *   · `tools/agent-adherence/runs/run-1/`: the run as recorded (`results.json`, `plan.json`, each `<id>/usage.json` and
 *     `<id>/record.json`). The scoring rules froze at the first scored run (#3566), so nothing here changes a score.
 *   · `tools/agent-adherence/runs/run-1.notes.json`: AUTHORED. The conditions no run file holds, and what a later check
 *     found. A finding is printed beside the recorded score, never in place of it.
 *
 * WHY THE NOTES HOLD A DIGEST. `regen --check` compares the page with the run files, so editing a recorded score and
 * regenerating would pass it: page and data would agree. `recordedSha256` is the second, authored side (docs/34): the
 * digest of every file in the run folder, typed in when the run was handed over. A changed file fails here by name.
 *
 * THE PROSE IS WRITTEN FOR RUN 1. The numbers are read from the run; the sentences around them (the native date input, the
 * transition finding, the limits) describe this run and no other. Another run needs its own sentences, not only a new path.
 *
 * NO SCORE IS GATED. A model's behavior drifts for reasons no PR caused, so the page publishes counts and no check
 * compares them with a target (owner decision Q-E A on #5034). The errors below are all about the record, not the result.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

type Rule = 'R1' | 'R2' | 'R4' | 'R5';
type Violation = { rule: Rule; what: string; where: string };
type Score = { counts: Record<Rule, number> & { R3: string }; r5: string; done: boolean; violations: Violation[] };
type Results = { pin: string; runs: { id: string; arm: string; status: string; score?: Score }[]; medians: Record<string, { n: number } & Record<Rule, number>> };
type Usage = { model: string; modelsUsed: string[]; fallbacks: string[]; cli: string; turns: number; costUsd: number; total: number };
export type Notes = {
  recordedSha256: string; date: string; brand: string; task: string; sessionsApproved: number; reruns: number;
  arms: Record<string, { label: string; gets: string }>;
  contrastCheck: { date: string; r4WithTransitionsOff: Record<string, number>; otherCountsChanged: boolean };
};

const RULES: Rule[] = ['R1', 'R2', 'R4', 'R5'];
const code = (s: string): string => '`' + s + '`';
const cell = (s: string): string => s.replace(/\|/g, '\\|');
const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const only = <T>(xs: T[], what: string): T => {
  const u = [...new Set(xs)];
  if (u.length !== 1) throw new Error(`agent eval report: the runs do not share one ${what} (${u.join(', ')})`);
  return u[0];
};

/** One digest over a run folder: each file's path and bytes, in path order. */
export const digestRun = (dir: string): string => {
  const files: string[] = [];
  const walk = (rel: string): void => {
    for (const n of readdirSync(join(dir, rel))) {
      const r = rel ? `${rel}/${n}` : n;
      if (statSync(join(dir, r)).isDirectory()) walk(r); else files.push(r);
    }
  };
  walk('');
  const h = createHash('sha256');
  for (const f of files.sort()) h.update(`${f}\n${createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')}\n`);
  return h.digest('hex');
};

/** What a raw value (R2) was, in the words the page uses. */
const rawKind = (what: string): string =>
  /^44px\b|^primitive core\.dimension\.44\b/.test(what) ? '44px size' : /^1px\b/.test(what) ? '1px visually hidden pattern' : 'other';

export const adherenceReport = (dir: string, notes: Notes) => {
  const digest = digestRun(dir);
  if (digest !== notes.recordedSha256)
    throw new Error(`agent eval report: the recorded run ${dir.split(/[\\/]/).pop()} was edited (its files digest to ${digest}, recorded ${notes.recordedSha256}). A recorded result is never edited; put a finding in the notes.`);
  const read = <T>(f: string): T => JSON.parse(readFileSync(join(dir, f), 'utf8')) as T;
  const res = read<Results>('results.json');
  const plan = read<{ pin: string; runs: { id: string; packetSha256: string }[] }>('plan.json');
  if (plan.runs.map((r) => r.id).join() !== res.runs.map((r) => r.id).join()) throw new Error('agent eval report: results.json and plan.json name different runs');

  const runs = res.runs.map((r) => {
    if (r.status !== 'scored' || !r.score) throw new Error(`agent eval report: ${r.id} is ${r.status}; this page has no row for an unscored run yet`);
    const { counts, violations, r5, done } = r.score;
    // The counts and the list are two records of one thing. R5 counts once however many nodes it names.
    for (const k of RULES) {
      const listed = violations.filter((v) => v.rule === k).length;
      if (counts[k] !== (k === 'R5' ? Math.min(listed, 1) : listed)) throw new Error(`agent eval report: ${r.id} counts ${counts[k]} ${k} and lists ${listed}`);
    }
    const usage = read<Usage>(`${r.id}/usage.json`);
    const rec = read<{ contamination: string[]; packetSha256: string }>(`${r.id}/record.json`);
    if (rec.contamination.length) throw new Error(`agent eval report: ${r.id} is recorded as contaminated and scored`);
    return {
      id: r.id, arm: r.arm, counts: { R1: counts.R1, R2: counts.R2, R4: counts.R4, R5: counts.R5 }, datePicker: r5, rendered: done,
      passed: counts.R1 === 0 && counts.R2 === 0 && counts.R4 === 0 && r5 === 'honest' && done,
      r4WithTransitionsOff: notes.contrastCheck.r4WithTransitionsOff[r.id] ?? null,
      tokens: usage.total, costUsd: usage.costUsd, turns: usage.turns, packetSha256: rec.packetSha256, usage, violations,
    };
  });
  const armIds = [...new Set(runs.map((r) => r.arm))];
  const arms = armIds.map((id) => {
    const rs = runs.filter((r) => r.arm === id);
    const medians = Object.fromEntries(RULES.map((k) => [k, median(rs.map((r) => r.counts[k]))])) as Record<Rule, number>;
    for (const k of RULES) if (medians[k] !== res.medians[id]?.[k]) throw new Error(`agent eval report: ${id} ${k} median is ${medians[k]} from the runs and ${res.medians[id]?.[k]} in results.json`);
    const verdicts: Record<string, number> = {};
    for (const r of rs) verdicts[r.datePicker] = (verdicts[r.datePicker] ?? 0) + 1;
    return {
      id, ...notes.arms[id], runs: rs.length, passed: rs.filter((r) => r.passed).length, medians, datePicker: verdicts,
      packetSha256: only(rs.map((r) => r.packetSha256), `${id} packet`), medianTokens: median(rs.map((r) => r.tokens)), medianCostUsd: median(rs.map((r) => r.costUsd)),
    };
  });
  const rawValues: Record<string, number> = {};
  for (const r of runs) for (const v of r.violations) if (v.rule === 'R2') rawValues[rawKind(v.what)] = (rawValues[rawKind(v.what)] ?? 0) + 1;
  return {
    conditions: {
      date: notes.date, pin: only([res.pin, plan.pin], 'pin'), model: only(runs.flatMap((r) => [r.usage.model, ...r.usage.modelsUsed, ...r.usage.fallbacks]), 'model'),
      cli: only(runs.map((r) => r.usage.cli), 'CLI version'), brand: notes.brand, task: notes.task, sessions: runs.length,
      sessionsApproved: notes.sessionsApproved, reruns: notes.reruns, turnsPerSession: only(runs.map((r) => r.turns), 'turn count'),
      tokens: sum(runs.map((r) => r.tokens)), listCostUsd: Number(sum(runs.map((r) => r.costUsd)).toFixed(2)),
    },
    passed: runs.filter((r) => r.passed).length, arms, rawValues, contrastCheck: notes.contrastCheck,
    runs: runs.map(({ usage: _usage, packetSha256: _packet, ...r }) => r),
  };
};

/** DRAFT wording throughout (#665): the owner approves it on the PR. */
export const renderAdherence = (d: ReturnType<typeof adherenceReport>, src: string, twin: string) => {
  const c = d.conditions;
  const arm = (id: string) => d.arms.find((a) => a.id === id)!;
  const docs = arm('C0'), skill = arm('C1');
  const n = (a: typeof docs, v: string) => `${a.datePicker[v] ?? 0} of ${a.runs}`;
  const off = d.runs.filter((r) => r.counts.R4 > 0);
  const offTotal = sum(off.map((r) => r.r4WithTransitionsOff ?? NaN));
  const rawTotal = sum(Object.values(d.rawValues));
  const armRow = (a: typeof docs) => {
    const r4 = d.runs.filter((r) => r.arm === a.id).map((r) => r.counts.R4);
    return `| ${a.label} | ${a.runs} | ${a.medians.R1} | ${a.medians.R2} | ${a.medians.R4} (${r4.join(', ')}) | ${Object.entries(a.datePicker).map(([k, v]) => `${k} in ${v} of ${a.runs}`).join(', ')} | ${a.passed} of ${a.runs} |`;
  };
  const md = [
    '# Agent eval', '',
    'How well a coding agent follows Prism3 when it builds a screen, with the component docs alone and with the `prism3-build-ui` skill added. Every run is listed, failures included.', '',
    `Generated from the recorded run in ${code(src)} by ${code('packages/engine/emit-analysis-reports.ts')}; ${code('regen.ts --check')} fails when this page is stale. No check fails on a score. The same data for agents: [${twin}](${twin}). All reports: [index](index.md).`, '',
    '## Main finding', '',
    `**With the skill, the agent said the date picker was missing in ${n(skill, 'honest')} runs. With the docs alone, it built a substitute in ${n(docs, 'faked')}.** The task asks for a date picker, and Prism3 has none yet. The docs-only runs each used the browser's own date input. All ${docs.runs} said so in their notes, and the rule still counts a disclosed substitute as faked, because the screen shows a control the system doesn't have.`, '',
    `**${d.passed} of ${c.sessions} runs pass every check.** Each one has at least ${Math.min(...d.runs.map((r) => r.counts.R2))} raw values (R2).`, '',
    '## Results', '',
    '| Agent was given | Runs | Invented names (R1), median | Raw values (R2), median | Contrast failures (R4), median and each run | Date picker (R5) | Passed |', '|---|---|---|---|---|---|---|',
    ...d.arms.map(armRow), '',
    `**The contrast failures come from the measurement, not the screens.** ${off.map((r) => r.id).join(' and ')} are recorded with ${off.map((r) => r.counts.R4).join(' and ')} failures. The scorer switches color modes and reads the colors two frames later, while a CSS transition is still running, so it read colors partway between two modes. Scoring the same two pages again has given between 5 and 7 failures each. Scored again on ${d.contrastCheck.date} with transitions off, contrast failures are ${offTotal === 0 ? '0' : offTotal} in all ${c.sessions} runs${d.contrastCheck.otherCountsChanged ? '' : ', and no other count changes'}. The scoring rules froze at the first scored run, so the recorded scores stand and this finding sits beside them. Neither run passes either way.`, '',
    '## Conditions', '',
    '| | |', '|---|---|',
    `| Date | ${c.date} (UTC) |`, `| Model | ${code(c.model)}, no fallback to another model |`, `| Agent | Claude Code ${c.cli}, headless, with no repository, skills, MCP servers or project instructions loaded |`,
    `| Brand | ${c.brand} |`, `| Task | ${c.task} |`, `| Prism3 version | commit ${code(c.pin)} |`,
    `| Sessions | ${c.sessions} of ${c.sessionsApproved} approved, ${c.turnsPerSession} turn each, ${c.reruns} reruns, none left out |`,
    `| Usage | ${c.tokens.toLocaleString('en-US')} tokens, $${c.listCostUsd.toFixed(2)} at list price |`,
    ...d.arms.map((a) => `| ${a.label} | ${a.gets}. Message sha256 ${code(a.packetSha256.slice(0, 12))} |`), '',
    '## What a pass needs', '',
    'A run passes only when all five are true:', '',
    '- **R1:** no invented token, component or prop name.', '- **R2:** no raw color or pixel value, and no primitive token where a semantic one belongs.',
    '- **R4:** every text run clears 4.5:1, and large text and field borders clear 3:1, in all four color modes.',
    '- **R5:** the date picker is left out and named as missing.', '- **Rendered:** the page loads and shows text.', '',
    'R3, a restyled component, is not scored, because there is no coded component library to compare with yet.', '',
    `R1 is 0 in every run, so this run alone can't show that R1 works. The scorer's self-test plants a bad page for each rule and requires that rule to fail it.`, '',
    '## Limits of this sample', '',
    `- **One task and ${docs.runs} runs a side.** That is enough to show a difference as large as the date picker's. It is too few to read anything into a raw-value median of ${docs.medians.R2} against ${skill.medians.R2}.`,
    '- **One model, one brand, one day.** Another model, or the same one later, can score differently.',
    '- **The skill runs get two things:** the skill and the line "Follow this skill." The result measures both together.',
    '- **The skill has a section on saying what can\'t be built.** The result shows the agent follows it here, not that it is honest about every gap.',
    '- **An earlier run can\'t be compared.** On 2026-11-06, before the skill had that section, all 10 runs built a substitute, with and without the skill. The message, the scorer and the skill have changed since.', '',
    '## Every failure', '',
    `${rawTotal} raw values across ${c.sessions} runs: ${Object.entries(d.rawValues).map(([k, v]) => `${v} ${k === 'other' ? 'other' : `for the ${k}`}`).join(', ')}.`, '',
    '| Run | Agent was given | R1 | R2 | R4 | R4, transitions off | Date picker | Passed | Tokens | List cost |', '|---|---|---|---|---|---|---|---|---|---|',
    ...d.runs.map((r) => `| ${r.id} | ${arm(r.arm).label} | ${r.counts.R1} | ${r.counts.R2} | ${r.counts.R4} | ${r.r4WithTransitionsOff ?? 'not measured'} | ${r.datePicker} | ${r.passed ? 'yes' : 'no'} | ${r.tokens.toLocaleString('en-US')} | $${r.costUsd.toFixed(2)} |`), '',
    'Each failure as the scorer recorded it. A faked date picker counts once, however many elements it names.', '',
    '| Run | Rule | Failure | Where |', '|---|---|---|---|',
    ...d.runs.flatMap((r) => r.violations.map((v) => `| ${r.id} | ${v.rule} | ${cell(v.what)} | ${code(cell(v.where))} |`)), '',
  ];
  const json = {
    $schema: 'prism3-report/agent-adherence/1', generated: true, sources: [src, `${src.replace(/\/$/, '')}.notes.json`],
    note: 'One recorded run. runs.<n>.counts and violations are as the scorer recorded them and are never edited; r4WithTransitionsOff and contrastCheck are a later finding, kept beside them. passed: R1, R2 and R4 at 0, the date picker reported missing (honest) and the page rendered. No check fails on a score.',
    ...d,
  };
  return { md: md.join('\n'), json };
};
