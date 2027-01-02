/**
 * EVERY ENDING A RUN CAN HAVE (#6615, #6761, #6724, #6729; owner decision A, 2026-12-31: Updates says "Failed" only when
 * something failed).
 *
 *   npx tsx apps/studio/test-run-ending.ts
 *
 * The list is written by hand: each way a step or a write can end, the verdict the plugin gives it (its headline typed
 * here), how it must be read, and the mark History draws. Then the run's own words for the endings Update file's run can
 * have. Only an ending listed as `failed` may read as a failure anywhere.
 *
 * INDEPENDENT OF THE SUBJECT (docs/34): every expectation is a literal. Nothing is computed from `endingOf`'s order.
 *
 * Mutations that fail here by name (each after a `wip:` commit):
 *   · `asked` read as a failure (the `v.asked` line dropped from `endingOf`) → `ending/brand moved`, `run/asked`;
 *   · an agent's refusal read as a failure (the `v.agent` line dropped) → `ending/agent refused`;
 *   · `v.cut` dropped from `endingOf` → `ending/stopped adding sets`, `run/stopped adding sets`;
 *   · `cut` not read by `stripVerdict` → `run/stopped adding sets`.
 */
import { endingOf, runStoppedClean, stoppedClean, type Ending, type Judged } from './src/state/run-ending';
import { endedAs, kindOf, readingKind } from './src/shell/activity';
import { STRIP_COPY, startStripRun, stripVerdict } from './src/state/status-strip';
import { startUpdate, stepDone, stepFailed, type StepKey, type UpdateRun } from './src/state/update-file';
import { cutAfter, record, startRun, stopRun, runVerdict } from './src/state/build-queue';
import { NOTHING_DONE, startEnded } from './src/state/start-steps';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = JSON.stringify;

// ── the endings, by hand ──
const ENDINGS: readonly (readonly [string, Judged, Ending])[] = [
  ['clean', { ok: true, headline: '✓ applied' }, 'done'],
  ['done with problems (To add)', { ok: false, warn: true, headline: '⚠ Built 9 sets · 5 with problems' }, 'warned'],
  ['sets that failed', { ok: false, failed: 2, headline: 'Built 1 of 3 sets' }, 'failed'],
  ['the theme failed', { ok: false, headline: '✗ apply failed' }, 'failed'],
  ['the update refused', { ok: false, headline: '✗ update refused' }, 'failed'],
  ['the mode cap, the person’s press', { ok: false, declined: true, headline: '✗ not applied' }, 'failed'],
  ['stopped before writing', { ok: false, headline: '⚠ stopped before writing: nothing updated' }, 'stopped'],
  ['stopped after a set', { ok: false, headline: '⚠ stopped after tag: 3 of 12 sets updated' }, 'stopped'],
  ['stopped adding sets', { ok: false, cut: { after: 'button' }, headline: 'Stopped after 1 of 2 sets' }, 'stopped'],
  ['stopped, and a table failed', { ok: false, failed: 1, headline: '⚠ stopped after table 2' }, 'failed'],
  ['brand moved', { ok: false, asked: true, headline: '✗ not applied' }, 'asked'],
  ['two names collide', { ok: false, asked: true, headline: '⚠ 2 collisions' }, 'asked'],
  ['agent refused', { ok: false, declined: true, agent: true, headline: '✗ not applied' }, 'refused'],
  ['agent refused by a question', { ok: false, asked: true, agent: true, headline: '✗ not applied' }, 'refused'],
  ['agent’s write failed part-way', { ok: false, agent: true, headline: '✗ apply failed' }, 'failed'],
];
for (const [name, v, want] of ENDINGS) ok(endingOf(v) === want, `ending/${name}: ${want} (${endingOf(v)})`);
ok(ENDINGS.filter((e) => e[2] === 'failed').length === 6, 'ending/failures: six of the fifteen are failures');

// History's mark for an operation's own result: only a failure is `bad`.
ok(J([kindOf(true, '✓'), kindOf(false, '⚠ x'), kindOf(false, '✗ x'), kindOf(false, '⚠ x', 1)]) === J(['ok', 'warn', 'bad', 'bad']), 'mark/kinds: a warning, a failure, and a warning with a failed item');

// A run of sets the person stopped, on its own row: no ⚠ in its headline, so only `cut` says it isn't a failure (#6724).
// Mutation: History's row marked by `kindOf` without `cut` → `mark/stopped sets`.
const row = (more: object) => readingKind({ state: 'bad', ref: 1, verdict: 'Stopped after 1 of 2 sets', summary: null, phase: null, progress: null, agent: false, ...more });
ok(J([row({ cut: true }), row({})]) === J(['warn', 'bad']), `mark/stopped sets: a cut run of sets is marked as a stop, not a failure (${J([row({ cut: true }), row({})])})`);

// And History's own result says the same, not only the mark the Updates button takes. Mutation: the stop's case dropped
// from `endedAs` → `history/stopped sets`.
const histories = [{ cut: true }, {}, { agent: true, declined: true }].map((m) => endedAs({ state: 'bad', ref: 1, verdict: 'Stopped after 1 of 2 sets', summary: null, phase: null, progress: null, agent: false, ...m }));
ok(J(histories) === J([{ kind: 'warn' }, {}, { ok: true, verdict: 'Refused', causes: null, refused: true }]), `history/stopped sets: History records a cut run as a warning and an agent's refusal as Refused (${J(histories)})`);

// ── Update file's run ──
const T = 0;
const nameOf = (id: string): string => ({ button: 'Button', tag: 'Tag' } as Record<string, string>)[id] ?? id;
const said = (run: UpdateRun, steps: readonly StepKey[], stopped = false): unknown => {
  const v = stripVerdict({ results: run.results, steps, stopped, run: startStripRun(T), now: 14_000, nameOf });
  return [v.tone, v.what, v.stopped];
};

const asked = stepDone(startUpdate(['theme', 'update'], []), false, '✗ not applied', false, null, null, null, 0, { asked: true });
ok(J(said(asked, ['theme', 'update'])) === J(['warn', 'Waiting for your answer', false]), `run/asked: waiting for the person, not stopped at Theme (${J(said(asked, ['theme', 'update']))})`);
ok(asked.done && !asked.results.some(stepFailed), 'run/asked ends: the run waits, and no step of it failed');
ok(STRIP_COPY.waiting === 'Waiting for your answer', 'run/asked words');

// Stop while adding sets, through the queue as the panel keeps it (#6724).
const CAT = ['button', 'tag'].map((id) => ({ id, name: id, nests: [] })) as unknown as Parameters<typeof startRun>[2];
let q = startRun('selection', ['button', 'tag'], CAT);
q = record(stopRun(q), { id: 'button', result: 'ok', headline: '' });
const cut = cutAfter(q);
ok(J(cut) === J({ after: 'button' }), `cut/after: the set added before the stop (${J(cut)})`);
const halted = stepDone({ ...startUpdate(['sets', 'guides'], q.ids), stopping: true }, false, runVerdict(q, CAT).headline, false, null, null, null, 0, cut ? { cut } : {});
ok(J(said(halted, ['sets', 'guides'], true)) === J(['warn', 'Stopped after Button', true]), `run/stopped adding sets: "Stopped after Button" (${J(said(halted, ['sets', 'guides'], true))})`);
const only = stepDone({ ...startUpdate(['sets'], q.ids), stopping: true }, false, runVerdict(q, CAT).headline, false, null, null, null, 0, cut ? { cut } : {});
ok(J(said(only, ['sets'], true)) === J(['warn', 'Stopped after Button', true]), `run/stopped adding sets, the last step: the same (${J(said(only, ['sets'], true))})`);
const bad = startRun('selection', ['button', 'tag'], CAT);
ok(cutAfter(record(stopRun(bad), { id: 'button', result: 'failed', headline: '' })) === null, 'cut/failed: a stop with a failed set is no clean stop');

const broke = stepDone(startUpdate(['theme'], []), false, '✗ apply failed');
ok(J(said(broke, ['theme'])) === J(['bad', 'Stopped at Theme', false]), `run/failed: a real failure still says where (${J(said(broke, ['theme']))})`);

// Start's steps say nothing failed of a run that asked.
ok(startEnded(NOTHING_DONE, asked.steps.length ? { ...asked, steps: ['setup', 'theme'] } : asked, '0:01', 0).failed === null, 'start/asked: Start’s step doesn’t read as failed');
ok(startEnded(NOTHING_DONE, { ...broke, steps: ['setup', 'theme'] }, '0:01', 0).failed !== null, 'start/failed: a failure still does');

// #7203 (owner, 2027-01-01): a run a person stopped reads Stopped, unless something else went wrong too. The causes are
// typed as the writers send them. MUTATIONS: `ofStop` true for every cause → `stopped with a real problem`; false for every
// cause → `stopped, sets left`.
const left = { kind: 'warn' as const, subject: 'tag', what: 'not built', reasons: [] };
const notDone = { kind: 'warn' as const, subject: 'tag', what: 'not updated', reasons: ['Stopped after Button, as asked. Not updated, and still due: Tag.'] };
const broken = { kind: 'bad' as const, subject: 'badge', what: 'not updated', reasons: ['Figma refused the write.'] };
ok(stoppedClean(true, 0, [left]) && stoppedClean(true, undefined, [notDone]) && stoppedClean(true, 0, []), '#7203 stopped, sets left: Stopped');
ok(!stoppedClean(true, 0, [left, broken]) && !stoppedClean(true, 1, []) && !stoppedClean(true, 0, [{ kind: 'warn', subject: 'tag', what: 'built with problems', reasons: [] }]), '#7203 stopped with a real problem: not Stopped');
ok(!stoppedClean(false, 0, [left]), '#7203 not stopped: not Stopped');
const st = (state: string, words: string, causes: readonly typeof broken[] = []) => ({ state, words, causes });
ok(runStoppedClean({ stopped: true, steps: [st('ok', '✓ applied'), st('warn', '⚠ stopped after button: 1 of 2 sets updated', [notDone as never]), st('skip', '')] }), '#7203 run, stopped in Update: Stopped');
ok(!runStoppedClean({ stopped: true, steps: [st('warn', '⚠ applied, 2 misses'), st('skip', '')] }), '#7203 run, stopped after a step that warned: not Stopped');
ok(!runStoppedClean({ stopped: false, steps: [st('ok', '✓ applied')] }), '#7203 run not stopped: not Stopped');

console.log(`\n${executed - failed}/${executed} passed`);
if (executed !== 35) { console.error(`expected 35 arms, ran ${executed}`); process.exit(1); }
if (failed) process.exit(1);
