/**
 * One chrome shard as two processes, side by side (#4520).
 *
 *   CHROME_SHARD=1 CHROME_LANES=both npm run -w @prism3/studio test:chrome     as CI's `chrome` job runs it
 *
 * The suite waits on one browser at a time, so it keeps about one CPU busy, and CI's runner has four. With
 * `CHROME_LANES=both`, `test-chrome.mjs` calls this before it opens anything, and this starts it again once per lane of
 * the shard (`LANES`, chrome-shards.mjs). Each lane is a whole process with its own server port, browser and record, so
 * a stall reading sees only its own lane's browser. Both run to their end. A lane's lines carry its name (`[1a]`).
 *
 * What the lanes ran together is not checked here: `test:chrome-shards` reads their records and fails by name on a
 * section that ran in none or in two.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { LANES } from './chrome-shards.mjs';

/** Run every lane of `shard`; resolves to true only when each one exited 0. `suite` is the suite's own path. */
export const runLanes = async (suite, shard) => {
  const ends = await Promise.all(Object.keys(LANES[shard]).map((lane) => new Promise((done) => {
    const child = spawn(process.execPath, [suite, ...process.argv.slice(2)], {
      stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CHROME_LANES: '', CHROME_LANE: lane },
    });
    for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      createInterface({ input: from, crlfDelay: Infinity }).on('line', (l) => to.write(`[${shard}${lane}] ${l}\n`));
    }
    child.on('error', (e) => done([lane, e.message]));
    child.on('close', (code, signal) => done([lane, code ?? signal]));
  })));
  for (const [lane, end] of ends) (end === 0 ? console.log : console.error)(end === 0 ? `✓ lane ${shard}${lane} passed` : `✗ lane ${shard}${lane} ended with ${end}`);
  return ends.length > 0 && ends.every(([, end]) => end === 0);
};
