/**
 * The download pacer's schedule (#4508), against a fake clock: no browser, no engine.
 *
 *   npx tsx apps/studio/test-download-pacing.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). The cap (10 downloads per burst, a 1 s window) is Chromium's, measured in
 * #4508 and typed here as numbers, not read from the module; the real-browser count is `test-export-parity.mjs`.
 */
import { createPacer, WINDOW_MS } from './src/download-pacing';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

/** A pacer on a clock the test owns: `sleep` advances it. Returns every start's time. */
const rig = () => {
  let t = 0;
  const times: number[] = [];
  const pacer = createPacer(() => t, async (ms) => { t += ms; });
  return { pacer, times, start: () => { times.push(t); } };
};
/** The most downloads any `windowMs` window holds, from the start times. */
const busiest = (times: number[], windowMs: number): number =>
  Math.max(...times.map((a) => times.filter((b) => b >= a && b < a + windowMs).length));

console.log('\n1. A burst larger than the cap is spread out (#4508)');
{
  const r = rig();
  await Promise.all(Array.from({ length: 26 }, () => r.pacer.run(r.start)));
  ok(r.times.length === 26, `all 26 files start (${r.times.length})`);
  ok(busiest(r.times, 1000) <= 10, `no 1 s window holds more than 10 starts (busiest ${busiest(r.times, 1000)})`);
  ok(r.times.slice(0, 10).every((x) => x === 0), 'the first 10 start at once, so a normal export is not slowed');
}

console.log('\n1b. The window carries a margin over Chromium\'s 1 s');
ok(WINDOW_MS >= 1100, `the window is at least 1100 ms, 100 ms over the cap's 1 s (${WINDOW_MS})`);

console.log('\n2. Clicks add up through one queue');
{
  const r = rig();
  await Promise.all([1, 2, 3].map(() => Promise.all(Array.from({ length: 5 }, () => r.pacer.run(r.start)))));
  ok(r.times.length === 15 && busiest(r.times, 1000) <= 10, `three 5-file clicks in a row stay under the cap (15 files, busiest ${busiest(r.times, 1000)})`);
}

console.log('\n3. A small export waits for nothing');
{
  const r = rig();
  await Promise.all(Array.from({ length: 5 }, () => r.pacer.run(r.start)));
  ok(r.times.every((x) => x === 0), 'five files all start at once');
}

console.log('\n4. A refused start does not stall the queue');
{
  const r = rig();
  const bad = r.pacer.run(() => { throw new Error('boom'); }).catch(() => 'refused');
  await bad;
  await r.pacer.run(r.start);
  ok(r.times.length === 1, 'the next download still starts');
}

console.log(`\n${executed - failed}/${executed} download-pacing assertions passed.`);
if (failed) process.exit(1);
