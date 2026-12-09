/**
 * The fixture `test-hooks-stall.mjs` runs (#2229, #1888): a small suite, in a process of its own, whose steps stall on
 * purpose, so the hook guard's arm and net are measured on a real browser and a real crash path, not on a mock.
 *
 * Four steps, in order, each stalled the way the browser suites stall: a click on a button something covers, so it never
 * becomes actionable, and a `fill` on a field that is disabled.
 *   · arm 1: the covered click. The arm must fail by name, with why the button never became actionable, and the suite
 *     must go on.
 *   · arm 2: a click that lands. It must run, which shows arm 1's stall did not end the suite.
 *   · arm 3: the disabled `fill`, through `hooks.fill`.
 *   · outside any arm: the covered click again. The net must fail it by name, then run this suite's own `finish`.
 * It prints a marker after each step that a stall should have stopped, so the parent can see a step that ran on.
 *
 * Run by `test-hooks-stall.mjs` only; it exits 1 by design.
 */
import { chromium } from 'playwright';
import { boundEvaluates } from './test-bounded.mjs';
import { hookGuard } from './test-hooks.mjs';

const hooks = hookGuard(import.meta.url);
let failed = 0;
let executed = 0;
const ok = (cond, label) => {
  executed++;
  if (cond) return;
  failed++;
  console.error(`  ✗ ${label}`);
};
hooks.net({ ok, finish });

const browser = await chromium.launch();
await boundEvaluates(browser, { ms: 20000 });
const page = await browser.newPage();
await page.setContent(`
  <div style="position: relative; width: 200px">
    <button data-p3="stall-covered" style="width: 200px; height: 40px">Covered</button>
    <div style="position: absolute; inset: 0; background: white"></div>
  </div>
  <input data-p3="stall-disabled" disabled>
  <button data-p3="stall-free">Free</button>
`);

await hooks.arm('fixture arm 1', async () => {
  await hooks.click(page.locator('[data-p3="stall-covered"]'), { timeout: 1500 });
  console.log('MARKER: arm 1 ran past its stall');
});
await hooks.arm('fixture arm 2', async () => {
  await hooks.click(page.locator('[data-p3="stall-free"]'), { timeout: 10000 });
  ok(true, 'fixture arm 2: the click after a stalled arm lands');
  console.log('MARKER: arm 2 ran');
});
await hooks.arm('fixture arm 3', async () => {
  await hooks.fill(page.locator('[data-p3="stall-disabled"]'), 'typed', { timeout: 1500 });
  console.log('MARKER: arm 3 ran past its stall');
});

// Outside any arm: what the net is for.
await hooks.click(page.locator('[data-p3="stall-covered"]'), { timeout: 1500 });
console.log('MARKER: the top-level step ran past its stall');

/** This suite's own report: what the net runs when a step stopped it. */
async function finish() {
  console.log(`MARKER: finish ran, ${failed} failed of ${executed}`);
  await browser.close().catch(() => {});
  process.exit(failed ? 1 : 0);
}
