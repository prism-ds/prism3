#!/usr/bin/env node
/**
 * #4465 — THE TYPE-PAGE STALL, LOOPED. TEMPORARY: a diagnostic, not a gate.
 *
 *   node .github/scripts/stall-stress.mjs run --arm control|no-nbc [--minutes 60] [--reps <n>] [--sections 20,35] [--out apps/studio/chrome-record/stall-stress]
 *   node .github/scripts/stall-stress.mjs summary [--out apps/studio/chrome-record/stall-stress]
 *   node .github/scripts/stall-stress.mjs tally <dir>
 *
 * Added 2026-12-06 (owner, option B on #4465). DELETE this file and `.github/workflows/stall-stress.yml` once the
 * stall's cause is fixed; the `CHROME_SECTIONS` selector in `apps/studio/test-chrome.mjs` can stay or go with them.
 * DELETE WITH THEM the arm split (owner, option A, 2026-12-12): `STALL_ARMS`, `launchArm` and the `#4465 stall arm`
 * checks in `apps/studio/test-chrome.mjs`, and `browserSwitches` in `apps/studio/test-bounded.mjs`.
 *
 * THE ARMS. Each lane runs one arm, named in its job name, at the top of its log and in its summary: `control`, the
 * browser as every other run starts it, or `no-nbc`, the same browser with Chromium's NonBlockingCommit feature
 * disabled. Three findings on #4465 read the stalled main thread inside a frame callback's `Element.scrollTo`, waiting on
 * a commit that never completes; without non-blocking commit the main thread never enters that wait from a script. So
 * hits in `control` and none in `no-nbc`, over enough lane-nights, support a lost commit-completion signal; hits in both
 * do not. `--arm` (or `STALL_STRESS_ARM`) is required, passed to the suite as `STALL_STRESS_ARM`, and each repetition's
 * log must confirm it: the suite reads its browser's command line back and prints `#4465 stall arm <arm>:`, or stops.
 * A repetition whose log does not confirm the arm stops the run, so no hit is ever counted to the wrong arm.
 *
 * WHY. About 1% of chrome shard runs stall: a page draws no frame for a minute or more, and 53 of the 76 hits in three
 * weeks (2026-11-15 to 2026-12-06) were on the Type page. #5017 made every located stall carry `nativeReading`, what
 * the kernel saw each browser process doing. At CI's rate, a reading would take weeks to come by itself, so the
 * scheduled workflow runs only the sections that stalled, over and over, on CI's runner image, browser and flags.
 *
 * `run` starts `apps/studio/test-chrome.mjs` once per repetition, with `CHROME_SECTIONS`, the way a CI shard starts
 * it: a fresh Node process and a fresh browser each time, each case in its own context. It writes each repetition's
 * output, every line stamped with the UTC time, to `<out>/rep-<n>.log`, and copies a failed repetition's log and
 * record to `<out>/hits/rep-<n>/`, the artifact the workflow uploads. It stops at `--reps` or when the next repetition
 * would not finish inside `--minutes`, and exits 0 (a hit is data here) unless a repetition's log does not confirm its arm.
 *
 * `summary` reads `<out>` and writes one row per failure line in a failed repetition to `$GITHUB_STEP_SUMMARY` (or
 * stdout): the section, the time, each renderer's main thread as the thread reading classes it (idle pump, an untimed
 * wait, blocked on a mutex, running or other) with its stack's fingerprint label in brackets, whether a fresh CDP
 * session on the page answered, each renderer's main-thread state and the busiest thread from the kernel reading, or
 * "no kernel reading" when the line carries none. It exits 1 when a repetition failed, so a run with a hit reads
 * red in the run list. The workflow is never required and nothing reads its result.
 *
 * `tally` reads every lane's `runs.json` under `<dir>` (the workflow's `tally` job downloads them) and writes one row
 * per arm: lanes, repetitions, hits, other nonzero exits, repetitions whose arm was never confirmed, and suite minutes.
 * The expected lanes are the workflow's matrix (`.github/workflows/stall-stress.yml`, read from disk: the one place the
 * lanes are declared; three per arm). A lane with no artifact, an artifact with no repetition, a lane not in the matrix, or a
 * matrix that does not give every arm the same number of lanes fails the tally by name (exit 1), so a lane that was
 * cancelled or timed out is never a silent zero. A HIT is a failed, arm-confirmed repetition whose failure line carries the
 * fingerprint the readout rule counts (`FINGERPRINT`); any other nonzero exit is its own column, and a repetition whose
 * arm was not confirmed (`arm-unconfirmed`) is counted in neither arm's hits.
 *
 * READING THE RESULT (#5308, #5463). A stall whose thread reading carries either label of the script-scroll commit wait,
 * `commit wait: a script scroll` or `… from a frame callback`, is a hit: it is the same wait, from a scroll on a task or
 * in a frame callback. Before calling the hypothesis supported on the 21-night result, still read every `other-fail`
 * repetition in `no-nbc`: a stall whose stack the reading could not label at all is not a hit, and may be the same wait.
 * A repetition's outcome is fixed when its lane runs, not when the tally is read, so the nights run before #5463 landed
 * on main were tallied under the narrower `commit wait: a script scroll from a frame callback`: a task-caller stall on
 * one of those nights (the only caller since #5344) sits in `other-fail`. Read those nights' `no-nbc` `other-fail`
 * lines for either label too.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const STUDIO = join(REPO, 'apps/studio');
const RECORD = join(STUDIO, 'chrome-record/sections.json');
/** The sections whose arms stalled on the Type page, 2026-11-15 to 2026-12-06 (#4465, comment 7459170120): #2183
 *  type-fluid (35), QA-B9 (21), §43 (43), #3117 (3117), #2192 (30b), section 20 (20) and S6.3 Type edits (20b). */
const SECTIONS = ['20', '20b', '21', '30b', '3117', '35', '43'];
/** A repetition still running after this long is killed and counted as a hit: a stall the suite's own watchdog missed. */
const REP_LIMIT_MS = 25 * 60 * 1000;
/** The longest budget a run takes: 60 + 25 minutes stays inside the loop step's `timeout-minutes: 90`. */
const MAX_MINUTES = 60;

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const OUT = resolve(REPO, arg('out', 'apps/studio/chrome-record/stall-stress'));   // ignored with the records
/** The arms (#4465 arm split). The flag each one sets lives where the browser is launched, `STALL_ARMS` in test-chrome.mjs. */
export const ARMS = ['control', 'no-nbc'];
/** The failure the readout rule counts: the stalled main thread waiting on a commit, from a script scroll, whatever ran it.
 *  A substring of both labels the stack table (`FINGERPRINTS`, test-bounded.mjs) gives that wait, `commit wait: a script
 *  scroll` and `… from a frame callback`, and of neither of the others (`compositor commit wait` among them). Widened by
 *  #5463: since #5344 no frame callback scrolls, and a scroll on a task waited the same way on main (run 49743098066). */
export const FINGERPRINT = 'commit wait: a script scroll';
/** One repetition's outcome. `arm-unconfirmed` (the suite never printed its arm's line: the launch, the probe or the
 *  read-back stopped it) outranks the exit code, so such a repetition is a hit in no arm. A `hit` carries the fingerprint on
 *  a ✗ line; any other nonzero exit is `other-fail`. */
export const outcomeOf = ({ confirmed, code, text }) => {
  if (!confirmed) return 'arm-unconfirmed';
  if (code === 0) return 'pass';
  return text.split('\n').some((l) => l.includes('✗') && l.includes(FINGERPRINT)) ? 'hit' : 'other-fail';
};
const stamp = () => new Date().toISOString().slice(11, 19) + 'Z';

const run = async () => {
  const sections = (arg('sections', process.env.STALL_SECTIONS || '') || SECTIONS.join(',')).trim();
  if (!/^[\w-]+(,[\w-]+)*$/.test(sections)) { console.error(`✗ --sections "${sections}" is not a comma-separated list of section ids`); process.exit(2); }
  // At most MAX_MINUTES, so the budget plus one repetition killed at REP_LIMIT_MS ends inside the workflow step's limit.
  const minutes = Math.min(MAX_MINUTES, Number(arg('minutes', process.env.STALL_MINUTES || '60')));
  const reps = Number(arg('reps', process.env.STALL_REPS || 'Infinity'));
  if (!(minutes > 0) || !(reps > 0)) { console.error('✗ --minutes and --reps must be positive numbers'); process.exit(2); }
  const arm = arg('arm', process.env.STALL_STRESS_ARM || '');
  if (!ARMS.includes(arm)) { console.error(`✗ --arm "${arm}" is not an arm: name one of ${ARMS.join(', ')}`); process.exit(2); }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const deadline = Date.now() + minutes * 60000;
  const runs = [];
  // Written before the first repetition, so a lane that stops before finishing one still uploads a record: the tally
  // then reads "no repetition" off it, not a missing artifact.
  writeFileSync(join(OUT, 'runs.json'), `${JSON.stringify({ arm, sections, minutes, runs }, null, 1)}\n`);
  console.log(`stall stress (#4465), arm ${arm}: sections ${sections}, for ${minutes} min${Number.isFinite(reps) ? ` or ${reps} repetitions` : ''}`);
  for (let rep = 1; rep <= reps; rep++) {
    // The next repetition starts only if one as long as the slowest so far would end inside the budget.
    const slowest = Math.max(0, ...runs.map((r) => r.ms));
    if (rep > 1 && Date.now() + slowest > deadline) break;
    const name = `rep-${String(rep).padStart(2, '0')}`;
    const log = join(OUT, `${name}.log`);
    rmSync(RECORD, { force: true });
    const started = Date.now();
    const code = await new Promise((done) => {
      const child = spawn(process.execPath, ['test-chrome.mjs'], { cwd: STUDIO, env: { ...process.env, CHROME_SHARD: '', CHROME_SECTIONS: sections, STALL_STRESS_ARM: arm }, stdio: ['ignore', 'pipe', 'pipe'] });
      const killer = setTimeout(() => { appendFileSync(log, `[${stamp()}]   ✗ stall stress: the repetition ran past ${REP_LIMIT_MS / 60000} min, so it was killed\n`); child.kill('SIGKILL'); }, REP_LIMIT_MS);
      const tail = { out: '', err: '' };
      const take = (k) => (buf) => {
        const lines = (tail[k] + buf.toString()).split('\n');
        tail[k] = lines.pop();
        for (const l of lines) { appendFileSync(log, `[${stamp()}] ${l}\n`); (k === 'err' ? process.stderr : process.stdout).write(`${name} ${l}\n`); }
      };
      child.stdout.on('data', take('out'));
      child.stderr.on('data', take('err'));
      child.on('close', (c, sig) => {
        clearTimeout(killer);
        for (const k of ['out', 'err']) if (tail[k]) appendFileSync(log, `[${stamp()}] ${tail[k]}\n`);
        done(c ?? (sig ? 128 : 1));
      });
    });
    const ms = Date.now() - started;
    // The suite prints this once it has read its browser's command line back; without it, the browser is not the arm's.
    const text = readFileSync(log, 'utf8');
    const confirmed = text.includes(`#4465 stall arm ${arm}: the browser's command line disables`);
    const outcome = outcomeOf({ confirmed, code, text });
    runs.push({ rep, name, started: new Date(started).toISOString(), ms, code, confirmed, outcome });
    console.log(`${name} (arm ${arm}): exit ${code}, ${outcome}, after ${(ms / 60000).toFixed(1)} min`);
    if (code !== 0) {
      const dir = join(OUT, 'hits', name);
      mkdirSync(dir, { recursive: true });
      copyFileSync(log, join(dir, `${name}.log`));
      if (existsSync(RECORD)) copyFileSync(RECORD, join(dir, 'sections.json'));
    }
    writeFileSync(join(OUT, 'runs.json'), `${JSON.stringify({ arm, sections, minutes, runs }, null, 1)}\n`);
    if (!confirmed) { console.error(`✗ stall stress: ${name}'s log does not confirm arm ${arm} ("#4465 stall arm ${arm}: …"), so the run stops: its hits could not be told apart by arm`); process.exit(1); }
  }
};

/** A failure line that reads as the stall, not as an ordinary assertion. */
const STALL = /render(?:s|ed) no frame|no progress for \d+s|Timeout [\d.]+ms exceeded|did not return within|did not settle within|not running JavaScript|ran past \d+ min|the kernel, over/;
/** What the kernel reading says, from one failure line: each renderer's main thread, and the busiest thread anywhere. */
export const readingOf = (line) => {
  const m = /the kernel, over [\d.]+s: (.*?); host load ([\d.?]+), pressure \(some, 10s\) ([^,]*), (\S+ MB) free/.exec(line);
  if (!m) return null;
  const procs = m[1].split('; ').map((p) => /^(\S+) (\d+): main (.*?)(?:, busiest (.*?))?(?:, (.*))?$/.exec(p)).filter(Boolean);
  const main = procs.filter((p) => p[1] === 'renderer').map((p) => `renderer ${p[2]}: ${p[3]}`);
  const ms = (s) => Number(/\+(\d+)ms$/.exec(s ?? '')?.[1] ?? -1);
  const busy = procs.filter((p) => p[4]).sort((a, b) => ms(b[4]) - ms(a[4]))[0];
  // #4465 PR 1: each renderer's main thread as the thread part classes it, with its fingerprint label in brackets, the
  // renderers not idle in their pump first; and whether a fresh CDP session on the page answered.
  const classed = /; main threads \(build ([^),]+)(, no fingerprint table)?\): (.*?)(?:; \d+ more thread|; threads of |$)/.exec(line);
  const rmains = classed ? classed[3].split(' | ').filter((x) => x.startsWith('renderer ')) : [];
  const idle = (x) => x.includes('idle pump (timed futex 0x89)');
  const cls = classed ? `${[...rmains.filter((x) => !idle(x)), ...rmains.filter(idle)].join('; ') || 'no renderer classed'} (build ${classed[1].slice(0, 8)}${classed[2] ?? ''})` : 'no thread reading';
  const cdp = /; a fresh CDP session on the page: ([^;]*)/.exec(line)?.[1] ?? '—';
  return { main: main.length ? main.join('; ') : 'no renderer read', busiest: busy ? `${busy[1]} ${busy[2]}: ${busy[4]}` : 'none used CPU', host: `load ${m[2]}, pressure ${m[3]}, ${m[4]} free`, classed: cls, cdp };
};

/** The section a line of the suite is in: the last guard above it. */
const sectionAt = (n) => {
  const src = readFileSync(join(STUDIO, 'test-chrome.mjs'), 'utf8').split('\n').slice(0, n);
  for (let i = src.length - 1; i >= 0; i--) { const m = /^if \(runs\('([^']+)'\)\)/.exec(src[i]); if (m) return m[1]; }
  return '?';
};

const summary = () => {
  const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').slice(0, 300);
  let meta = { sections: '?', runs: [] };
  try { meta = JSON.parse(readFileSync(join(OUT, 'runs.json'), 'utf8')); } catch { /* no repetition finished */ }
  const hits = meta.runs.filter((r) => r.code !== 0);
  const total = meta.runs.reduce((a, r) => a + r.ms, 0);
  const md = [`## Stall stress (#4465), arm ${meta.arm ?? '?'}: ${hits.length} hit(s) in ${meta.runs.length} repetition(s)`, '',
    `Sections ${meta.sections}; ${(total / 60000).toFixed(0)} min of suite time. Each hit's full log is in the \`stall-report-*\` artifact.`, ''];
  if (!meta.runs.length) md.push('No repetition finished: read the job log.');
  if (hits.length) md.push('| repetition | section | time (UTC) | renderer main thread [fingerprint] | fresh CDP session | main thread | busiest thread | host | line |', '|---|---|---|---|---|---|---|---|---|');
  for (const r of hits) {
    const dir = join(OUT, 'hits', r.name);
    const lines = readFileSync(join(dir, `${r.name}.log`), 'utf8').split('\n');
    let record = null;
    try { record = JSON.parse(readFileSync(join(dir, 'sections.json'), 'utf8')); } catch { /* the run stopped before it wrote one */ }
    const fails = lines.map((l) => /^\[(\S+)\]\s+✗ (.*)$/.exec(l)).filter(Boolean);
    // An error thrown out of the suite prints no ✗ line: take its message, and its section from the stack's line.
    if (!fails.length) {
      const err = lines.map((l) => /^\[(\S+)\] (\w*Error\b.*|\w+\.\w+: .*)$/.exec(l)).find(Boolean);
      const at = lines.map((l) => /test-chrome\.mjs:(\d+):\d+/.exec(l)).filter(Boolean).pop();   // the outermost frame
      if (err) fails.push([null, err[1], `${at ? `section ${sectionAt(Number(at[1]))}: ` : ''}uncaught: ${err[2]}`]);
    }
    const stalls = fails.filter((f) => STALL.test(f[2]));
    for (const [, time, text] of stalls.length ? stalls : fails.slice(0, 3)) {
      const section = /^section (\S+): (?:no progress|uncaught)/.exec(text)?.[1]
        ?? record?.sections.find((s) => s.assertions.includes(text))?.id
        ?? `? (${text.split(':')[0].slice(0, 40)})`;
      const k = readingOf(text);
      md.push(`| ${r.name} | ${cell(section)} | ${time} | ${cell(k ? k.classed : 'no kernel reading')} | ${cell(k ? k.cdp : '—')} | ${cell(k ? k.main : 'no kernel reading')} | ${cell(k ? k.busiest : '—')} | ${cell(k ? k.host : '—')} | ${cell(text.slice(0, 160))} |`);
    }
    if (!fails.length) md.push(`| ${r.name} | ? | ${r.started.slice(11, 19)}Z | exit ${r.code}, no failure line | — | — | — | — | — |`);
  }
  const text = `${md.join('\n')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  process.stdout.write(text);
  if (hits.length) process.exit(1);
};

/** The lanes the workflow declares: its matrix's `{ lane: n, arm: a }` entries, read from the YAML text. */
export const expectedLanes = (yml) => [...yml.matchAll(/^\s*- \{ lane: (\d+), arm: ([\w-]+) \}\s*$/gm)].map((m) => ({ lane: Number(m[1]), arm: m[2], name: `runs-${m[1]}-${m[2]}` }));
const WORKFLOW = join(REPO, '.github/workflows/stall-stress.yml');

/** One row per arm over every lane's `runs.json` under `dir`, against the lanes `expected` (the matrix). Returns the
 *  markdown and the problems; a problem fails the tally. */
export const tallyOf = (dir, expected) => {
  const problems = [];
  const per = new Map(ARMS.map((a) => [a, { lanes: 0, reps: 0, hits: 0, other: 0, unconfirmed: 0, ms: 0, none: 0 }]));
  if (!expected.length) problems.push('the workflow matrix names no lane, so there is nothing to tally');
  for (const e of expected) if (!per.has(e.arm)) problems.push(`matrix lane ${e.lane} names arm "${e.arm}", which is no arm (${ARMS.join(', ')})`);
  if (new Set(expected.map((e) => e.lane)).size !== expected.length) problems.push('the matrix repeats a lane number');
  const counts = ARMS.map((a) => expected.filter((e) => e.arm === a).length);
  if (new Set(counts).size !== 1 || counts[0] === 0) problems.push(`the matrix does not give every arm the same number of lanes (${ARMS.map((a, i) => `${a} ${counts[i]}`).join(', ')})`);
  const present = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];
  for (const d of present) if (!expected.some((e) => e.name === d)) problems.push(`${d} is no lane of the matrix`);
  for (const e of expected) {
    const t = per.get(e.arm) ?? per.set(e.arm, { lanes: 0, reps: 0, hits: 0, other: 0, unconfirmed: 0, ms: 0, none: 0 }).get(e.arm);
    t.lanes++;
    let meta = null;
    try { meta = JSON.parse(readFileSync(join(dir, e.name, 'runs.json'), 'utf8')); } catch { /* none uploaded */ }
    if (!meta) { t.none++; problems.push(`lane ${e.lane} (${e.arm}) uploaded no ${e.name}/runs.json: it was cancelled, timed out or failed before its first repetition`); continue; }
    if (meta.arm !== e.arm) { problems.push(`lane ${e.lane}'s runs.json says arm ${meta.arm}, the matrix says ${e.arm}`); continue; }
    if (!meta.runs?.length) { t.none++; problems.push(`lane ${e.lane} (${e.arm}) ran no repetition`); continue; }
    for (const r of meta.runs) {
      t.reps++;
      t.ms += r.ms;
      if (r.outcome === 'hit') t.hits++;
      else if (r.outcome === 'other-fail') t.other++;
      else if (r.outcome === 'arm-unconfirmed') t.unconfirmed++;
      else if (r.outcome !== 'pass') problems.push(`lane ${e.lane}, ${r.name}: outcome "${r.outcome}" is none of pass, hit, other-fail, arm-unconfirmed`);
    }
  }
  const md = ['## Stall stress (#4465): hits per arm', '',
    '| arm | lanes expected | lanes with no repetition | repetitions | hits | other nonzero exits | arm unconfirmed | suite minutes |', '|---|---|---|---|---|---|---|---|'];
  for (const [arm, t] of per) md.push(`| ${arm} | ${t.lanes} | ${t.none} | ${t.reps} | ${t.hits} | ${t.other} | ${t.unconfirmed} | ${(t.ms / 60000).toFixed(0)} |`);
  md.push('', 'A hit is a failed repetition whose failure line carries the fingerprint `' + FINGERPRINT + '`, the one the readout rule on #4465 counts. Other nonzero exits are not counted: read their lane summaries. A repetition whose arm was not confirmed is counted in neither arm.');
  if (problems.length) md.push('', `**The tally is incomplete (${problems.length}): the counts above undercount.**`, '', ...problems.map((p) => `- ${p}`));
  return { text: `${md.join("\n")}\n`, problems, per: Object.fromEntries(per) };
};

const tally = (dir) => {
  const { text, problems } = tallyOf(dir, expectedLanes(readFileSync(WORKFLOW, 'utf8')));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  process.stdout.write(text);
  if (problems.length) { console.error(`✗ stall stress tally: ${problems.length} problem(s), the first: ${problems[0]}`); process.exit(1); }
};

const mode = process.argv[2];
if (import.meta.url === `file://${process.argv[1]}`) {
  if (mode === 'run') await run();
  else if (mode === 'summary') summary();
  else if (mode === 'tally' && process.argv[3]) tally(resolve(process.argv[3]));
  else { console.error('usage: stall-stress.mjs run --arm control|no-nbc [--minutes n] [--reps n] [--sections a,b] [--out dir] | summary [--out dir] | tally <dir>'); process.exit(2); }
}
