/**
 * Export says when a file is being made and when it could not be (#5913 Q1), no browser, no engine.
 *
 *   npx tsx apps/studio/test-export-run.ts
 *
 * What the page then draws is `test-chrome.mjs` section 5913's. Every expected state and count is typed below (docs/34).
 *
 * MUTATIONS, each failing by name: a `false` answer not read as a failure → arm 3; the busy guard dropped → arm 2's
 * `a second press while busy makes nothing`; one state for all downloads → arm 4.
 */
import { exportState, forgetFailed, runExport } from './src/state/export-run';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const said: string[] = [];
const run = (key: string, make: () => boolean | void | Promise<boolean | void>): Promise<void> =>
  runExport(key, make, () => { said.push(String(exportState(key))); }, (m) => { said.push(m); });
const took = (): string => said.splice(0).join(' | ');

(async () => {
  console.log('\n1. #5913: a file made at once is never busy');
  await run('dtcg', () => {});
  ok(exportState('dtcg') === null && took() === 'null', 'no state while it runs, none after');

  console.log('\n2. #5913: a slow one is busy until it lands');
  let land = (_: boolean): void => {}, made = 0;
  const slow = (): Promise<boolean> => { made++; return new Promise((res) => { land = res; }); };
  const first = run('component-specs', slow);
  ok(exportState('component-specs') === 'busy' && took() === 'busy', 'it says busy, and the page is told');
  // Not awaited: with the guard gone this one never settles, and waiting on it would end the file before the check.
  const second = run('component-specs', slow);
  ok(made === 1 && took() === '', 'a second press while busy makes nothing');
  land(true); await Promise.all([first, second]);
  ok(exportState('component-specs') === null && took() === 'null', 'landed, it says nothing');

  console.log('\n3. #5913: each way a file can fail says failed');
  await run('dtcg', () => { throw new Error('no zip'); });
  ok(exportState('dtcg') === 'failed' && took() === 'export dtcg: no file was made | failed', 'a throw, logged');
  await run('design-md', () => Promise.reject(new Error('refused')));
  ok(exportState('design-md') === 'failed' && took() === 'busy | export design-md: no file was made | failed', 'a rejection, logged');
  await run('component-specs', () => Promise.resolve(false));
  ok(exportState('component-specs') === 'failed' && took() === 'busy | failed', 'a false answer, which its maker has already logged');

  console.log('\n4. #5913: one download’s failure is its own, and goes when it no longer holds');
  ok(exportState('shadcn') === null, 'another download says nothing');
  forgetFailed('dtcg');
  ok(exportState('dtcg') === null && exportState('design-md') === 'failed', 'forgetting one leaves the others');
  await run('design-md', () => {});
  ok(exportState('design-md') === null, 'made again, it stops saying failed');
  const again = run('dtcg', slow);
  forgetFailed();
  ok(exportState('component-specs') === null && exportState('dtcg') === 'busy', 'forgetting all leaves the one still being made');
  land(true); await again;

  console.log(`\n${executed - failed}/${executed} export-run assertions passed.`);
  if (failed) process.exit(1);
})();
