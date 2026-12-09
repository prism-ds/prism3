/**
 * A STALL FAILS BY NAME, NEVER AS A CRASH (#2229, #1888), measured on a real browser.
 *
 * `test-hooks-stall-fixture.mjs` runs as a child process: a small suite whose steps stall on purpose (a click on a
 * covered button, a `fill` on a disabled field), inside arms and once outside any. This holds its output and its exit
 * status to what the hook guard promises:
 *   · a stalled arm fails by its own name, with where it threw and why the element never became actionable, and the
 *     suite goes on to the next arm;
 *   · a routed `fill` stalls the same way, by name;
 *   · a stall outside any arm is caught by the net, by name, and the suite's own `finish` still runs and exits 1.
 * Before #2229 any one of these ended the run on a bare Playwright stack, before the suite's report.
 *
 * Then, without a browser, the refusal: `hookGuard` refuses a bare `fill` by line, accepts the named exemption only
 * with an issue number, and lets a line marked as no Playwright action through.
 *
 * INDEPENDENCE (docs/34). Every expected value is a literal written here: the arm names, the counts, the markers that
 * must not print. The subject is the guard and the fixture's real run; nothing here reads either to decide what to
 * expect. A guard whose arm stopped catching, or a net that was not installed, is caught by name below.
 *
 * Run: `node test-hooks-stall.mjs` (the first step of `npm run -w @prism3/studio test:smoke`).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hookGuard } from './test-hooks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0;
let executed = 0;
const ok = (cond, label) => {
  executed++;
  if (cond) return;
  failed++;
  console.error(`  ✗ ${label}`);
};

// ---- the fixture's real run ----------------------------------------------------------------------------------------
console.log('\nA stalled step fails by name, and the run still reports (#2229, #1888)');
const run = spawnSync(process.execPath, [join(HERE, 'test-hooks-stall-fixture.mjs')], { cwd: HERE, encoding: 'utf8', timeout: 120_000 });
const out = `${run.stdout ?? ''}${run.stderr ?? ''}`;
const has = (s) => out.includes(s);
const line = (re) => out.split('\n').find((l) => re.test(l)) ?? '';
const WHY = 'why it never became actionable:';

ok(run.error === undefined && run.signal === null, `the fixture ran to its own exit (${run.error ? run.error.message : run.signal ? `killed by ${run.signal}` : 'ok'})`);
ok(run.status === 1, `the fixture exits 1, as a run with failures does (exit ${run.status})`);

const arm1 = line(/✗ fixture arm 1 \(at test-hooks-stall-fixture\.mjs:\d+\): the arm stopped at a step that threw, so the rest of it did not run/);
ok(arm1 !== '' && arm1.includes('locator.click') && arm1.includes(WHY),
  `a stalled click fails its arm by name, with where it threw and why the button never became actionable (${arm1.trim().slice(0, 220) || 'no such line'})`);
ok(!has('MARKER: arm 1 ran past its stall'), 'the stalled arm does not run on past its stall');
ok(has('MARKER: arm 2 ran'), 'the arm after a stalled one still runs, so one stall does not end the suite');

const arm3 = line(/✗ fixture arm 3 \(at test-hooks-stall-fixture\.mjs:\d+\): the arm stopped at a step that threw/);
ok(arm3 !== '' && arm3.includes('locator.fill') && arm3.includes(WHY),
  `a routed fill on a disabled field fails its arm by name, with why it never became actionable (${arm3.trim().slice(0, 220) || 'no such line'})`);
ok(!has('MARKER: arm 3 ran past its stall'), 'the stalled fill does not run on past its stall');

const top = line(/✗ test-hooks-stall-fixture\.mjs \(at line \d+\): the run stopped at a step that threw outside any arm, so every check after it did not run/);
ok(top !== '' && top.includes('locator.click') && top.includes(WHY),
  `a stall outside any arm is caught by the net, by name (${top.trim().slice(0, 220) || 'no such line'})`);
ok(!has('MARKER: the top-level step ran past its stall'), 'the run does not go on past a stall outside any arm');
ok(has('MARKER: finish ran, 3 failed of 4'), `the suite's own finish runs after the net catches the stall, with 3 failures of 4 checks (${line(/MARKER: finish ran/).trim() || 'finish never ran'})`);
ok(!/^\s*at async /m.test(out) && !/^TimeoutError:/m.test(out), 'nothing ends the run on a bare stack');
if (failed) console.error(`\n--- the fixture printed (exit ${run.status}) ---\n${out.slice(-3000)}\n--- end ---`);

// ---- the refusal, on planted sources --------------------------------------------------------------------------------
console.log('\nA bare action is refused by line; the exemption needs an issue number (#1888)');
const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-hooks-stall-'));
try {
  const plant = (name, body) => { const f = join(dir, name); writeFileSync(f, body); return pathToFileURL(f).href; };
  const refusal = (url, opts) => { try { hookGuard(url, opts); return ''; } catch (e) { return String(e.message); } };
  const bare = plant('bare.mjs', "const page = null;\nawait page.fill('[data-p3=\"x\"]', 'v');\n");
  const bareMsg = refusal(bare);
  ok(/bare\.mjs:2: await page\.fill\('\[data-p3="x"\]', 'v'\);/.test(bareMsg) && bareMsg.includes('hooks.<action>(<locator>, …)'),
    `a bare page.fill is refused by its line (${bareMsg.split('\n')[1]?.trim() ?? bareMsg.slice(0, 120)})`);
  for (const [action, call] of [['selectOption', "loc.selectOption('a')"], ['setInputFiles', "loc.setInputFiles('f')"], ['hover', 'loc.hover()'], ['dblclick', 'loc.dblclick()'], ['check', 'loc.check()'], ['tap', 'loc.tap()']]) {
    const msg = refusal(plant(`${action}.mjs`, `const loc = null;\nawait ${call};\n`));
    ok(msg.includes(`${action}.mjs:2:`), `a bare ${action} is refused by its line (${msg ? 'refused' : 'accepted'})`);
  }
  const routed = plant('routed.mjs', "const page = null, hooks = null;\nawait hooks.fill(page.locator('[data-p3=\"x\"]'), 'v');\n");
  ok(refusal(routed) === '', `a routed hooks.fill is accepted (${refusal(routed).slice(0, 120) || 'accepted'})`);
  ok(refusal(bare, { unroutedActions: '#5219' }) === '', 'a suite under the named exemption may leave its actions bare');
  ok(/unroutedActions must name the issue tracking it/.test(refusal(bare, { unroutedActions: 'later' })), 'an exemption that names no issue is refused');
  const marked = plant('marked.mjs', 'const xs = new Array(3).fill(0); // hooks: not a Playwright action\n');
  ok(refusal(marked) === '', 'a line marked as no Playwright action is let through');
  const bareClick = plant('click.mjs', "const page = null;\nawait page.locator('[data-p3=\"x\"]').click();\n");
  ok(refusal(bareClick, { unroutedActions: '#5219' }).includes('click.mjs:2:'), 'the exemption covers actions, never a bare click');
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(failed ? `\n❌ ${failed} FAILED of ${executed} assertions` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
