/**
 * THE STATUS STRIP'S RULES (#3170 part 2, the owner's Q3170.1–5 A; #4859 option C, which replaced Q3170.6 A), in Node: `state/status-strip.ts`.
 *
 *   npx tsx apps/studio/test-status-strip.ts
 *
 * What the strip may say, from the readings the host posts and the panel's own clock. The drawn strip is held in
 * `test:chrome` (section 3170); here are its words and its rules, each a literal typed from the owner's decisions and the
 * wireframe (docs/34: the expected strings are not read from `STRIP_COPY`).
 *   read/…     the read after open: "Reading this file…", indeterminate until the first page, then "page n of N" (Q3170.1 A).
 *   run/…      the update: checking (no count, no fill, #3177), then "Updating <set>", n of N, a bar by sets done and the
 *              elapsed time; Apply Theme by its seven stages; the build queue by its sets (Q3170.2 A).
 *   still/…    "Still working on <set>" after 3 s with no reading, and not before (Q3170.5 A).
 *   stop/…     "Stop after <set>", and "Stopping after <set>…" once asked (Q3170.4 A).
 *   rows/…     a due row reads Updating while its set is written, Updated once passed, nothing before (Q3170.2 A).
 *   verdict/…  the run's result as `stripVerdict` words it: done with its time, stopped after a set with what it kept,
 *              stopped at a set with its cause. Since #4859 Activity's bar row and the run's row draw it, not the strip.
 *   order/…    a run wins over the read after open.
 *   agent/…    #3189: an agent's Capture baseline or Adopt, in its Activity words: indeterminate while it reads the file,
 *              then n of N defs and a bar by defs done; no Stop, no clock. A panel run wins over it; it wins over the read.
 * #3189 mutations, each failing by name: the agent's reading dropped from `stripView` → `agent/check`, `agent/work`;
 * its fill counted from the def reached (`done + 1`) → `agent/work`; the read after open winning over it → `order/agent`;
 * `agentHeard` not clearing on `agent-finished` (#3210 review, M-C) → `agent/cleared`.
 *
 * #4476 mutations, each failing by name: `still` ignoring `throttled` → `still/throttled`; `withThrottleNote` adding the
 * note whatever it is told → `note/line`.
 *
 * Mutations, each failing by name: the silence test dropped (`still` always null) → `still/after 3 s`; the fill counted
 * from the set being written (`done + 1`) → `run/fill`; the check given a count → `run/check`; `rowState` reading every
 * seen set Updated → `rows/updating`; `stripVerdict` reading a stop the person asked for as a failure → `verdict/stopped`.
 */
import { agentHeard, coverHeard, elapsed, heard, readHeard, rowState, startStripRun, stepEnded, stripVerdict, stripView, withReading, withThrottleNote, type StripRun } from './src/state/status-strip';
import { failedOf, record, runVerdict, startRun, stopRun } from './src/state/build-queue';
import { endsRun, looseIn, notesAfter } from './src/state/update-file';
import { startUpdate, stepDone } from './src/state/update-file';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = JSON.stringify;
/** A verdict without what #5866 added for the toast, which `verdict/toast` holds. */
const drawn = ({ say: _say, stopped: _stopped, ...v }: ReturnType<typeof stripVerdict>) => v;
const NAMES: Record<string, string> = { button: 'Button', checkbox: 'Checkbox', tag: 'Tag' };
const nameOf = (id: string): string => NAMES[id] ?? id;
const T0 = 1_000_000;

console.log('The status strip (#3170 part 2)');

// ── the read after open ──
{
  const v0 = stripView({ read: { done: 0, total: 60 }, run: null, step: null, now: T0, nameOf });
  ok(v0.kind === 'reading' && v0.what === 'Reading this file…' && v0.n === null && v0.fill === null, `read/start: "Reading this file…", indeterminate, no count (${J(v0)})`);
  const v = stripView({ read: { done: 24, total: 60 }, run: null, step: null, now: T0, nameOf });
  ok(v.kind === 'reading' && v.n === 'page 24 of 60' && v.fill === 0.4 && v.sub === 'The panel works meanwhile. Counts may still change.', `read/pages: "page 24 of 60", filled 0.4 (${J(v)})`);
  ok(stripView({ read: null, run: null, step: null, now: T0, nameOf }).kind === 'idle', 'read/idle: no read and no run, the strip is hidden');
}

// ── the update ──
const step = { step: 'update' as const, stopping: false, queue: null };
let r: StripRun = startStripRun(T0);
r = withReading(r, { run: 'update', phase: 'check', item: null, done: 0, total: 12 }, T0 + 500);
{
  const v = stripView({ read: null, run: r, step, now: T0 + 1000, nameOf });
  ok(v.kind === 'running' && v.what === 'Checking 12 sets before writing' && v.n === '0:01' && v.fill === null && v.stop.label === 'Stop after the check',
    `run/check: before the first write, the check with no count and no fill (#3177) (${J(v)})`);
}
r = withReading(r, { run: 'update', phase: 'work', item: 'button', done: 0, total: 12 }, T0 + 2000);
r = withReading(r, { run: 'update', phase: 'work', item: 'checkbox', done: 4, total: 12 }, T0 + 41_000);
{
  const v = stripView({ read: null, run: r, step, now: T0 + 41_500, nameOf });
  ok(v.kind === 'running' && v.what === 'Updating Checkbox' && v.n === '5 of 12 · 0:41', `run/set: "Updating Checkbox", "5 of 12 · 0:41" (${J(v)})`);
  ok(v.kind === 'running' && Math.abs((v.fill ?? -1) - 4 / 12) < 1e-9, `run/fill: the bar by sets done, 4 of 12 (${v.kind === 'running' ? v.fill : null})`);
  ok(v.kind === 'running' && v.stop.label === 'Stop after Checkbox' && !v.stop.disabled, `stop/label: "Stop after Checkbox" (${v.kind === 'running' ? J(v.stop) : ''})`);
  ok(v.kind === 'running' && v.still === null, 'still/not yet: heard from 0.5 s ago, no "Still working"');
  const late = stripView({ read: null, run: r, step, now: T0 + 44_000, nameOf });
  ok(late.kind === 'running' && late.still === 'Still working on Checkbox', `still/after 3 s: "Still working on Checkbox" (${late.kind === 'running' ? late.still : null})`);
  const early = stripView({ read: null, run: r, step, now: T0 + 43_999, nameOf });
  ok(early.kind === 'running' && early.still === null, 'still/after 3 s: not at 2.999 s');
  const back = stripView({ read: null, run: heard(r, T0 + 44_000), step, now: T0 + 44_500, nameOf });
  ok(back.kind === 'running' && back.still === null, 'still/heard: a message from the run clears it');
  // #5621: from a minute on, how long ago it last moved, after the words above. Typed here. (mutations: the minute not
  // waited for → `moved/not yet`; whole hours dropped → `moved/hours`; the throttled line left alone → `moved/throttled`)
  const at = (ms: number, run = r): string | null => { const v = stripView({ read: null, run, step, now: T0 + 41_000 + ms, nameOf }); return v.kind === 'running' ? v.still : null; };
  ok(at(59_999) === 'Still working on Checkbox', `#5621 moved/not yet: not before a minute (${at(59_999)})`);
  ok(at(60_000) === 'Still working on Checkbox · Last moved 1 min ago' && at(17 * 60_000 + 59_000) === 'Still working on Checkbox · Last moved 17 min ago', `#5621 moved/minutes: then in whole minutes (${at(60_000)})`);
  ok(at(300 * 60_000) === 'Still working on Checkbox · Last moved 5 hr ago' && at(125 * 60_000) === 'Still working on Checkbox · Last moved 2 hr 5 min ago', `#5621 moved/hours: and hours, as for a screen locked overnight (${at(300 * 60_000)} | ${at(125 * 60_000)})`);
  ok(at(120_000, heard(r, T0 + 41_000, true)) === 'Figma slows plugins while its window is hidden — keep it visible to finish sooner. Last moved 2 min ago', `#5621 moved/throttled: after the hidden window's note too (${at(120_000, heard(r, T0 + 41_000, true))})`);
  // #4476: a run the host reads as throttled says so in place of "Still working on…", at once and to the run's end; a
  // reading without the flag does not take it back. Mutation: `still` ignoring `throttled` → `still/throttled` fails.
  const NOTE = 'Figma slows plugins while its window is hidden — keep it visible to finish sooner.';
  const slow = withReading(r, { run: 'update', phase: 'work', item: 'checkbox', done: 4, total: 12, throttled: true }, T0 + 41_000);
  const t1 = stripView({ read: null, run: slow, step, now: T0 + 41_100, nameOf });
  const t2 = stripView({ read: null, run: withReading(slow, { run: 'update', phase: 'work', item: 'tag', done: 5, total: 12 }, T0 + 42_000), step, now: T0 + 42_100, nameOf });
  const t3 = stripView({ read: null, run: heard(r, T0 + 41_000, true), step, now: T0 + 41_100, nameOf });
  ok(t1.kind === 'running' && t1.still === NOTE && t2.kind === 'running' && t2.still === NOTE && t3.kind === 'running' && t3.still === NOTE,
    `still/throttled: the note at once, kept by a later reading, and from a build's or style guide's reading (${J([t1, t2, t3].map((v) => (v.kind === 'running' ? v.still : null)))})`);
  ok(withThrottleNote('Drawing table 29 of 45…', true) === `Drawing table 29 of 45… · ${NOTE}` && withThrottleNote('Building variants…', false) === 'Building variants…' && withThrottleNote('Building variants…', undefined) === 'Building variants…',
    `note/line: the Build set and Style guides line carries the note only when throttled (${J([withThrottleNote('Drawing table 29 of 45…', true), withThrottleNote('Building variants…', false)])})`);
  const stopping = stripView({ read: null, run: r, step: { ...step, stopping: true }, now: T0 + 41_500, nameOf });
  ok(stopping.kind === 'running' && stopping.stop.label === 'Stopping after Checkbox…' && stopping.stop.disabled, `stop/asked: "Stopping after Checkbox…", off (${stopping.kind === 'running' ? J(stopping.stop) : ''})`);
  ok(rowState(r, 'button') === 'updated' && rowState(r, 'checkbox') === 'updating' && rowState(r, 'tag') === null,
    `rows/updating: Button Updated, Checkbox Updating, Tag not reached (${J([rowState(r, 'button'), rowState(r, 'checkbox'), rowState(r, 'tag')])})`);
  ok(stripView({ read: { done: 3, total: 60 }, run: r, step, now: T0, nameOf }).kind === 'running', 'order/run: a run wins over the read after open');
  ok(stripView({ read: { done: 3, total: 60 }, run: null, step: null, now: T0, nameOf }).kind === 'reading', 'order/read: the read after open shows with no run');
}
{
  const fin = withReading(r, { run: 'update', phase: 'finish', item: null, done: 12, total: 12 }, T0 + 100_000);
  const v = stripView({ read: null, run: fin, step, now: T0 + 100_000, nameOf });
  ok(v.kind === 'running' && v.what === 'Finishing the update' && v.n === '12 of 12 · 1:40' && v.fill === 1, `run/finish: "Finishing the update", "12 of 12" (${J(v)})`);
  ok(rowState(fin, 'checkbox') === 'updated', 'rows/updated: every set the update reached reads Updated once it finishes');
  const ended = stepEnded(fin, T0 + 112_000);
  const line = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓ updated 300 in place' }], steps: ['update'], stopped: false, run: ended, now: T0 + 112_000, nameOf });
  ok(J(drawn(line)) === J({ tone: 'ok', what: '12 sets updated', n: '1:52', sub: 'Details in History.' }), `verdict/done: "12 sets updated · 1:52" (${J(line)})`);
  // #6823: what the update changed outside its set is said with the result. Mutations: `loose` not read by `stripVerdict` →
  // `verdict/moved out`; `looseIn` answering [] → `verdict/moved out: each once`.
  const moved = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓', sets: 5 }], steps: ['update'], stopped: false, run: ended, now: T0 + 112_000, nameOf, loose: ['my nav item'] });
  ok(moved.tone === 'ok' && moved.what === '5 sets updated' && 'sub' in moved && moved.sub === '1 component moved out of a set also changed: “my nav item”. Details in History.', `#6823 verdict/moved out: named under the result (${J(moved)})`);
  ok(J(looseIn([{ def: 'link', did: 'updated', loose: ['a', 'b'] }, { def: 'nav-item', did: 'updated', loose: ['a'] }, { def: 'tag', did: 'current' }])) === J(['a', 'b']), '#6823 verdict/moved out: each once');
  const waits = { rebuilds: 'Layer rebuilt. This set won\'t update as it is. X. Its update changes 1 component.', overwriteEnds: { line: 'This set won\'t update as it is. X.', needs: ['nav-item'] } } as unknown as Parameters<typeof notesAfter>[0];
  ok(notesAfter(waits, () => false) === waits.rebuilds && notesAfter(waits, (d) => d === 'nav-item') === 'Layer rebuilt. Its update changes 1 component.',
    `#6823 row/overwrite: the wait goes once Overwrite is chosen, and the other notes stay (${notesAfter(waits, () => true)})`);
  // #6419: a run that kept a person's edits says the file was updated, and its toast how many it kept; one that wrote no set
  // for them says so in its own headline, never "0 sets updated". Mutation: `edits` not read → both, by name.
  const kept = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓ updated 300 in place', sets: 12 }], steps: ['update'], stopped: false, run: ended, now: T0 + 112_000, nameOf, edits: 2 });
  ok(kept.tone === 'ok' && kept.what === 'File updated' && kept.say === 'File updated · 12 sets · 2 edits kept · 1:52', `#6419 verdict/edits kept: "File updated", and the toast counts them (${J(kept)})`);
  const whole = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓ 1 set left as it is, edits kept', sets: 0 }], steps: ['update'], stopped: false, run: ended, now: T0 + 112_000, nameOf, edits: 1 });
  ok(whole.tone === 'ok' && whole.what === '1 set left as it is, edits kept', `#6419 verdict/nothing written: a run whose only set was left says so (${J(whole)})`);
}

// ── the stop the person asked for, and a failure ──
{
  let s: StripRun = startStripRun(T0);
  for (const [i, id] of ['button', 'checkbox', 'tag'].entries()) s = withReading(s, { run: 'update', phase: 'work', item: id, done: i, total: 12 }, T0 + i);
  const halted = stepEnded(withReading(s, { run: 'update', phase: 'finish', item: null, done: 3, total: 12 }, T0 + 5), T0 + 6);
  const v = stripVerdict({ results: [{ step: 'update', ok: false, headline: '⚠ stopped after tag: 3 of 12 sets updated' }], steps: ['update', 'guides'], stopped: true, run: halted, now: T0 + 60_000, nameOf });
  ok(J(drawn(v)) === J({ tone: 'warn', what: 'Stopped after Tag', n: '3 of 12 updated', sub: 'The 3 sets updated keep their changes; the other 9 are unchanged. Details in History.' }),
    `verdict/stopped: "Stopped after Tag · 3 of 12 updated", what it kept (${J(v)})`);
  const failedRun = stepEnded(s, T0 + 6);
  const f = stripVerdict({ results: [{ step: 'update', ok: false, headline: '✗ update stopped at tag' }], steps: ['update'], stopped: false, run: failedRun, now: T0 + 60_000, nameOf });
  ok(J(drawn(f)) === J({ tone: 'bad', what: 'Stopped at Tag', n: '2 of 12 updated', sub: 'update stopped at tag. The 2 sets updated keep their changes; the other 10 are unchanged. Details in History.' }),
    `verdict/failed: "Stopped at Tag · 2 of 12 updated", with the host's cause (${J(f)})`);
  const theme = stripVerdict({ results: [{ step: 'theme', ok: true, headline: '✓ applied' }], steps: ['theme', 'update'], stopped: true, run: stepEnded(startStripRun(T0), T0), now: T0 + 14_000, nameOf });
  ok(J(drawn(theme)) === J({ tone: 'warn', what: 'Stopped after Theme', n: '0:14', sub: 'Details in History.' }), `verdict/stopped step: "Stopped after Theme" (${J(theme)})`);
  const two = stripVerdict({ results: [{ step: 'theme', ok: true, headline: '✓' }, { step: 'guides', ok: true, headline: '✓' }], steps: ['theme', 'guides'], stopped: false, run: startStripRun(T0), now: T0 + 75_000, nameOf });
  const late = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓' }], steps: ['update'], stopped: true, run: stepEnded(withReading(s, { run: 'update', phase: 'finish', item: null, done: 12, total: 12 }, T0), T0), now: T0 + 1000, nameOf });
  ok(late.tone === 'ok' && late.what === '12 sets updated', `verdict/stop too late: a Stop that came after the last set reads as the run done (${J(late)})`);
  ok(J(drawn(two)) === J({ tone: 'ok', what: 'File updated', n: '1:15', sub: 'Theme applied, Style guides drawn. Details in History.' }), `verdict/steps: "File updated", each step said (${J(two)})`);
  // #5866 (Q5866.10 A): what a toast says, typed here. A stop is known as a stop, whatever its tone.
  // (mutation: `stopped: true` → `false` in the stop's verdict → this arm; the count dropped from `run-finished` → this arm)
  ok(J([late, two, v, theme, f].map((x) => [x.say, x.stopped])) === J([['File updated · 12 sets · 0:01', false], ['File updated · 1:15', false],
    ['Stopped after Tag, as you asked · 3 of 12 updated', true], ['Stopped after Theme, as you asked · 0:14', true], ['', false]]), `verdict/toast: the toast's words, and a stop told from the rest (${J([late, two, v, theme, f].map((x) => [x.say, x.stopped]))})`);
  // #6758: a Stop pressed during the check before the first write ends as every other stop does, a warning named by what it came
  // after. One that failed with no Stop pressed is still a failure. Literal. (mutation: the `stopped before` return dropped → this arm)
  {
    const at = (headline: string, stopped: boolean): unknown => { const x = stripVerdict({ results: [{ step: 'update', ok: false, headline }], steps: ['update', 'guides'], stopped, run: startStripRun(T0), now: T0 + 14_000, nameOf }); return [x.tone, x.what, x.n, x.sub, x.say, x.stopped]; };
    const got = [at('⚠ stopped before writing: nothing updated', true), at('⚠ stopped before the first set: no sets updated', true), at('✗ update failed', true), at('⚠ stopped before writing: nothing updated', false)];
    ok(J(got) === J([['warn', 'Stopped after the check', '0:14', 'Stopped before writing: nothing updated. Details in History.', 'Stopped after the check, as you asked · 0:14', true],
      ['warn', 'Stopped after the check', '0:14', 'Stopped before the first set: no sets updated. Details in History.', 'Stopped after the check, as you asked · 0:14', true],
      ['bad', 'Stopped at the update', '0:14', 'update failed. Details in History.', '', false], ['bad', 'Stopped at the update', '0:14', 'stopped before writing: nothing updated. Details in History.', '', false]]),
      `verdict/stopped in the check: "Stopped after the check", a warning, and only where Stop was pressed (${J(got)})`);
  }
  // #3308: the owner's first run, once the sets step's problems no longer stop it: every step ran, and the line is a
  // warning that names the sets step's own words. Literal. (mutation: `failed` counting a `warn` step → `verdict/warn`)
  // #6801 (review of #6816): a set that only got its usage sheet is not counted as updated, in the line or the toast.
  // Mutation: the sheet-only sets counted as written → `#6801 strip`.
  const sheets = stripVerdict({ results: [{ step: 'update', ok: true, headline: '✓ usage drawn for 2 components', sets: 2, usage: 2 }, { step: 'guides', ok: true, headline: '✓' }], steps: ['update', 'guides'], stopped: false, run: startStripRun(T0), now: T0 + 14_000, nameOf, docs: true });
  ok(JSON.stringify([sheets.what, sheets.say]) === JSON.stringify(['Docs drawn', 'Docs drawn · 0:14']), `#6801 strip: sheets alone are not sets updated (${JSON.stringify([sheets.what, sheets.say])})`);
  const short = stripVerdict({ results: [{ step: 'update', ok: false, warn: true, headline: '⚠ 1 to draw', sets: 2, usage: 1, missed: ['usage'] }, { step: 'guides', ok: true, headline: '✓' }], steps: ['update', 'guides'], stopped: false, run: startStripRun(T0), now: T0 + 14_000, nameOf, docs: true });
  ok(JSON.stringify([short.tone, short.what, short.n, short.say]) === JSON.stringify(['warn', 'Some docs weren’t drawn', '1 drawn, 1 failed, 0 not run', 'Some docs weren’t drawn · 0:14']), `#6801 strip missed: a sheet not drawn is never said as drawn (${JSON.stringify([short.tone, short.what, short.n, short.say])})`);
  const warned = stripVerdict({ results: [{ step: 'setup', ok: true, headline: '✓ file set up' }, { step: 'theme', ok: true, headline: '✓ applied' },
    { step: 'sets', ok: false, headline: '⚠ Built 9 sets · 5 with problems', warn: true }, { step: 'guides', ok: true, headline: '✓ drawn' }],
  steps: ['setup', 'theme', 'sets', 'guides'], stopped: false, run: startStripRun(T0), now: T0 + 95_000, nameOf });
  ok(J(drawn(warned)) === J({ tone: 'warn', what: 'File updated', n: '1:35', sub: 'File set up, Theme applied, Components added, Style guides drawn. Built 9 sets · 5 with problems. Details in History.' }),
    `verdict/warn: a run whose sets step had problems ends "File updated" as a warning, naming them (${J(warned)})`);
  // #3711 (Q-UF3 A): the owner's run of 2026-11-12, once sets to check no longer stop it: the update wrote all 47 sets, 2
  // left to check, then the style guides ran. A warning, not "Stopped at the update". Literal.
  {
    let u: StripRun = startStripRun(T0);
    u = stepEnded(withReading(u, { run: 'update', phase: 'finish', item: null, done: 47, total: 47 }, T0 + 1), T0 + 2);
    const v = stripVerdict({ results: [{ step: 'update', ok: false, headline: '⚠ Updated 47 sets · 2 to check', warn: true }, { step: 'guides', ok: true, headline: '✓ drawn' }],
      steps: ['update', 'guides'], stopped: false, run: u, now: T0 + 95_000, nameOf });
    ok(J(drawn(v)) === J({ tone: 'warn', what: 'File updated', n: '1:35', sub: '47 sets updated, Style guides drawn. Updated 47 sets · 2 to check. Details in History.' }),
      `verdict/update warn: a run whose update left sets to check ends "File updated" as a warning (${J(v)})`);
  }
  // #4067: the owner's run of 2026-11-18. The in-place pass wrote the members of 6 sets (its progress, 6 of 6), and the
  // run wrote to 37 sets in all, the rest only their usage panels; the line said "6 sets updated" beside the verdict's
  // count. It now reads the verdict's own count, carried by the step (`stepDone`'s `sets`). Literal. Mutation: the line
  // reading the progress again → `verdict/update count`.
  {
    let u: StripRun = startStripRun(T0);
    u = stepEnded(withReading(u, { run: 'update', phase: 'finish', item: null, done: 6, total: 6 }, T0 + 1), T0 + 2);
    const run = stepDone(startUpdate(['update'], []), false, '⚠ Updated 37 sets · 1 to check', true, 37);
    ok(run.results[0]?.sets === 37, `verdict/update sets: the step keeps the verdict's count (${J(run.results[0])})`);
    const v = stripVerdict({ results: run.results, steps: ['update'], stopped: false, run: u, now: T0 + 95_000, nameOf });
    ok(J(drawn(v)) === J({ tone: 'warn', what: '37 sets updated', n: '1:35', sub: 'Updated 37 sets · 1 to check. Details in History.' }),
      `verdict/update count: the line gives the verdict's 37, never the pass's 6 (${J(v)})`);
  }
  // #3308 Q3308.4, the owner's copy decision (2026-11-02): the cover step's verdict reads "Cover page drawn", true with
  // Documentation's cover off too, when the step draws About this library alone.
  const first = stripVerdict({ results: [{ step: 'setup', ok: true, headline: '✓' }, { step: 'theme', ok: true, headline: '✓' }, { step: 'cover', ok: true, headline: '✓' }], steps: ['setup', 'theme', 'cover'], stopped: false, run: startStripRun(T0), now: T0 + 75_000, nameOf });
  ok(J(drawn(first)) === J({ tone: 'ok', what: 'File updated', n: '1:15', sub: 'File set up, Theme applied, Cover page drawn. Details in History.' }), `verdict/cover: a first run's last step reads "Cover page drawn" (${J(first)})`);
}

// ── #7242: a Stop that lands after a set is announced ──
{
  let s: StripRun = startStripRun(T0);
  for (const [i, id] of ['button', 'checkbox', 'tag'].entries()) s = withReading(s, { run: 'update', phase: 'work', item: id, done: i, total: 12 }, T0 + i);
  const left = withReading(s, { run: 'update', phase: 'finish', item: null, done: 2, total: 12 }, T0 + 5);
  ok(rowState(left, 'tag') === null && rowState(left, 'checkbox') === 'updated', `#7242 announced then left: the set reads as not reached, the one before as updated (${J([rowState(left, 'checkbox'), rowState(left, 'tag')])})`);
  const wrote = withReading(s, { run: 'update', phase: 'finish', item: null, done: 3, total: 12 }, T0 + 5);
  ok(rowState(wrote, 'tag') === 'updated', `#7242 written then stopped: the last set announced reads updated (${rowState(wrote, 'tag')})`);
}

// ── Apply Theme and the build queue ──
{
  const a = withReading(startStripRun(T0), { run: 'apply-theme', phase: 'work', item: 'color', done: 1, total: 7 }, T0);
  const v = stripView({ read: null, run: a, step: { step: 'theme', stopping: false, queue: null }, now: T0 + 12_000, nameOf });
  ok(v.kind === 'running' && v.what === 'Writing color variables' && v.n === '2 of 7 · 0:12' && Math.abs((v.fill ?? 0) - 1 / 7) < 1e-9 && v.stop.label === 'Stop after Theme',
    `run/theme: "Writing color variables", "2 of 7", by stages done (${J(v)})`);
  const late = stripView({ read: null, run: a, step: { step: 'theme', stopping: false, queue: null }, now: T0 + 3_000, nameOf });
  ok(late.kind === 'running' && late.still === 'Still working on color variables', `still/theme: "Still working on color variables" (${late.kind === 'running' ? late.still : null})`);
  const q = stripView({ read: null, run: startStripRun(T0), step: { step: 'sets', stopping: false, queue: { id: 'tag', at: 3, of: 7 } }, now: T0, nameOf });
  ok(q.kind === 'running' && q.what === 'Adding Tag' && q.n === '3 of 7 · 0:00' && q.stop.label === 'Stop after Tag', `run/sets: "Adding Tag", "3 of 7" (${J(q)})`);
  ok(elapsed(3_723_000) === '62:03' && elapsed(-5) === '0:00', 'elapsed: m:ss, never negative');
}

// ── an agent's Capture baseline and Adopt (#3189) ──
{
  const at = (agent: Parameters<typeof stripView>[0]['agent'], read: { done: number; total: number } | null = null) => stripView({ read, agent, run: null, step: null, now: T0, nameOf });
  const c = at({ run: 'capture', phase: 'check', done: 0, total: 60 });
  ok(J(c) === J({ kind: 'reading', what: 'Saving what was built…', n: null, fill: null, sub: 'An agent runs this. Details in History.' }),
    `agent/check: while it reads the file, its Activity words, no count, indeterminate (${J(c)})`);
  const w = at({ run: 'adopt', phase: 'work', done: 15, total: 60 });
  ok(J(w) === J({ kind: 'reading', what: 'Updating variants…', n: '16 of 60', fill: 0.25, sub: 'An agent runs this. Details in History.' }),
    `agent/work: "Updating variants…" (#4193), "16 of 60", the bar by defs done (${J(w)})`);
  const f = at({ run: 'capture', phase: 'finish', done: 60, total: 60 });
  ok(f.kind === 'reading' && f.n === '60 of 60' && f.fill === 1, `agent/finish: every def done, the bar full (${J(f)})`);
  ok(at({ run: 'capture', phase: 'work', done: 3, total: 60 }, { done: 10, total: 60 }).kind === 'reading' && (at({ run: 'capture', phase: 'work', done: 3, total: 60 }, { done: 10, total: 60 }) as { what: string }).what === 'Saving what was built…',
    'order/agent: an agent\'s run wins over the read after open');
  ok(stripView({ read: null, agent: { run: 'adopt', phase: 'work', done: 1, total: 2 }, run: r, step, now: T0, nameOf }).kind === 'running', 'order/agent-run: a panel run wins over an agent\'s');
  ok(at(null).kind === 'idle', 'agent/none: no agent run, no read and no run: the strip is hidden');
  // M-C (#3210 review): the agent's run as the panel hears the host. Its readings set it; `agent-finished` clears it, so
  // the strip is hidden again rather than sitting on "60 of 60"; other messages leave it alone.
  // Mutation: `agentHeard` no longer clears on `agent-finished` → `agent/cleared`.
  let a = agentHeard(null, { kind: 'run-progress', run: 'adopt', phase: 'check', done: 0, total: 60 });
  a = agentHeard(a, { kind: 'run-progress', run: 'adopt', phase: 'work', done: 59, total: 60 });
  a = agentHeard(a, { kind: 'run-progress', run: 'adopt', phase: 'finish', done: 60, total: 60 });
  ok(J(a) === J({ run: 'adopt', phase: 'finish', done: 60, total: 60 }), `agent/heard: its readings set the agent's run (${J(a)})`);
  ok(agentHeard(a, { kind: 'run-progress', run: 'read', phase: 'work', done: 3, total: 60 }) === a && agentHeard(a, { kind: 'file-sets' }) === a,
    "agent/kept: another run's reading or another message leaves it as it was");
  const cleared = agentHeard(a, { kind: 'agent-finished' });
  ok(cleared === null && at(cleared).kind === 'idle', `agent/cleared: the agent's command ending clears it, and the strip is hidden (${J(cleared)})`);
}

// #5190: the read after open, as its readings set it: a page count while it goes, page 0 indeterminate (before the first
// page, and through the hand-edit pass), and nothing after its finish, which the host posts however the scan ends.
// Mutation: `readHeard` ignoring `finish` → `read/finish`.
{
  const r = readHeard({ phase: 'work', done: 24, total: 60 });
  const v = stripView({ read: r, run: null, step: null, now: 0, nameOf: (id) => id });
  ok(J(r) === J({ done: 24, total: 60 }) && v.kind === 'reading' && J(v.read) === J({ done: 24, total: 60 }) && v.n === 'page 24 of 60',
    `read/pages: a page reading is the read, its pages carried for the rail (${J(r)}, ${J(v)})`);
  const p = stripView({ read: readHeard({ phase: 'work', done: 0, total: 60 }), run: null, step: null, now: 0, nameOf: (id) => id });
  ok(p.kind === 'reading' && p.what === 'Reading this file…' && p.n === null && p.fill === null, `read/pass: page 0, as the hand-edit pass starts, is the read with no count (${J(p)})`);
  const f = readHeard({ phase: 'finish', done: 60, total: 60 });
  ok(f === null && stripView({ read: f, run: null, step: null, now: 0, nameOf: (id) => id }).kind === 'idle', `read/finish: the scan's finish ends the read (${J(f)})`);
}

// #6016: a step that was refused never reads as the thing it didn't do. Literals typed here. MUTATION: `partly` always false → both.
{
  const say = (step: 'setup' | 'cover', headline: string, more: Parameters<typeof stripVerdict>[0]['results'] = []) => stripVerdict({ results: [{ step, ok: false, headline, warn: true }, ...more],
    steps: [step, ...more.map((r) => r.step)], stopped: false, run: startStripRun(0), now: 0, nameOf: (id) => id });
  const one = [say('cover', '⚠ Cover not drawn'), say('setup', '⚠ file partly set up')];
  ok(J(one.map((v) => [v.tone, v.what])) === J([['warn', 'Cover not drawn'], ['warn', 'File partly set up']]), `#6016 one step: the line is the step's own headline (${J(one.map((v) => v.what))})`);
  const two = say('setup', '⚠ file partly set up', [{ step: 'theme', ok: true, headline: '✓ applied' }]);
  ok(two.tone === 'warn' && two.sub === 'File partly set up, Theme applied. Details in History.', `#6016 two steps: it is said once, beside what did happen (${J(two)})`);
}

// #6873: a run whose To add tried every set and one failed. It read "Stopped at To add" though it built the rest. Through the
// queue and the run as the panel keeps them, words typed here (DRAFT). A stop the person asked for, with a set left, did stop there.
// MUTATION: `failedOf` always 0 → `#6873 title`; its `leftOf` test dropped → `#6873 stop`.
{
  const CAT = ['card', 'text', 'select'].map((id) => ({ id, name: id, nests: [] })) as unknown as Parameters<typeof startRun>[2];
  const end = (results: readonly ('ok' | 'failed')[], after: ('guides' | 'specs')[], stop = false): unknown => {
    let q = startRun('selection', ['card', 'text', 'select'], CAT);
    results.forEach((result, i) => { if (stop && i === results.length - 1) q = stopRun(q); q = record(q, { id: q.ids[i]!, result, headline: '' }); });
    const v = runVerdict(q, CAT), steps = ['theme', 'sets', ...after] as const;
    const run = stepDone(stepDone(startUpdate(steps, q.ids), true, '✓ applied'), v.ok, v.headline, false, null, null, null, failedOf(q));
    const x = stripVerdict({ results: run.results, steps, stopped: stop, run: startStripRun(0), now: 78_000, nameOf: (id) => id });
    return [x.tone, x.what, x.n, x.sub];
  };
  // An update that finished before them is still said. Mutation: `u` dropped from the line → `#6873 updated`.
  {
    const steps = ['update', 'sets', 'guides'] as const;
    let u: StripRun = startStripRun(0);
    u = stepEnded(withReading(u, { run: 'update', phase: 'finish', item: null, done: 5, total: 5 }, 1), 2);
    const run = stepDone(stepDone(startUpdate(steps, ['card', 'text', 'select']), true, '✓ Updated 5 sets', false, 5), false, 'Built 2 of 3 sets', false, null, null, null, 1);
    const x = stripVerdict({ results: run.results, steps, stopped: false, run: u, now: 78_000, nameOf: (id) => id });
    ok(x.what === '1 set wasn’t added' && x.sub === '5 sets updated. Built 2 of 3 sets. Not run: Style guides. Details in History.', `#6873 updated: the sets the update finished are still counted (${J([x.what, x.sub])})`);
  }
  const one = end(['failed', 'ok', 'ok'], []), two = end(['failed', 'ok', 'failed'], ['guides', 'specs']), stopped = end(['failed', 'ok'], [], true);
  ok(J(one) === J(['bad', '1 set wasn’t added', '1:18', 'Built 2 of 3 sets. Details in History.']), `#6873 title: a run that tried every set says how many weren't added (${J(one)})`);
  ok(J(two) === J(['bad', '2 sets weren’t added', '1:18', 'Built 1 of 3 sets. Not run: Style guides, Specs. Details in History.']), `#6873 title: and which steps didn't run after them (${J(two)})`);
  ok(J(stopped) === J(['bad', 'Stopped at To add', '1:18', 'Stopped after 2 of 3 sets. Details in History.']), `#6873 stop: a run stopped with a set left still stopped at To add (${J(stopped)})`);
}

// #4882 PR 1: each of Docs' steps goes by its output's name in Docs.
{
  const said = (['guides', 'specs', 'cover'] as const).map((k) => {
    const v = stripView({ read: null, run: startStripRun(T0), step: { step: k, stopping: false, queue: null }, now: T0 + 1000, nameOf });
    return v.kind === 'running' ? v.what : v.kind;
  });
  ok(J(said) === J(['Style guides', 'Specs', 'Cover']), `#4882 words: a run's Docs steps read Style guides, Specs and Cover (${J(said)})`);
}

// #6714 (owner decision B, 2026-12-27): on a run's last item Stop is unavailable and a line says why.
// Mutations, each failing by name: `>=` turned `>` in the update's test → `last/last set`; `step.ends` dropped → `last/a
// step follows`; the check phase counted as work → `last/check`.
{
  const on = (kind: Parameters<typeof startUpdate>[0][number], reading: Parameters<typeof withReading>[1] | null, over: { ends?: true; stopping?: boolean; queue?: { id: string; at: number; of: number } } = {}): string => {
    const run = reading ? withReading(startStripRun(T0), reading, T0) : startStripRun(T0);
    const v = stripView({ read: null, run, step: { step: kind, stopping: !!over.stopping, queue: over.queue ?? null, ...(over.ends ? { ends: true as const } : {}) }, now: T0, nameOf });
    return v.kind === 'running' ? J([v.stop.label, v.stop.disabled, v.stop.last]) : v.kind;
  };
  const work = (done: number) => ({ run: 'update' as const, phase: 'work' as const, item: 'button', done, total: 2 });
  const is = (got: string, want: unknown, label: string): void => ok(got === J(want), `${label} (${got})`);
  is(on('update', work(1), { ends: true }), ['Stop after Button', true, 'Button is the last item'], 'last/last set: the last set of the last step');
  is(on('update', work(0), { ends: true }), ['Stop after Button', false, null], 'last/not the last set: a set still follows');
  is(on('update', work(1)), ['Stop after Button', false, null], 'last/a step follows: the last set, with more of the run after it');
  is(on('update', { run: 'update', phase: 'check', item: null, done: 0, total: 1 }, { ends: true }), ['Stop after the check', false, null], 'last/check: before the first write Stop still skips every set');
  is(on('update', { run: 'update', phase: 'finish', item: null, done: 2, total: 2 }, { ends: true }), ['Stop after the update', true, 'The last item is finishing'], 'last/finish: every set written');
  is(on('update', work(1), { ends: true, stopping: true }), ['Stopping after Button…', true, null], 'last/stopping: a Stop already asked reads as before');
  is(on('sets', null, { ends: true, queue: { id: 'tag', at: 3, of: 3 } }), ['Stop after Tag', true, 'Tag is the last item'], 'last/last added set');
  is(on('sets', null, { ends: true, queue: { id: 'tag', at: 2, of: 3 } }), ['Stop after Tag', false, null], 'last/added sets follow');
  is(on('theme', null, { ends: true }), ['Stop after Theme', true, 'Theme is the last item'], 'last/a last step Stop never interrupts');
  is(on('theme', null), ['Stop after Theme', false, null], 'last/an earlier step: Stop skips what follows it');
  // Drawing usage sheets reads no Stop, so every one of them is past it. MUTATION: `draw` last only on the final sheet.
  const draw = (done: number) => ({ run: 'update' as const, phase: 'draw' as const, item: 'button', done, total: 3 });
  is(on('update', draw(0), { ends: true }), ['Stop after Usage', true, 'Usage is the last item'], 'last/first sheet: drawing reads no Stop');
  is(on('update', draw(0)), ['Stop after Usage', false, null], 'last/sheets with a step to follow');
  // The cover step is the host's apply over no sets: a Stop still skips the cover until it says it is finishing.
  // MUTATION: `cover` left among the steps Stop never interrupts → `last/cover check`.
  // The panel keeps none of the cover's readings (`coverHeard`, what `stripHears` calls), only that it is finishing.
  const cover = (phase: 'check' | 'finish') => coverHeard(startStripRun(T0), phase, T0);
  const stopOf = (run: StripRun): string => { const v = stripView({ read: null, run, step: { step: 'cover', stopping: false, queue: null, ends: true }, now: T0, nameOf }); return v.kind === 'running' ? J([v.stop.label, v.stop.disabled, v.stop.last]) : v.kind; };
  is(stopOf(startStripRun(T0)), ['Stop after Cover', false, null], 'last/cover being checked');
  is(stopOf(cover('check')), ['Stop after Cover', false, null], 'last/cover check');
  is(stopOf(cover('finish')), ['Stop after Cover', true, 'Cover is the last item'], 'last/cover finishing');
  const kept = stepEnded(cover('finish'), T0);
  ok(kept.updated === null && !kept.coverPast, `last/cover leaves no count: the step's end takes no update count from it, and the mark goes (${J([kept.updated, kept.coverPast])})`);
}

// #6714: which step ends a run, as a Stop sees it. MUTATIONS, each by name: the `retire` clause dropped → `ends/icons
// ticked`; the `dropSizes` clause dropped → `ends/sizes ticked`.
{
  const up = (extra: object) => startUpdate(['update'], [], { defs: ['button'], previewHash: 'h', handEdits: 'keep', ...extra });
  ok(endsRun(up({}), false), 'ends/plain update: the update alone ends the run');
  ok(!endsRun(up({ retire: ['1:2'] }), false) && !endsRun(up({ retire: ['1:2'] }), true), 'ends/icons ticked: their removal comes last and reads Stop, drawing or not');
  ok(!endsRun(up({ dropSizes: ['button'] }), false), 'ends/sizes ticked: their removal reads Stop');
  ok(endsRun(up({ dropSizes: ['button'] }), true), 'ends/sizes gone: once sheets are drawn, the sizes are already removed');
  ok(!endsRun(startUpdate(['update', 'guides'], [], null), false), 'ends/a step follows');
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
