/**
 * The suite `test-live-css-sweep.mjs` runs under the live-css sweep (#4924): one page, whose DOM is never quiet.
 *
 * Something on the page changes every 10 ms, the way a busy app's progress bar or a running animation does, so a check
 * that waits for the DOM to settle never runs while it lasts. Inside that, an element exists for exactly one task: it
 * is added in one timer callback and removed in the next. A rule that only that element draws is reachable, and the
 * sweep must count it live on every run, not only when its periodic check happens to land in that window.
 *
 * The stylesheet comes from argv[2], the same text the parent parsed for the sweep's keys and fingerprint. Run by
 * `test-live-css-sweep.mjs` only, with `node --import live-css-sweep.mjs`.
 */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { boundEvaluates } from './test-bounded.mjs';

const css = readFileSync(process.argv[2], 'utf8');
const html = `<!doctype html><html><head><style>${css}</style></head><body>
<b class="p3-sweep-steady">steady</b>
<span id="tick"></span>
<script>
  // The storm: one attribute change every 10 ms, for the page's whole life.
  let n = 0;
  setInterval(() => { document.getElementById('tick').dataset.n = String(n++); }, 10);
  // One element for one task, 120 ms in: added in one timer callback, removed in the next.
  setTimeout(() => {
    const flash = document.createElement('i');
    flash.className = 'p3-sweep-flash';
    document.body.append(flash);
    setTimeout(() => flash.remove(), 0);
  }, 120);
</script></body></html>`;

const browser = await chromium.launch();
await boundEvaluates(browser, { ms: 20000 });
const page = await browser.newPage();
await page.route('http://sweep.test/', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: html }));
await page.goto('http://sweep.test/');
await page.waitForTimeout(700);
await page.close();
await browser.close();
