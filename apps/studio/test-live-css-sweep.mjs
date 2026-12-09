/**
 * test-live-css-sweep — the sweep's verdict on a rule does not depend on timing (#4924).
 *
 *   node apps/studio/test-live-css-sweep.mjs     # run by `npm run -w @prism3/studio lint:live-css`
 *
 * #4924: the same tree swept 323 live rules on CI and 324 locally, so one rule's liveness depended on the run. The sweep
 * (`live-css-sweep.mjs`) looked at the DOM after every batch of mutations only once the DOM had been quiet for 60 ms,
 * plus every 400 ms. On a page that changes faster than every 60 ms (a progress bar, a running animation), an element
 * that came and went between two 400 ms ticks was never tested, so whether its rule counted as live depended on where
 * the tick fell. The sweep now tests the DOM in the mutation callback itself, after every task that changed it, so
 * every state the page reaches is read.
 *
 * This runs the REAL pipeline: the gate's own `parse()` turns a three-rule fixture stylesheet into the sweep's keys and
 * fingerprint, exactly as `--accept` does, and `test-live-css-sweep-fixture.mjs` runs under `--import
 * live-css-sweep.mjs`. That page mutates every 10 ms and holds one element for a single task.
 *
 * INDEPENDENCE (docs/34). EXPECTED is typed here: the steady rule and the one-task rule are live, and the rule nothing
 * draws is not. The DOM the fixture draws decides it, never the sweep's own code. Run three times, because the bug this
 * holds was a timing one: each run must agree.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './lint-live-css.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0, executed = 0;
const ok = (cond, label) => { executed++; if (cond) return; failed++; console.error(`  ✗ ${label}`); };

const CSS = '.p3-sweep-steady{color:red}\n.p3-sweep-flash{color:blue}\n.p3-sweep-never{color:green}\n';
const RUNS = 3;
const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-live-css-sweep-'));
try {
  const cssFile = join(dir, 'fixture.css');
  writeFileSync(cssFile, CSS);
  const parsed = await parse(CSS);
  const keys = parsed.rules.map(({ key, sel, conds }) => ({ key, sel, conds }));
  ok(JSON.stringify(keys.map((k) => k.key)) === JSON.stringify(['.p3-sweep-steady #1', '.p3-sweep-flash #1', '.p3-sweep-never #1']),
    `the fixture stylesheet parses into its three keys (${keys.map((k) => k.key).join(', ')})`);
  const keyFile = join(dir, 'keys.json');
  writeFileSync(keyFile, JSON.stringify({ keys, fingerprint: parsed.fingerprint }));

  console.log(`\nThe sweep reads every state a busy page reaches, ${RUNS} runs (#4924)`);
  const verdicts = [];
  for (let i = 1; i <= RUNS; i++) {
    const out = join(dir, `run-${i}.json`);
    const r = spawnSync(process.execPath, ['--import', join(HERE, 'live-css-sweep.mjs'), join(HERE, 'test-live-css-sweep-fixture.mjs'), cssFile], {
      cwd: HERE, encoding: 'utf8', timeout: 120_000,
      env: { ...process.env, LIVE_CSS_KEYS: keyFile, LIVE_CSS_OUT: out, LIVE_CSS_SUITE: 'sweep-fixture', LIVE_CSS_HOST: 'web' },
    });
    ok(r.status === 0, `run ${i}: the fixture ran under the sweep (exit ${r.status}${r.status ? `: ${(r.stderr || r.stdout || '').trim().split('\n').slice(-2).join(' ').slice(0, 200)}` : ''})`);
    let got = null;
    try { got = JSON.parse(readFileSync(out, 'utf8')); } catch { /* named below */ }
    ok(got !== null && got.framesWithSheet >= 1, `run ${i}: the sweep recognized the fixture's stylesheet in a frame (${got ? got.framesWithSheet : 'no output'})`);
    const seen = Object.keys(got?.seen ?? {}).sort();
    verdicts.push(seen.join(', '));
    ok(seen.includes('.p3-sweep-steady #1'), `run ${i}: a rule an element draws the whole time is live`);
    ok(seen.includes('.p3-sweep-flash #1'), `run ${i}: a rule drawn by an element that exists for one task, while the page never goes quiet, is live (${seen.join(', ') || 'none'})`);
    ok(!seen.includes('.p3-sweep-never #1'), `run ${i}: a rule nothing draws is not live`);
  }
  ok(new Set(verdicts).size === 1, `the ${RUNS} runs agree on which rules are live (${[...new Set(verdicts)].map((v) => `[${v}]`).join(' vs ')})`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(failed ? `\n❌ ${failed} FAILED of ${executed} assertions` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
