/**
 * #4875 (owner decision 2026-12-03 B) — WHAT THE DRAWER SHOWS OF A RUN, THE AGENT LINK'S `activity` RETURNS.
 *
 *   npx tsx apps/plugin/test-activity-parity.ts
 *
 * An agent driving the plugin kept asking the owner to paste the Activity drawer, because `activity` (#3309) left out
 * what the drawer draws: a result's causes (why, what stays, what to do), Update file's steps, and a run still out. This
 * holds each, through the code each side reads it with:
 *   · a write's verdict (`component-update-result`, with lines, causes and a publish description) reaches the drawer
 *     through the panel's own parse and host session (`toHostMessage`, then `reduce`, the reducer the drawer's reading is
 *     built on) and the log through
 *     `post`, the call `main.ts` makes as it posts the message: both are given the one message;
 *   · Update file's run: its steps as the drawer's own `UpdateReading` holds them, through `activitySteps` (what the panel
 *     posts in the run's `activity-note`) and the log's `note`;
 *   · a run in progress: the drawer's own `ActivityReading`, through `runningRows` (what the panel posts as
 *     `activity-running`, and what the drawer's bar row reads its phase with) and the log's `setRunning`.
 *
 * INDEPENDENCE (docs/34). EXPECTED is typed here, by hand: each field the drawer draws for the run, in the drawer's own
 * words (`shell/activity.ts`: a cause's what, subject, reasons, step, why, what stays and what to do; the lines; the
 * publish description; each step's name, state, words, lines; a running row's phase, progress and Agent tag). Nothing
 * here derives the expectation from the log's type or from the code under test. The browser half — that the panel posts
 * what its drawer draws — is `test-build-verdict.mjs`'s `#4875` arm.
 *
 * Mutations this fails by name:
 *   · the log's `post` keeping no causes again (`causes: causesIn(m.causes)` → `causes: []`, #3326's strip) →
 *     `parity/verdict-causes`.
 *   · `note` dropping Update file's steps (`steps: stepsIn(n.steps)` → `steps: []`) → `parity/update-steps`.
 *   · `runningRows` dropping an agent's run (`.filter((k) => … && !r.ops[k].agent)`) → `parity/running`.
 *   · #4893: the log filing Draw specs' verdict under components again (`? 'specs' : kind` → `? 'components' : kind` in
 *     `post`) → `parity/specs-panel` and `parity/specs-agent`; `asSpecs` re-filing every verdict kind (dropping its
 *     `m.type === 'component-update-result'` test) → `parity/specs-scope`; `asSpecs` leaving its flag set after `f`
 *     (no `finally`) → `parity/update-components`.
 */
import { createActivityLog } from './src/activity-log';
import { activitySteps, runningRows, type ActivityReading, type OpReading } from '../studio/src/shell/activity';
import { reduce, initialHostSession } from '../studio/src/state/host-session';
import { toHostMessage } from '../studio/src/write-adapter';

let failed = 0;
let passed = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) { passed++; return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));

const log = () => createActivityLog({ now: () => new Date('2026-12-03T10:00:00.000Z'), commit: null, build: 'test' });

// ── a write's verdict ────────────────────────────────────────────────────────────────────────────────
{
  const CAUSE = { kind: 'warn' as const, subject: 'tag', what: 'Built with problems', reasons: ['Size=Small: no text style'], step: 'To add',
    why: 'Why it happened.', stays: 'The other members stay.', todo: 'Fix the text style, then build again.' };
  const msg = { type: 'component-update-result' as const, ok: false, headline: '⚠ Updated with problems', summary: 'tag: 3 updated.', lines: ['tag: 3 updated.'],
    publish: 'Tag: 3 members updated.', causes: [CAUSE] };
  // The drawer's side: the panel's host session, given the message.
  const hm = toHostMessage({ pluginMessage: msg });
  const drawer = (hm ? reduce(initialHostSession(), hm).componentUpdate : null) as Record<string, unknown> | null ?? {};
  // The log's side: the same message, as `main.ts` records it.
  const l = log();
  l.post(msg, 'panel', null);
  const row = l.list().runs[0] as unknown as Record<string, unknown>;
  // Typed here: what the drawer draws of this result.
  const WANT = { headline: '⚠ Updated with problems', lines: ['tag: 3 updated.'], publish: 'Tag: 3 members updated.',
    causes: [{ kind: 'warn', subject: 'tag', what: 'Built with problems', reasons: ['Size=Small: no text style'], step: 'To add', why: 'Why it happened.', stays: 'The other members stay.', todo: 'Fix the text style, then build again.' }] };
  ok(canon({ headline: drawer.headline, lines: drawer.lines, publish: drawer.publish, causes: drawer.causes }) === canon(WANT),
    `parity/drawer-reads: the panel's host session holds the verdict's headline, lines, publish description and causes for the drawer — got ${canon(drawer)}`);
  ok(canon(row.causes) === canon(WANT.causes),
    `parity/verdict-causes: the activity row carries the verdict's causes, each with its what, subject, reasons, step, why, what stays and what to do — got ${canon(row.causes)}`);
  ok(canon({ headline: row.headline, lines: row.lines, publish: row.publish }) === canon({ headline: WANT.headline, lines: WANT.lines, publish: WANT.publish }),
    `parity/verdict-lines: the activity row carries the verdict's headline, lines and publish description — got ${canon({ headline: row.headline, lines: row.lines, publish: row.publish })}`);
  // A verdict with none: empty, never absent, so an agent reads one shape.
  const l2 = log();
  l2.post({ type: 'apply-result', ok: true, headline: '✓ 12 roles written', summary: '12 roles written' }, 'agent', 'apply-theme');
  const r2 = l2.list().runs[0];
  ok(canon({ causes: r2.causes, publish: r2.publish, steps: r2.steps }) === canon({ causes: [], publish: null, steps: [] }),
    `parity/verdict-empty: a clean verdict's row reads no causes, no publish description and no steps — got ${canon({ causes: r2.causes, publish: r2.publish, steps: r2.steps })}`);
  // A malformed cause from the panel is dropped, never passed on half-read.
  const l3 = log();
  l3.post({ type: 'component-result', ok: false, headline: '✗ failed', summary: 's', causes: [{ kind: 'loud', subject: 'tag', what: 'x', reasons: [] }, 7, CAUSE] }, 'panel', null);
  ok(canon(l3.list().runs[0].causes) === canon(WANT.causes), `parity/verdict-guard: a cause of no known kind, and a non-object, are dropped — got ${canon(l3.list().runs[0].causes)}`);
}

// ── #4893: Draw specs' verdict, the panel's and an agent's ───────────────────────────────────────────────
// Draw specs posts a `component-update-result`, the components operation's kind, but the drawer files it under Specs
// (#2830 Q713 A). Each side is given the one message: the drawer's host session while a Draw specs is out (the panel's
// `specsState: 'pending'`, or an agent's `draw-specs` started), the log through `asSpecs`, as `drawSpecs` posts it.
{
  const msg = { type: 'component-update-result' as const, ok: true, headline: '✓ drew 2 spec panels', summary: 'Drew 2 of 2.', lines: ['Drew 2 of 2.'], causes: [] };
  const hm = toHostMessage({ pluginMessage: msg })!;
  // The panel's own run: its Draw specs is pending when the verdict lands.
  const panel = reduce({ ...initialHostSession(), specsState: 'pending' }, hm);
  const lp = log();
  lp.asSpecs(() => lp.post(msg, 'panel', null));
  const rp = lp.list().runs[0];
  // Typed here: the drawer's Specs row holds the verdict and its Components row does not; the activity row is Specs'.
  ok(canon({ specs: (panel.specsState as { headline?: string } | null)?.headline ?? null, components: panel.componentUpdate }) === canon({ specs: '✓ drew 2 spec panels', components: null }),
    `parity/specs-drawer: the drawer files a Draw specs verdict under Specs, never Components — got ${canon({ specs: panel.specsState, components: panel.componentUpdate })}`);
  ok(canon({ op: rp.op, by: rp.by, cmd: rp.cmd, headline: rp.headline }) === canon({ op: 'specs', by: 'panel', cmd: null, headline: '✓ drew 2 spec panels' }),
    `parity/specs-panel: the panel's Draw specs is logged as a Specs run, as the drawer shows it — got ${canon({ op: rp.op, by: rp.by, cmd: rp.cmd })}`);
  // An agent's `draw-specs`: started, then its verdict.
  const started = toHostMessage({ pluginMessage: { type: 'agent-started', id: 'a1', cmd: 'draw-specs' } })!;
  const agent = reduce(reduce(initialHostSession(), started), hm);
  const la = log();
  la.asSpecs(() => la.post(msg, 'agent', 'draw-specs'));
  const ra = la.list().runs[0];
  ok(canon({ specs: (agent.specsState as { headline?: string } | null)?.headline ?? null, components: agent.componentUpdate }) === canon({ specs: '✓ drew 2 spec panels', components: null }),
    `parity/specs-drawer-agent: the drawer files an agent's draw-specs verdict under Specs, never Components — got ${canon({ specs: agent.specsState, components: agent.componentUpdate })}`);
  ok(canon({ op: ra.op, by: ra.by, cmd: ra.cmd }) === canon({ op: 'specs', by: 'agent', cmd: 'draw-specs' }),
    `parity/specs-agent: an agent's draw-specs is logged as a Specs run, as the drawer shows it — got ${canon({ op: ra.op, by: ra.by, cmd: ra.cmd })}`);
  // A component update, outside Draw specs, stays the components row's, on both sides.
  const upd = { type: 'component-update-result' as const, ok: true, headline: '✓ Updated 1 set', summary: 'tag: 3 updated.', lines: ['tag: 3 updated.'] };
  const drawerU = reduce(initialHostSession(), toHostMessage({ pluginMessage: upd })!);
  const lu = log();
  lu.asSpecs(() => undefined);
  lu.post(upd, 'agent', 'update-components');
  const ru = lu.list().runs[0];
  ok(canon({ specs: drawerU.specsState, components: (drawerU.componentUpdate as { headline?: string } | null)?.headline ?? null }) === canon({ specs: null, components: '✓ Updated 1 set' }),
    `parity/update-drawer: the drawer files a component update under Components — got ${canon({ specs: drawerU.specsState, components: drawerU.componentUpdate })}`);
  ok(canon({ op: ru.op, cmd: ru.cmd }) === canon({ op: 'components', cmd: 'update-components' }),
    `parity/update-components: a component update, posted after a Draw specs has ended, is logged as a Components run — got ${canon({ op: ru.op, cmd: ru.cmd })}`);
  // Only Draw specs' own kind is re-filed: another verdict posted inside `asSpecs` keeps its operation.
  const ls = log();
  ls.asSpecs(() => ls.post({ type: 'component-result', ok: true, headline: '✓ built', summary: 'Built tag.' }, 'panel', null));
  ok(ls.list().runs[0].op === 'components', `parity/specs-scope: only a component-update-result is re-filed as Specs' — got ${ls.list().runs[0].op}`);
}

// ── Update file's run ────────────────────────────────────────────────────────────────────────────────
{
  const BAD = { kind: 'bad' as const, subject: 'badge', what: 'Not built', reasons: ['The host refused it.'], step: 'To add' };
  // The drawer's own reading of an ended run, as `runReading` lends it: a theme step clean, an update step with its
  // publish description, a To add step that failed with a cause, and a guides step never reached.
  const reading = {
    n: 1, done: true, kind: 'bad' as const, verdict: 'Stopped at To add',
    steps: [
      { title: 'Theme', op: 'apply' as const, state: 'ok' as const, words: '✓ 12 roles written', lines: ['12 roles written'], causes: [], publish: null, ref: {} },
      { title: 'Update', op: 'components' as const, state: 'ok' as const, words: '✓ Updated 1 set', lines: ['tag: 3 updated.'], causes: [], publish: 'Tag: 3 members updated.', ref: {} },
      { title: 'To add', op: 'components' as const, state: 'bad' as const, words: '✗ Badge failed', lines: ['Badge: refused'], causes: [BAD], publish: null, ref: null },
      { title: 'Style guides', op: 'styleguide' as const, state: 'skip' as const, words: '', lines: [], causes: [], publish: null, ref: null },
    ],
  };
  const l = log();
  // What the panel posts as the run's `activity-note`, and the main thread records.
  l.note({ op: 'update', ok: false, headline: 'Stopped at To add', lines: ['0:42'], steps: activitySteps(reading) });
  const row = l.list().runs[0];
  // Typed here: each step as the drawer draws it — its name, its mark (state), its words, its lines, its causes and its
  // publish description.
  const WANT = [
    { title: 'Theme', op: 'apply', state: 'ok', words: '✓ 12 roles written', lines: ['12 roles written'], causes: [], publish: null },
    { title: 'Update', op: 'components', state: 'ok', words: '✓ Updated 1 set', lines: ['tag: 3 updated.'], causes: [], publish: 'Tag: 3 members updated.' },
    { title: 'To add', op: 'components', state: 'bad', words: '✗ Badge failed', lines: ['Badge: refused'], causes: [{ kind: 'bad', subject: 'badge', what: 'Not built', reasons: ['The host refused it.'], step: 'To add' }], publish: null },
    { title: 'Style guides', op: 'styleguide', state: 'skip', words: '', lines: [], causes: [], publish: null },
  ];
  ok(canon(row.steps) === canon(WANT), `parity/update-steps: Update file's row carries each step the drawer draws, in run order, with its state, words, lines, causes and publish description — got ${canon(row.steps)}`);
  ok(row.headline === 'Stopped at To add' && row.op === 'update' && row.by === 'panel', `parity/update-run: the run's row is the panel's Update file run, headlined as the drawer's — got ${canon({ op: row.op, by: row.by, headline: row.headline })}`);
  // A multi-set build's note carries the run's causes.
  const l2 = log();
  l2.note({ op: 'components', ok: false, headline: 'Built 2 sets · 1 with problems', lines: ['Link: built with problems.'], causes: [{ kind: 'warn', subject: 'link', what: 'Built with problems', reasons: ['r'] }] });
  ok(canon(l2.list().runs[0].causes) === canon([{ kind: 'warn', subject: 'link', what: 'Built with problems', reasons: ['r'] }]),
    `parity/build-causes: a build of several sets carries the run's causes — got ${canon(l2.list().runs[0].causes)}`);
}

// ── a run in progress ────────────────────────────────────────────────────────────────────────────────
{
  const idle: OpReading = { state: 'idle', ref: null, verdict: null, summary: null, phase: null, progress: null, agent: false };
  const ops = { apply: idle, components: idle, filesetup: idle, styleguide: idle, prune: idle, readback: idle, specs: idle, override: idle };
  // An agent's style guide drawing table 3 of 9, and the panel's Update file run on its To add step, whose build is out.
  const reading: ActivityReading = {
    ops: { ...ops,
      styleguide: { ...idle, state: 'running', phase: 'Drawing table 3 of 9…', agent: true },
      components: { ...idle, state: 'running', phase: 'Building variants…', progress: { done: 24, total: 648 } } },
    detail: null, refused: null,
    update: { n: 1, done: false, kind: null, verdict: null, steps: [
      { title: 'Theme', op: 'apply', state: 'ok', words: '✓ 12 roles written', lines: [], causes: [], publish: null, ref: {} },
      { title: 'To add', op: 'components', state: 'running', words: '', lines: [], causes: [], publish: null, ref: null },
    ] },
  };
  const l = log();
  l.setRunning(runningRows(reading));
  // Typed here: what the drawer shows running. The build is the run's step, so it is the run's row, never its own.
  const WANT = [
    { op: 'styleguide', by: 'agent', phase: 'Drawing table 3 of 9…', progress: null },
    { op: 'update', by: 'panel', phase: 'Building variants…', progress: { done: 24, total: 648 } },
  ];
  ok(canon(l.list().running) === canon(WANT), `parity/running: \`activity\` lists each run the drawer shows running, with its phase, progress and who started it — got ${canon(l.list().running)}`);
  // The step is out but its operation is not (the step checks first): the run reads the step's name.
  const checking: ActivityReading = { ...reading, ops: { ...ops }, update: { ...reading.update!, steps: [reading.update!.steps[1]] } };
  l.setRunning(runningRows(checking));
  ok(canon(l.list().running) === canon([{ op: 'update', by: 'panel', phase: 'To add', progress: null }]),
    `parity/running-step: Update file's run, its step out before its operation starts, reads the step's name — got ${canon(l.list().running)}`);
  l.setRunning(runningRows({ ...reading, ops, update: null }));
  ok(canon(l.list().running) === '[]', `parity/running-idle: nothing running lists nothing — got ${canon(l.list().running)}`);
  l.setRunning([{ op: 'nope', by: 'panel', phase: null, progress: null }, { op: 'apply', by: 'someone', phase: null, progress: null }, 'x']);
  ok(canon(l.list().running) === '[]', `parity/running-guard: a row of no known operation, or no known starter, is dropped — got ${canon(l.list().running)}`);
}

console.log(`\n${failed === 0 ? '✅' : '❌'} ${passed} of ${passed + failed} activity-parity checks pass`);
if (failed) process.exit(1);
