/**
 * Start's three steps (#5484, Q-FR1 A): which step is next, what a finished one says, and what a run that stopped leaves.
 *
 *   npx tsx apps/studio/test-start-steps.ts
 *
 * INDEPENDENCE (docs/34). The words and counts are typed here from the approved drawings, and the page count is read from the
 * plugin's own taxonomy, which Set up file walks. What is drawn, and where focus goes, is held by `test:chrome` section
 * `5484-steps`.
 *
 * Mutations this fails by name (`state/start-steps.ts`): `SETUP_PAGES` moved → `the pages Set up file makes`; the zero parts of
 * `addedLine` kept → `a part that added nothing isn't named`; `left` ignoring a theme that failed → `pages made, then the theme
 * failed`; `stepsShown` true for a finished file → `a file already set up`.
 */
import { TAXONOMY } from '../plugin/src/file-taxonomy';
import { NOTHING_DONE, SETUP_PAGES, addedLine, startEnded, startSaid, startSteps, stepsShown, type StartRead } from './src/state/start-steps';

let failed = 0, executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.log(`  ✗ ${label}\n      got ${JSON.stringify(a)}\n      want ${JSON.stringify(b)}`); }
};

const pages = 1 + TAXONOMY.sections.reduce((n, s) => n + 1 + s.leaves.filter((l) => !l.defs.length).length, 0);
eq(SETUP_PAGES, pages, 'the pages Set up file makes, counted from its taxonomy');

const read = (more: Partial<StartRead> = {}): StartRead => ({ origin: { kind: 'new' }, name: 'untitled', color: '#e4572e', themed: false, present: 0, total: 76, done: NOTHING_DONE, running: null, off: null, ...more });
const states = (r: StartRead): string[] => startSteps(r).steps.map((s) => s.state);
eq(states(read()), ['done', 'now', 'later'], 'a brand chosen: the file is next');
eq(states(read({ themed: true })), ['done', 'done', 'now'], 'a file with the theme and no components: they are next');
eq(states(read({ themed: true, present: 3 })), ['done', 'done', 'done'], 'a file with both is done');
eq([stepsShown(read()), stepsShown(read({ themed: true, present: 3 })), stepsShown(read({ themed: true, present: null }))], [true, false, false], 'a file already set up, or not read yet, keeps the ways to start');
eq(stepsShown(read({ themed: true, present: 0 })), true, 'a themed file with no components still has the last step to do');
eq(startSteps(read({ done: { ...NOTHING_DONE, failed: { step: 'setup', stopped: false, why: 'x' } } })).steps[0].line, 'From #e4572e.', 'after a set-up that didn’t finish, nothing says the brand is only in this window');
eq(startSteps(read({ origin: { kind: 'example', id: 'aurora' }, name: 'Aurora' })).steps[0].line, 'From the Aurora example. It is kept in this window until the file is set up.', 'an example is named');

const run = (steps: string[], results: [string, boolean, boolean?][], stopping = false): Parameters<typeof startEnded>[1] =>
  ({ steps, stopping, results: results.map(([step, ok, warn]) => ({ step, ok, warn: !!warn, headline: ok ? '✓ done' : '✗ not applied' })) }) as unknown as Parameters<typeof startEnded>[1];
const counted = { ...NOTHING_DONE, pages: 9, variables: 817, styles: 81 };
const both = startEnded(counted, run(['setup', 'theme'], [['setup', true], ['theme', true]]), '0:52', 0);
eq([both.setUp, both.failed], ['0:52', null], 'both writes done sets the file up');
eq(addedLine(both), '9 pages, 817 variables and 81 styles added. Took 0:52.', 'what it added, in the file’s terms');
eq(addedLine({ ...both, pages: 0, styles: 1 }), '817 variables and 1 style added. Took 0:52.', 'a part that added nothing isn’t named');
eq(addedLine(NOTHING_DONE), 'The file has the brand’s variables and styles.', 'set up elsewhere, it says what the file has');
eq(startSaid(both, run(['setup', 'theme'], []), 0), 'File set up. 9 pages, 817 variables and 81 styles added. Took 0:52.', 'what the panel says as it finishes');
eq(startEnded(counted, run(['setup', 'theme'], [['setup', false, true], ['theme', true]]), '0:52', 0).failed, null, 'a warning still finishes the step');
const half = startEnded(counted, run(['setup', 'theme'], [['setup', true], ['theme', false]]), '0:52', 0);
eq([half.setUp, half.failed], [null, { step: 'setup', stopped: false, why: 'not applied' }], 'pages made, then the theme failed: the step isn’t done, and keeps the reason');
eq(startSaid(half, run(['setup', 'theme'], []), 0), null, 'and nothing says it finished');
const stopped = startEnded(both, run(['sets'], [['sets', false]], true), '1:10', 3);
eq([stopped.failed, stopped.sets, startSteps(read({ themed: true, present: 3, done: stopped })).steps[2].failed], [{ step: 'sets', stopped: true, why: 'not applied' }, 3, 'You stopped this. What it had already added is still in the file.'], 'a stopped build keeps what it added and offers the rest');
const sets = startEnded(both, run(['sets'], [['sets', true]]), '4:10', 12);
eq([startSteps(read({ themed: true, done: sets })).steps[2].line, startSaid(sets, run(['sets'], []), 12)], ['12 components added. Took 4:10.', '12 components added. Took 4:10.'], 'the components, counted');
eq(startEnded(both, run(['guides'], [['guides', false]]), '0:10', 0) === both, true, 'a run Start doesn’t show leaves it as it was');
const going = startSteps(read({ running: { step: 'setup', line: 'Adding variables…', clock: '0:24', at: 1, of: 2, stopping: false, stop: 'Stop' } }));
eq([going.lead, going.steps[1].line, going.steps[0].line], ['1 of 3 done.', 'Adding variables · 0:24. Keep this window open until it finishes.', 'From #e4572e.'], 'while it runs, the step says what it is doing');

// #7206: a Stop that was pressed says what it waits for.
const waiting = startSteps(read({ themed: true, running: { step: 'sets', line: 'Adding Button…', clock: '0:24', at: 1, of: 12, stopping: true, stop: 'Stopping after Button…' } }));
eq(waiting.steps[2].line, 'Stopping after Button · 0:24. Keep this window open until it finishes.', '#7206 a pressed Stop says what it waits for');
// #7206: the sets are counted over every run, so their time is too: 4:10 and then 0:06.
const first = startEnded(both, run(['sets'], [['sets', true]]), '4:10', 12, 250_000);
const later = startEnded(first, run(['sets'], [['sets', true]]), '0:06', 1, 6_000);
eq(startSteps(read({ themed: true, done: later })).steps[2].line, '13 components added. Took 4:16.', '#7206 13 components, and the time of both runs');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed || executed < 20) process.exit(1);
