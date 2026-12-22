/**
 * `test:chrome`'s entry: the suite as one process, or one shard as two (#4520).
 *
 *   npm run -w @prism3/studio test:chrome                                    the suite, or `CHROME_SHARD`'s part of it
 *   CHROME_SHARD=1 CHROME_LANES=both npm run -w @prism3/studio test:chrome   shard 1's two lanes, side by side (CI)
 *
 * The suite waits on one browser at a time, so it keeps about one CPU busy, and CI's runner has four. With
 * `CHROME_LANES=both` this starts `test-chrome.mjs` once per lane of the shard (`LANES`, chrome-shards.mjs). Each lane
 * is a whole process with its own server port, browser and record, so a stall reading sees only its own lane's
 * browser. Both run to their end, and this exits 0 only when both did. A lane's lines carry its name (`[1a]`).
 *
 * The suite's file is the first argument, so the `test:chrome` script names the test it runs (`lint-doc-gates.ts`, #3727).
 *
 * What the lanes ran together is not checked here: `test:chrome-shards` reads their records and fails by name on a
 * section that ran in none or in two.
 */
import { spawn } from 'node:child_process';
import { basename } from 'node:path';
import { createInterface } from 'node:readline';
import { LANES } from './chrome-shards.mjs';

const [suite, ...rest] = process.argv.slice(2);
if (basename(suite ?? '') !== 'test-chrome.mjs') { console.error('usage: node chrome-lanes.mjs test-chrome.mjs [args]'); process.exit(1); }
const shard = process.env.CHROME_SHARD ?? '';
const want = process.env.CHROME_LANES ?? '';
if (want && want !== 'both') { console.error(`✗ CHROME_LANES=${want}: the one value it takes is "both".`); process.exit(1); }
if (want && !Object.hasOwn(LANES, shard)) { console.error(`✗ CHROME_LANES=both splits one shard, and CHROME_SHARD=${shard || '(unset)'} names none (it has ${Object.keys(LANES).join(', ')}).`); process.exit(1); }

/** One run of the suite; resolves to its exit code, or the signal or error that ended it. */
const run = (lane) => new Promise((done) => {
  const child = spawn(process.execPath, [suite, ...rest], {
    stdio: lane ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    env: { ...process.env, CHROME_LANES: '', CHROME_LANE: lane },
  });
  if (lane) for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
    createInterface({ input: from, crlfDelay: Infinity }).on('line', (l) => to.write(`[${shard}${lane}] ${l}\n`));
  }
  child.on('error', (e) => done(e.message));
  child.on('close', (code, signal) => done(code ?? signal));
});

const lanes = want ? Object.keys(LANES[shard]) : [''];
const ends = await Promise.all(lanes.map(run));
if (want) for (const [i, end] of ends.entries()) (end === 0 ? console.log : console.error)(`${end === 0 ? '✓' : '✗'} lane ${shard}${lanes[i]} ${end === 0 ? 'passed' : `ended with ${end}`}`);
process.exitCode = ends.every((e) => e === 0) ? 0 : 1;
