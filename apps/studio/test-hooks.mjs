/**
 * The guard on the browser suites' `data-p3` hooks (F1).
 *
 * `test-smoke.mjs` and `test-chrome.mjs` here (and `mode-audit.mjs` until UI redesign S8.3 deleted it), and `apps/plugin/test-build-verdict.mjs` and
 * `apps/plugin/test-start-screen.mjs`, LOCATE every element by a `data-p3="<role>"` attribute that
 * `src/main.ts` mints through `hook()`. Class names and section titles are free to change in a redesign;
 * the hooks are the contract that does not. A contract nobody checks rots quietly, and a hook that stops
 * rendering fails in the worst possible way for a browser suite — as a 30-second timeout that names a
 * selector, or as a `querySelector` that returns null and turns an assertion vacuous. So each suite runs
 * this guard, and a hook NAME it uses that never rendered anywhere in the run fails BY NAME.
 *
 * ── what the guard proves, and what it does not (#1831) ──────────────────────────────────────
 *
 * It proves a NAME, once per run. It keeps one "seen" set for the whole run, so a hook minted at several
 * render sites (`status-pill` has nine) passes the guard while ANY one of them still renders. Dropping the
 * hook at one site is therefore caught only by the suite's own checks at that site — and a check that
 * something is ABSENT cannot catch it, because an empty lookup is exactly what it passes on. So the guard
 * does not make every lookup non-vacuous; two rules carry the rest, and neither is the name count:
 *   · ABSENCE CHECKS GO THROUGH `absent()`, which takes a proof, from the same test, that the probe is
 *     looking at the state it tests (it saw the pill during the build; the error surface is mounted). A
 *     false proof fails the check by its own name as NOT MEASURED instead of letting it pass on nothing.
 *     This one is a convention: nothing here can recognize an absence check in a suite's source, so
 *     review is its guard.
 *   · EVERY `.click(` GOES THROUGH `click()`, which waits through `need()` first. A plain Playwright click
 *     on a missing hook dies as a TimeoutError that takes the run down before `report()`; through `need()`
 *     it fails naming the hook. This one IS enforced: `checkClicks` refuses, by line, any `.click(` in a
 *     suite's code that is not `hooks.click(`. `scrollIntoViewIfNeeded` goes through `scrollIntoView()` the same way,
 *     and is refused otherwise (#4514). On a timeout both say WHY the element never became actionable: the page
 *     renders no frame, or what the element is doing (`actionReading`, test-bounded.mjs, #4679). The other actions
 *     go the same way (#1888): `fill`, `selectOption`, `setInputFiles`, `hover`, `dblclick`, `check` and `tap`, each
 *     through `hooks.<action>(<locator>, …)`, and `checkClicks` refuses them otherwise, in every suite (#5219).
 *   · A STEP THAT THROWS FAILS BY NAME, NEVER AS A CRASH (#2229). A stalled action or wait still throws, after its
 *     bound, and a throw at a suite's top level used to end the run before `report()`, with a bare stack and no
 *     summary. `arm(label, fn)` runs one block of checks: a throw fails that arm by name and the suite goes on to the
 *     next. `net({ ok, finish })` catches whatever escapes an arm: it fails by name too, then runs the suite's own
 *     `finish` (its report and summary) and exits 1.
 *
 * ── independence (docs/34) ───────────────────────────────────────────────────────────────────
 *
 * The two sides are:
 *   · EXPECTED — the hooks the SUITE uses, read from the suite's own source text: every literal
 *     `data-p3="<role>"` in the file. Never from `src/main.ts`: a list scanned out of the subject would
 *     shrink the moment a hook was deleted there, and agree with the deletion (shape 1).
 *   · ACTUAL — every `data-p3` value that reached the rendered DOM during the run, recorded in the page
 *     by a MutationObserver installed before the app boots, so a hook that renders only for a moment
 *     (a pending pill, a confirm) is still seen.
 * The comparison is one-way on purpose: the app may mint hooks no suite uses yet; a suite may not use a
 * hook the app does not render.
 *
 * Prefix selectors (`[data-p3^="rail-page-"]`) are not in EXPECTED, because they name a family rather
 * than a role. A suite that relies on one must also name at least one member literally; `checkSpellings`
 * refuses it otherwise, and refuses any spelling of `data-p3` that EXPECTED cannot read.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { actionReading, firstLineAndWhy, framelessReading, WHY } from './test-bounded.mjs';

const HOOK_LITERAL = /data-p3="([a-z0-9]+(?:-[a-z0-9]+)*)"/g;
/** `WHY` and `firstLineAndWhy` live in test-bounded.mjs, which this file imports, so `bounded()`'s threw path can use
 *  the helper without an import cycle (#4733); the suites keep importing both from here. */
export { WHY, firstLineAndWhy };

/** Every spelling of `data-p3` a suite may use. EXPECTED is read from the first one only, so any other
 *  spelling — `[data-p3=role]`, `[data-p3='role']`, a selector built by concatenation — would name a hook
 *  the guard never learns about: drop that hook and the suite's lookup goes vacuous while the guard stays
 *  green. So an unrecognized spelling is refused outright, by line, rather than silently uncounted. */
const SPELLINGS = [
  /^data-p3="[a-z0-9]+(?:-[a-z0-9]+)*"/, // a literal hook: the only spelling EXPECTED is read from
  /^data-p3\^="[a-z0-9]+(?:-[a-z0-9]+)*-"/, // a family prefix; must also name one member literally (below)
  /^data-p3="\$\{/, // a template whose value was read off the rendered DOM at run time
  /^data-p3'\)/, // getAttribute('data-p3'): reads a hook, names none
  /^data-p3`/, // the attribute's name in prose
];
const FAMILY = /data-p3\^="([a-z0-9-]+)"/g;

/** Refuse a suite source that spells a hook any way EXPECTED cannot see, and a family prefix with no
 *  member named literally (a prefix alone names no role, so the guard would check nothing for it). */
const checkSpellings = (src, file) => {
  const bad = [];
  for (const m of src.matchAll(/data-p3/g)) {
    const rest = src.slice(m.index, m.index + 80);
    if (!SPELLINGS.some((re) => re.test(rest))) {
      const line = src.slice(0, m.index).split('\n').length;
      bad.push(`${file}:${line}: ${rest.split('\n')[0]}`);
    }
  }
  if (bad.length) {
    throw new Error(`data-p3 spelled in a form the hook guard cannot read — write it as data-p3="<role>":\n  ${bad.join('\n  ')}`);
  }
  const literals = [...src.matchAll(HOOK_LITERAL)].map((m) => m[1]);
  for (const [, prefix] of src.matchAll(FAMILY)) {
    if (!literals.some((r) => r.startsWith(prefix))) {
      throw new Error(`${file}: the hook family data-p3^="${prefix}" is used, but no member of it is named literally, `
        + 'so the guard checks nothing for it. Name at least one member as data-p3="<role>".');
    }
  }
};

/** Refuse any Playwright click or `scrollIntoViewIfNeeded` that does not go through the guard (#1831, #4679). A plain
 *  `.click(` on a hook that stopped rendering throws a TimeoutError, which ends the run before `report()` prints, and
 *  every check after it never runs; and a plain action that times out on actionability says only which states it waited
 *  for, so a page that renders no frame reads the same as a moving or covered control (#4679, #4514). Scanned over CODE
 *  only: a line that is wholly a comment is skipped, and so is a trailing `// …`, so prose may still say `.click()`.
 *  Counted per call, not per hook, so a call on a locator held in a variable is caught too. */
/** The Playwright actions besides `click` a suite must route through the guard (#1888, and the #1891 review's list). */
export const ROUTED_ACTIONS = ['fill', 'selectOption', 'setInputFiles', 'hover', 'dblclick', 'check', 'tap'];
const ACTION_CALL = new RegExp(`(?<!\\bhooks)\\.(${ROUTED_ACTIONS.join('|')})\\(`);
/** A line a reviewer marks as no Playwright action at all (an array's `.fill(0)` in page code, say). */
const NOT_AN_ACTION = '// hooks: not a Playwright action';
const checkClicks = (src, file) => {
  const bad = [];
  src.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('*') || t.startsWith('//') || t.startsWith('/*')) return;
    const code = line.replace(/(^|\s)\/\/.*$/, '');
    if (/(?<!\bhooks)\.click\(/.test(code) || /\.scrollIntoViewIfNeeded\(/.test(code)) bad.push(`${file}:${i + 1}: ${t}`);
    else if (ACTION_CALL.test(code) && !line.includes(NOT_AN_ACTION)) bad.push(`${file}:${i + 1}: ${t}`);
  });
  if (bad.length) {
    throw new Error('a click, scroll or other action that bypasses the hook guard — write it as hooks.click(<locator>), '
      + `hooks.scrollIntoView(<locator>) or hooks.<action>(<locator>, …) for ${ROUTED_ACTIONS.join(', ')}, `
      + 'which wait through need() and, on a timeout, say why the element never became actionable instead of crashing the run as a bare '
      + `TimeoutError:\n  ${bad.join('\n  ')}`);
  }
};

/** Every page `ctx` opens reads the CSS time variables in `names` as 0s, from before the app boots (#3150). */
export const settleMotion = (ctx, names) => ctx.addInitScript((vars) => {
  const put = () => {
    const s = document.createElement('style');
    s.dataset.testMotion = 'settled';
    s.textContent = `* { ${vars.map((n) => `${n}: 0s !important;`).join(' ')} }`;
    (document.head ?? document.documentElement).append(s);
  };
  if (document.documentElement) put();
  else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); put(); } }).observe(document, { childList: true });
}, names);
/** THE PREVIEW'S GLIDE (#4465, owner decision 2A, 2026-12-22): how long `easedScrollTo` (`preview/follow-edit.ts`) steps a
 *  scroll, one `scrollTo` a frame. At 0s it makes the one jump it already makes for a duration it cannot use, still a frame
 *  after a palette edit, and `prefers-reduced-motion` stays as the page has it, so nothing else a test reads changes. */
export const GLIDE_DUR = '--p3-scroll-dur';

/** The guard for one suite. `suiteUrl` is the suite's own `import.meta.url`. */
export const hookGuard = (suiteUrl) => {
  const file = fileURLToPath(suiteUrl);
  const src = readFileSync(file, 'utf8');
  checkSpellings(src, file);
  checkClicks(src, file);
  const used = [...new Set([...src.matchAll(HOOK_LITERAL)].map((m) => m[1]))].sort();
  const seen = new Set();

  /** Record every hook this page renders. Call once per Page, before its first `goto`. */
  const watch = async (page) => {
    await page.exposeFunction('__p3Saw', (roles) => { for (const r of roles) seen.add(r); });
    await page.addInitScript(() => {
      const told = new Set();
      const tell = (node) => {
        if (node.nodeType !== 1) return;
        const fresh = [];
        const visit = (n) => {
          const r = n.getAttribute('data-p3');
          if (r && !told.has(r)) { told.add(r); fresh.push(r); }
        };
        visit(node);
        for (const n of node.querySelectorAll('[data-p3]')) visit(n);
        if (fresh.length) window.__p3Saw(fresh);
      };
      new MutationObserver((records) => {
        for (const rec of records) {
          if (rec.type === 'attributes') tell(rec.target);
          else for (const n of rec.addedNodes) tell(n);
        }
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-p3'] });
    });
  };

  /** Wait for a hooked element, and fail naming the hook rather than as a bare timeout. `target` is a
   *  selector string, or a Playwright Locator (its description carries the hook literals it was built from,
   *  filters and scoping included), so a filtered or scoped lookup is named the same way. */
  const need = async (page, target, opts = {}) => {
    const isSelector = typeof target === 'string';
    try {
      if (isSelector) return await page.waitForSelector(target, { timeout: 30000, ...opts });
      return await target.first().waitFor({ timeout: 30000, ...opts });
    } catch (e) {
      const desc = isSelector ? target : String(target);
      const roles = [...desc.matchAll(HOOK_LITERAL)].map((m) => `"${m[1]}"`).join(', ') || desc;
      // #4679: a page that renders no frame cannot show the hook either, so that is said instead of blaming the hook.
      const frameless = e?.name === 'TimeoutError' ? await framelessReading(isSelector ? page : target.page()) : '';
      if (frameless) throw new Error(`data-p3 hook ${roles} was not seen, but not because it is missing: ${frameless} (waited for ${desc})`);
      throw new Error(`data-p3 hook ${roles} did not appear in the rendered DOM (waited for ${desc}). `
        + 'A hook removed or renamed in apps/studio/src/main.ts fails here; restore it, or move the suite to the new name.');
    }
  };

  /** Run a Playwright action on a hooked element (#4679). On a timeout the error keeps Playwright's message and call log
   *  and adds one line, `WHY` and `actionReading`'s answer: the page renders no frame (and where it stopped), or what
   *  the element is doing now (moving, covered and by what, hidden, disabled, detached, its running animations). */
  const act = async (locator, run) => {
    try {
      return await run();
    } catch (e) {
      if (e?.name !== 'TimeoutError') throw e;
      const err = new Error(`${String(e.message ?? e)}\n${WHY} ${await actionReading(locator)}`);
      err.name = e.name;
      throw err;
    }
  };

  /** Click a hooked element through `need()` (#1831): wait for it first, so a hook that never renders fails
   *  naming the hook, then click with Playwright's own semantics (strict unless the locator says `.first()`).
   *  `opts.timeout` bounds both the wait and the click. `checkClicks` refuses any other spelling of a click. */
  const click = async (locator, opts = {}) => {
    await need(locator.page(), locator, opts.timeout === undefined ? {} : { timeout: opts.timeout });
    return act(locator, () => locator.click(opts));
  };

  /** The other actions, the same way (#1888): through `need()`, so a hook that never renders fails naming the hook, then the
   *  action with Playwright's own semantics, its timeout saying why the element never became actionable. A trailing
   *  `{ timeout }` bounds the wait as well as the action. A file input is usually hidden, so `setInputFiles` waits for the
   *  element to be attached, not visible. */
  const NEED_STATE = { setInputFiles: { state: 'attached' } };
  const routed = Object.fromEntries(ROUTED_ACTIONS.map((name) => [name, async (locator, ...args) => {
    const last = args.at(-1);
    const timeout = last && typeof last === 'object' && !Array.isArray(last) && 'timeout' in last ? last.timeout : undefined;
    await need(locator.page(), locator, { ...(NEED_STATE[name] ?? {}), ...(timeout === undefined ? {} : { timeout }) });
    return act(locator, () => locator[name](...args));
  }]));

  /** THE NET (#2229). `ok` is the suite's own check, so a stop is one of its failures; `finish` is its own tail (the hook
   *  report, the failure list, its run-page summary), so a stopped run still reports. Without a `finish`, the stop is
   *  printed and the run exits 1. Installed once per suite, before its first page. */
  let netOk = null;
  const suite = file.split('/').pop();
  /** Where in the suite a step threw, read off the error's own stack at run time, so it never goes stale as the suite is
   *  edited: ' (at test-smoke.mjs:1234)', or '' when no frame is in the suite (a throw inside Playwright alone). */
  const whereIn = (e) => {
    const frame = String(e?.stack ?? '').split('\n').find((l) => l.includes(file));
    const m = frame && new RegExp(`${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:(\\d+)`).exec(frame);
    return m ? ` (at ${suite}:${m[1]})` : '';
  };
  const net = ({ ok, finish } = {}) => {
    if (typeof ok !== 'function') throw new Error(`${suite}: hooks.net needs the suite's ok(cond, label)`);
    if (netOk) throw new Error(`${suite}: hooks.net is installed once per suite`);
    netOk = ok;
    let stopping = false;
    process.on('uncaughtException', async (e) => {
      if (stopping) { console.error(`  ✗ ${suite}: a second step threw while the run was stopping: ${firstLineAndWhy(e, 300)}`); process.exit(1); }
      stopping = true;
      ok(false, `${suite}${whereIn(e).replace(` (at ${suite}:`, ' (at line ')}: the run stopped at a step that threw outside any arm, so every check after it did not run — ${firstLineAndWhy(e, 300)}`);
      try { if (finish) await finish(); } catch (f) { console.error(`  ✗ ${suite}: its own report threw as well: ${firstLineAndWhy(f, 300)}`); }
      process.exit(1);
    });
  };
  /** One block of a suite's checks (#2229). A step that throws in it fails THIS arm by name, with what it was doing (its
   *  first line and, for an action, why it never became actionable), and the suite goes on to the next arm. Returns
   *  whether the arm ran to its end. Needs `net` first, for the suite's `ok`. */
  const arm = async (label, fn) => {
    if (!netOk) throw new Error(`${suite}: hooks.arm needs hooks.net({ ok, finish }) first, for the suite's ok`);
    try { await fn(); return true; } catch (e) {
      netOk(false, `${label}${whereIn(e)}: the arm stopped at a step that threw, so the rest of it did not run — ${firstLineAndWhy(e, 300)}`);
      return false;
    }
  };

  /** `scrollIntoViewIfNeeded` on a hooked element, the same way (#4514): through `need()`, and on a timeout saying why the
   *  element never settled. `checkClicks` refuses any other spelling. */
  const scrollIntoView = async (locator, opts = {}) => {
    await need(locator.page(), locator, opts.timeout === undefined ? {} : { timeout: opts.timeout });
    return act(locator, () => locator.scrollIntoViewIfNeeded(opts));
  };

  /** An ABSENCE check (#1831). `proof.seen` is whether this same test has shown that the probe can see the
   *  thing, in the state the check is about; `proof.state` says what that was, in words. Without it an
   *  empty lookup is not a measurement — a hook dropped at this one render site reads as "absent" and
   *  passes — so an unproven absence fails, under its own label, as NOT MEASURED. */
  const absent = (ok, proof, isAbsent, label) => {
    ok(proof.seen && isAbsent, proof.seen ? label : `${label} — NOT MEASURED: this test never saw ${proof.state}`);
  };

  /** The end-of-run check: every hook this suite names was rendered at least once. */
  const report = (ok) => {
    ok(used.length > 0, `the hook guard read ${used.length} data-p3 hook(s) from the suite's own source`);
    ok(seen.size > 0, `the hook guard saw ${seen.size} data-p3 hook(s) rendered — it is watching the pages`);
    const missing = used.filter((r) => !seen.has(r));
    for (const r of missing) ok(false, `data-p3 hook "${r}" is used by this suite but never appeared in the rendered DOM`);
    console.log(`  data-p3 hooks: ${used.length - missing.length} of ${used.length} used by this suite were rendered.`);
  };

  /** The role a literal hook selector names — so a suite can compare a probe's reading against a hook it
   *  spells as a selector, which is the spelling EXPECTED is read from. */
  const role = (selector) => {
    const m = /^\[data-p3="([a-z0-9-]+)"\]$/.exec(selector);
    if (!m) throw new Error(`not a single data-p3 hook selector: ${selector}`);
    return m[1];
  };

  /** A suite run in shards (#2898) reports once over every shard: `seen` is what this process saw, and `saw` adds what
   *  another process saw, read from its record. */
  const saw = (roles) => { for (const r of roles) seen.add(r); };

  return { used, seen, saw, watch, need, click, scrollIntoView, ...routed, net, arm, absent, report, role };
};

/**
 * Start's two folded parts (Q-FR2 A, #5484): the design.md row's paste box, and the plugin's scan control, which is offered once
 * the host says the file has something to read. Each opens the way a person opens it, and stays as it is when open already.
 */
/** #5484 (Q-FR1 A): in the plugin a chosen brand leaves the person on Start, at its steps. On to Theme, as a person goes; the
 *  web went there already. */
export const toTheme = async (hooks, page) => {
  await page.waitForFunction(() => document.querySelector('[data-p3="start-steps"]') || !document.querySelector('[data-p3="review-page"]'), null, { timeout: 8000 }).catch(() => {});
  if (await page.locator('[data-p3="start-steps"]').count()) await hooks.click(page.locator('[data-p3="rail-theme"]'));
};
/** While Start draws its steps, the ways to start are folded under Start another brand. */
export const showWays = async (hooks, page) => {
  await hooks.need(page, '[data-p3="start-source-color"], [data-p3="review-page"]');
  if ((await page.locator('[data-p3="start-another"]').count()) && !(await page.locator('[data-p3="start-others"]').isVisible())) await hooks.click(page.locator('[data-p3="start-another"]'));
};
export const openPaste = async (hooks, page) => {
  await showWays(hooks, page);
  await hooks.need(page, '[data-p3="start-paste-open"]');
  if (!(await page.locator('[data-p3="start-paste"]').isVisible())) await hooks.click(page.locator('[data-p3="start-paste-open"]'));
};
export const ONE_FRAME = { type: 'scan-scope', scope: { pages: 1, page: 'Page 1', frames: [{ id: 'f1', name: 'Home', width: 1440, height: 900 }], frameCount: 1, selection: { count: 0, frames: false, first: null, ids: [] } } };
export const openScan = async (hooks, page, scope = ONE_FRAME) => {
  await showWays(hooks, page);
  await hooks.need(page, '[data-p3="start-source-scan"]');
  if (scope) await page.evaluate((m) => window.postMessage({ pluginMessage: m }, '*'), scope);
  await page.waitForFunction(() => document.querySelector('[data-p3="start-scan-open"]')?.checkVisibility(), null, { timeout: 8000 });
  if (!(await page.locator('[data-p3="review-from-file"]').isVisible())) await hooks.click(page.locator('[data-p3="start-scan-open"]'));
};
