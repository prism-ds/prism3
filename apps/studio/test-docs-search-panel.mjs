/**
 * The docs site's search answers what a reader types, and works from the keyboard (#5983, Q-DS7).
 *
 *   node apps/studio/test-docs-search-panel.mjs      # part of `npm run -w @prism3/studio test:smoke`
 *
 * WHAT THIS RUNS. The docs pages as the dev server answers them (`serveDocs`), in Chromium, driven by the keys a reader
 * presses. `test-docs-search.ts` holds what the index says; this holds what is done with it.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs/public/docs.js`. What each search should find is
 * typed here, from the site's own pages: nothing is read off the index or the script's ranking.
 *
 * Mutations this fails by name: a name ranked no higher than a summary → `"button" finds Button first`; a heading's result
 * sent to the page's top → `"plain css" lands on a section`; focus not returned → `Escape closes it and gives focus back`;
 * the index's failure not caught → `it says so when the index can't be fetched`; `/` taken while typing → `a slash in the field is typed`; the forced-colors outline removed → `in forced
 * colors the row search lands on is still marked`; `.stage` left out of what docs.js watches → `a row of drawings is a Tab stop
 * only while it has something to scroll`.
 *
 * It also holds the one other thing docs.js does that only a browser shows: which rows of drawings Tab stops at (#6625).
 */
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { serveDocs } from './docs-route.mjs';
import { boundEvaluates, watchStalls } from './test-bounded.mjs';

let failed = 0;
let executed = 0;
let lastCheck = '';
const ok = (cond, label, detail = '') => {
  lastCheck = label;
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

const server = createServer((q, r) => { if (!serveDocs(q, r)) { r.writeHead(404); r.end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const DOCS = `http://127.0.0.1:${server.address().port}/docs/`;
const browser = await chromium.launch();
await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check'), onUnwatched: (at) => ok(false, `test-docs-search-panel opened a page it never gave watchStalls, at ${at}`) });
const errors = [];
/** `before` runs on the page ahead of its first load: a `route` added to a page already loaded can miss that page's next
 *  request, under load, though its `await` has returned (#6594). */
const open = async (path, width = 1280, more = {}, before = null) => {
  const page = await (await browser.newContext({ viewport: { width, height: 900 }, ...more })).newPage();
  await watchStalls(page);
  page.on('pageerror', (e) => errors.push(`${path}: ${e.message}`));
  if (before) await before(page);
  await page.goto(DOCS + path);
  return page;
};

try {
  const page = await open('guides/theme-a-brand.html');
  const focused = () => page.evaluate(() => { const a = document.activeElement; return a?.getAttribute('aria-label') || a?.textContent.trim() || ''; });
  const isOpen = () => page.evaluate(() => document.querySelector('dialog.search').open);
  const say = () => page.textContent('.search-say');
  /** What a search shows: its groups in order, each with its rows. */
  const find = async (words) => {
    await page.fill('.search input', words);
    return page.evaluate(() => [...document.querySelectorAll('.search-results h2')].map((h) => ({ group: h.firstChild.textContent, count: Number(h.lastChild.textContent), rows: [...h.nextElementSibling.querySelectorAll('a')].map((a) => ({ name: a.querySelector('b').textContent, note: a.querySelector('span').textContent, to: new URL(a.href).pathname + new URL(a.href).hash })) })));
  };

  await page.keyboard.press('/');
  ok(await isOpen() && await focused() === 'Search the docs', 'a slash opens search, in the field', await focused());
  await page.waitForFunction(() => /^Search the components/.test(document.querySelector('.search-say').textContent));
  ok(true, 'the index loads, and search says what it covers');

  /** What a reader types, and what they should be offered first: the group, the name, the address. */
  const EXPECT = [
    ['button', 'Components', 'Button', '/docs/components/button.html'],
    ['Button.Destructive', 'Components', 'Button.Destructive', '/docs/components/button-destructive.html'],
    ['agent link', 'Pages', 'Use the agent link', '/docs/guides/agent-link.html'],
    ['space.100', 'Tokens', 'space.100', '/docs/foundations/space.html#space.100'],
    ['color.text.primary', 'Tokens', 'color.text.primary', '/docs/foundations/color.html#color.text.primary'],
    ['aurora color', 'Pages', 'Color, Aurora', '/docs/foundations/color-aurora.html'],
  ];
  for (const [typed, group, name, to] of EXPECT) {
    const got = await find(typed), first = got[0]?.rows[0];
    ok(got[0]?.group === group && first?.name === name && first?.to === to, `"${typed}" finds ${name} first`, JSON.stringify(got.slice(0, 2)).slice(0, 300));
  }
  const many = await find('button');
  ok(many.length >= 2 && many.every((g) => g.rows.length <= 5 && g.count >= g.rows.length) && many.some((g) => g.count > 5), 'each group shows five at most, and counts them all', many.map((g) => `${g.group} ${g.rows.length} of ${g.count}`).join(', '));
  const deep = (await find('plain css')).find((g) => g.group === 'Pages')?.rows ?? [];
  ok(deep.some((r) => r.name === 'Use the tokens in an app' && r.to === '/docs/guides/use-tokens-in-an-app.html#plain-css' && r.note === 'Plain CSS'), '"plain css" lands on a section', JSON.stringify(deep).slice(0, 300));
  await find('zzqx');
  ok((await say()).startsWith('No results for "zzqx".'), 'nothing found is said, with the words typed', await say());
  await page.fill('.search input', '');
  await page.keyboard.type('a/b');
  ok(await page.inputValue('.search input') === 'a/b', 'a slash in the field is typed');

  await page.keyboard.press('Escape');
  ok(!await isOpen(), 'Escape closes it, with words in the field');
  await page.focus('[data-search="open"]');
  await page.keyboard.press('Enter');
  await find('button');
  await page.keyboard.press('Escape');
  ok(await focused() === 'Search', 'Escape closes it and gives focus back', await focused());

  await page.keyboard.press('Enter');
  await find('space.100');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/foundations/space.html#space.100');
  const row = await page.evaluate(() => { const r = document.getElementById('space.100').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  ok(row, 'Enter opens the first result, and a token\'s row is on screen');

  const forced = await open('foundations/space.html#space.100', 1280, { forcedColors: 'active' });
  const marked = await forced.evaluate(() => [...document.querySelectorAll('.tw tbody tr')].filter((r) => getComputedStyle(r).outlineStyle !== 'none').map((r) => r.id));
  ok(JSON.stringify(marked) === '["space.100"]', 'in forced colors the row search lands on is still marked', `marked: ${marked.join(', ') || 'none'}`);

  const root = await open('index.html', 380);
  await root.click('[data-search="open"]');
  await root.waitForFunction(() => /^Search the components/.test(document.querySelector('.search-say').textContent));
  await root.fill('.search input', 'button');
  const phone = await root.evaluate(() => { const b = document.querySelector('dialog.search').getBoundingClientRect(); return { fills: b.width === innerWidth && b.height === innerHeight, to: document.querySelector('.search-results a').pathname, wide: document.querySelector('dialog.search').scrollWidth <= innerWidth }; });
  ok(phone.fills && phone.wide, 'on a phone it fills the window');
  ok(phone.to === '/docs/components/button.html', 'its links work from the home page too', phone.to);

  const missing = await open('no-such-page.html');
  await missing.keyboard.press('/');
  await missing.fill('.search input', 'button');
  await missing.waitForSelector('.search-results a');
  ok(await missing.evaluate(() => document.querySelector('.search-results a').pathname) === '/docs/components/button.html', 'and from the page for an address nothing is at');

  const offline = await open('guides/index.html', 1280, {}, (p) => p.route('**/search.json', (r) => r.abort()));
  await offline.keyboard.press('/');
  await offline.waitForFunction(() => /couldn't load/.test(document.querySelector('.search-say').textContent), null, { timeout: 5000 }).catch(() => {});
  ok(/couldn't load/.test(await offline.textContent('.search-say')), 'it says so when the index can\'t be fetched', await offline.textContent('.search-say'));
  // Divider's rows run past the box at this width and Button's don't, so both answers are seen. Read after two frames, when
  // the script has been told each box's size.
  const boxes = [];
  for (const path of ['components/divider.html', 'components/button.html']) {
    const p = await open(path);
    boxes.push(...await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done([...document.querySelectorAll('.stage')].map((s) => ({ at: s.getAttribute('aria-label'), scrolls: s.scrollWidth > s.clientWidth, stop: s.tabIndex === 0 }))))))));
  }
  const wrong = boxes.filter((b) => b.stop !== b.scrolls);
  ok(boxes.some((b) => b.scrolls) && boxes.some((b) => !b.scrolls) && wrong.length === 0, 'a row of drawings is a Tab stop only while it has something to scroll', JSON.stringify(wrong.length ? wrong : boxes).slice(0, 300));
  ok(errors.length === 0, 'no page raised an error', errors.join('; '));
} finally {
  await browser.close();
  server.close();
}
console.log(`\n${executed - failed}/${executed} passed`);
if (failed || executed < 21) process.exit(1);
