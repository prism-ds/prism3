/**
 * THE PLUGIN DOESN'T GET SLOWER TO OPEN (owner decision 2026-12-26 on #5041: a PR is stopped when it "makes the plugin
 * noticeably slower to open"). The release build of this tree against main's, built again (`base-tree.ts`).
 *
 *   npm run -w @prism3/plugin test:open-speed      needs valgrind, qjs (QuickJS) and Chromium
 *
 * NOTICEABLE IS 10%, one number for both halves. The panel's first paint took 596 ms on #5041, 602 ms with 200 KB more
 * and 654 ms with 1 MB more: the 6 ms nobody feels is 1%, the 58 ms is 10%.
 *
 * THE MAIN THREAD is a count. `release/main.js` is started in QuickJS, the engine Figma's sandbox is built on, against a
 * host that answers nothing, and valgrind counts the machine instructions: compiling the file and running its launch.
 * The same file gives the same count to within a few hundred in 2,190,000,000, whatever else the machine is doing, two
 * builds of the same code are within 0.1%, and in an engine with no JIT the count follows the time. More than 10% over main's fails.
 *
 * THE PANEL is read at the first paint that has the app view in it (`PANEL`, visible), not the first paint of anything:
 * a loading line would otherwise be all that is measured, however slow the panel behind it. It needs two readings,
 * because no count alone is right. Two counts are steady to under 1% up to that
 * paint: the characters of script run (V8's block coverage: each block's length times its runs) and the elements made.
 * But V8 compiles hot code, so they don't follow the time: builds of a few weeks before ran 55% more script and painted
 * at the same moment, and 25% more in a regular expression cost 56 ms. So a rise of over 10% in either count only starts
 * the stopwatch: both panels are opened 15 times each, turn about, and the PR fails if the middle first paint is over 10%
 * later. With neither count risen, no clock is read, so a busy runner can't fail a PR that does no more work. On a
 * machine with every core taken, two copies of one panel read up to 7% apart.
 *
 * WHAT IT CAN'T SEE: time that is neither main-thread launch, nor script run, nor elements made before the panel's first paint: one
 * huge native call, a costlier style rule. Nor what is filled into the app view after it is first drawn. And Figma itself: these are QuickJS and Chromium, not the desktop app.
 *
 * NEVER A PASS BY DEFAULT (docs/34). Main not found or not built, a tool missing, a launch that didn't reach
 * `figma.showUI`, a panel that threw or never showed, or a reading of 0 on either side is `cannot run`, a failure by name.
 * The comparison proves it can fail first.
 *
 * Mutations this fails by name: a loop building 300,000 objects at the top of `src/main.ts` → `main thread: launch runs no
 * more than 10% …`; a regular expression run over a long string 10,000 times at the end of `src/ui/entry.ts` → `panel: its
 * first paint is …`, and the same with `<p>Loading</p>` inside `#app` in `src/ui/index.html`
 * (the loading line). And one it must pass: 60,000 small strings built there raise the script count 13% and the paint 2%.
 */
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, type Page } from 'playwright';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { CannotRun, gitIn, mainCommit, run, treeAt } from './base-tree';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');
/** What a person can notice, as a share of main's (header). */
const NOTICEABLE = 0.10;
const OPENS = 15;
/** The app view's root: what says the panel itself is there, and not a loading line in its place. */
const PANEL = '[data-p3="frame"]';
const PANEL_WAIT = 30000;

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};
const n = (v: number): string => Math.round(v).toLocaleString('en-US');
const cannot = (why: string): never => { throw new CannotRun(`cannot run: ${why}`); };

const rise = (was: number, now: number): number => now / was - 1;
/** A reading of nothing is a reading that failed, on either side: it would read as no rise, or as 100% less. */
const noticeable = (was: number, now: number): boolean => {
  if (!(was > 0)) cannot(`main's reading is ${was}`);
  if (!(now > 0)) cannot(`this tree's reading is ${now}`);
  return now - was > was * NOTICEABLE;
};
const change = (was: number, now: number): string => `${rise(was, now) >= 0 ? '+' : '−'}${(100 * Math.abs(rise(was, now))).toFixed(1)}%`;
const middle = (v: number[]): number => [...v].sort((a, b) => a - b)[v.length >> 1]!;

// Launched here, ahead of every page below, so each evaluate and CDP call has the suites' shared bound (#4647).
const browser = await chromium.launch().catch((e: Error) => e);
if (browser instanceof Error) {
  console.error(`  ✗ this tree and main were both read\n      cannot run: Chromium didn't start: ${browser.message.split('\n')[0]}\n\n1 of 1 failed`);
  process.exit(1);
}
let reading = 'nothing yet';
await boundEvaluates(browser, { ms: 60000, where: () => `reading ${reading}` });

/** A host that answers every call with nothing, and records what was asked of it. */
const HOST = `const asked = [];
const host = (at) => new Proxy(function () {}, {
  get: (_, k) => (typeof k === 'symbol' || k === 'then' ? undefined : host(at + '.' + k)), set: () => true, has: () => true,
  apply: () => { asked.push(at); return /Async$/.test(at) ? Promise.resolve(undefined) : undefined; },
});
globalThis.figma = host('figma'); globalThis.__html__ = '';
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
for (const k of ['log', 'info', 'warn', 'error', 'debug']) console[k] = () => {};`;
const LAUNCHED = `if (asked.includes('figma.showUI')) print('launched');`;

/** Instructions run to compile and launch one `main.js`. */
const launchWork = async (mainJs: string, dir: string): Promise<number> => {
  const r = await run('valgrind', ['--tool=cachegrind', '--cache-sim=no', '--cachegrind-out-file=/dev/null',
    'qjs', '--script', '-I', join(dir, 'host.js'), '-I', mainJs, join(dir, 'launched.js')], dir);
  if (r.code === null) return cannot(`valgrind isn't installed (${r.err.trim()}). On Debian or Ubuntu: apt-get install valgrind quickjs`);
  if (r.code !== 0 || r.out.trim() !== 'launched') return cannot(`${mainJs} didn't launch in QuickJS (exit ${r.code}): ${(r.out + r.err).trim().slice(-600)}`);
  const refs = /I\s+refs:\s+([\d,]+)/.exec(r.err);
  return refs ? Number(refs[1]!.replace(/,/g, '')) : cannot(`valgrind printed no instruction count: ${r.err.slice(-300)}`);
};

/** Every frame until the panel is visible in one; a task queued from that frame runs once it is painted. It is text, so
 *  `tsx` adds nothing the page doesn't have, and no file, so the coverage below doesn't count it. */
const UNTIL_PANEL = `window.panelPaint = new Promise((done) => {
  const look = () => {
    if (!document.querySelector('${PANEL}')?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) { requestAnimationFrame(look); return; }
    const after = new MessageChannel();
    after.port1.onmessage = () => done(performance.now());
    after.port2.postMessage(0);
  };
  requestAnimationFrame(look);
  setTimeout(() => done(-1), ${PANEL_WAIT});
});`;

/** Open one panel and read it at the first paint with the panel in it. */
const atPanelPaint = async <T>(uiHtml: string, before: (p: Page) => Promise<() => Promise<T>>): Promise<T & { paint: number }> => {
  reading = uiHtml;
  const context = await browser.newContext({ viewport: { width: 720, height: 760 } });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/^https?:/, (r) => r.abort());   // Google Fonts: the network is not the plugin's own work
    const read = await before(page);
    await page.addInitScript(UNTIL_PANEL);
    await page.goto(pathToFileURL(uiHtml).href);
    const paint = await page.evaluate(() => (window as unknown as { panelPaint: Promise<number> }).panelPaint);
    const got = await read();
    if (errors.length) cannot(`${uiHtml} threw while it opened: ${errors[0]}`);
    if (!(paint > 0)) cannot(`${uiHtml} showed no panel (${PANEL}) in ${PANEL_WAIT / 1000} s`);
    return { ...got, paint };
  } finally { await context.close(); }
};
/** The characters of script run, and the elements and other nodes made, by the panel's first paint. */
const panelWork = (uiHtml: string): Promise<{ script: number; nodes: number }> =>
  atPanelPaint(uiHtml, async (page) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
    return async () => {
      const { result } = await cdp.send('Profiler.takePreciseCoverage');
      let script = 0;
      for (const s of result.filter((r) => r.url.startsWith('file:'))) for (const f of s.functions) {
        // A function's ranges come outermost first, and each count is for the part no inner range covers.
        const open: Array<{ end: number; count: number }> = [];
        for (const r of f.ranges) {
          const size = r.endOffset - r.startOffset;
          while (open.length && open.at(-1)!.end <= r.startOffset) open.pop();
          script += size * (r.count - (open.at(-1)?.count ?? 0));
          open.push({ end: r.endOffset, count: r.count });
        }
      }
      const { metrics } = await cdp.send('Performance.getMetrics');
      return { script, nodes: metrics.find((m) => m.name === 'Nodes')?.value ?? 0 };
    };
  });

/** One tree's release, built fresh: its files are deleted first, so a failed build can't leave an old one to read. */
const release = async (tree: string, whose: string): Promise<{ main: string; ui: string }> => {
  const out = join(tree, 'apps/plugin/release');
  for (const f of ['main.js', 'ui.html']) rmSync(join(out, f), { force: true });
  const r = await run(process.execPath, ['build.mjs', '--release'], join(tree, 'apps/plugin'), { CI: '1' });
  if (r.code !== 0) cannot(`${whose} release build exits ${r.code}: ${(r.err || r.out).slice(-800)}`);
  return { main: join(out, 'main.js'), ui: join(out, 'ui.html') };
};

// 1. Each comparison can fail.
ok(noticeable(100, 111) && !noticeable(100, 110) && !noticeable(100, 50), 'self-check: 11% more is noticeable, and 10% more or half as much is not');
const refused = (was: number, now: number): boolean => {
  try { noticeable(was, now); return false; } catch (e) { return e instanceof CannotRun; }
};
ok(refused(0, 100) && refused(100, 0), 'self-check: a reading of 0, main\'s or this tree\'s, is cannot run');

const dir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-open-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
writeFileSync(join(dir, 'host.js'), HOST);
writeFileSync(join(dir, 'launched.js'), LAUNCHED);

try {
  // A loading line, with the panel 500 ms behind it: the reading must be the panel's, not the line's.
  const loading = join(dir, 'loading.html');
  writeFileSync(loading, `<p>Loading</p><script>setTimeout(() => { document.body.innerHTML = '<div data-p3="frame">Panel</div>'; }, 500);</script>`);
  const behind = (await atPanelPaint(loading, async () => async () => ({}))).paint;
  ok(behind >= 500, `self-check: a loading line is not read as the panel (read at ${n(behind)} ms, the panel drawn at 500)`);

  const { sha, label } = mainCommit(gitIn(REPO));
  const [now, was] = await Promise.all([release(REPO, 'this tree\'s'), treeAt(REPO, sha).then((t) => release(t, 'main\'s'))]);
  console.log(`  compared with main at ${sha.slice(0, 8)} (${label})`);

  // 2. The main thread. The same launch with a loop in front of it must read higher, so the count is a count of work.
  const slower = join(dir, 'slower.js');
  writeFileSync(slower, `for (let i = 0; i < 2e5; i++) globalThis.x = [i];\n${readFileSync(now.main, 'utf8')}`);
  const [mainWas, mainNow, mainSlower] = await Promise.all([was.main, now.main, slower].map((f) => launchWork(f, dir)));
  ok(mainSlower! > mainNow! + 1e8, `self-check: a loop in front of the launch reads higher (${n(mainSlower!)} against ${n(mainNow!)})`);
  ok(!noticeable(mainWas!, mainNow!), `main thread: launch runs no more than ${100 * NOTICEABLE}% more instructions than main's (${n(mainWas!)} to ${n(mainNow!)}, ${change(mainWas!, mainNow!)})`,
    'Starting the plugin does noticeably more work. Look for work done as a module loads that could wait until it is used.');

  // 3. The panel.
  const [uiWas, uiNow] = [await panelWork(was.ui), await panelWork(now.ui)];
  const counts = `script run ${n(uiWas.script)} to ${n(uiNow.script)}, ${change(uiWas.script, uiNow.script)}; elements made ${n(uiWas.nodes)} to ${n(uiNow.nodes)}, ${change(uiWas.nodes, uiNow.nodes)}`;
  if (!noticeable(uiWas.script, uiNow.script) && !noticeable(uiWas.nodes, uiNow.nodes)) {
    ok(true, `panel: it does no more than ${100 * NOTICEABLE}% more before its first paint than main's (${counts})`);
  } else {
    console.log(`  the panel does over ${100 * NOTICEABLE}% more before its first paint (${counts}), so both are timed`);
    const paints: Record<'was' | 'now', number[]> = { was: [], now: [] };
    for (let i = 0; i < OPENS; i++) for (const k of i % 2 ? ['now', 'was'] as const : ['was', 'now'] as const)
      paints[k].push((await atPanelPaint(k === 'was' ? was.ui : now.ui, async () => async () => ({}))).paint);
    const [a, b] = [middle(paints.was), middle(paints.now)];
    ok(!noticeable(a, b), `panel: its first paint is no more than ${100 * NOTICEABLE}% later than main's (${n(a)} to ${n(b)} ms, ${change(a, b)}, the middle of ${OPENS})`,
      'Opening the panel is noticeably slower. Look for work done before the first paint that could wait until it is needed.');
  }
} catch (e) {
  if (!(e instanceof CannotRun)) throw e;
  ok(false, 'this tree and main were both read', e.message);
} finally { await browser.close(); }

console.log(failed ? `\n${failed} of ${executed} failed` : `\nopen speed: ${executed}/${executed} pass`);
process.exit(failed ? 1 : 0);
