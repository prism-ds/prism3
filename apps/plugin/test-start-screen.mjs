/**
 * Plugin START MOMENT (#1197) — the plugin surfaces the same start screen the web does, and a file
 * that already holds a brand still hydrates.
 *
 *   npm run -w @prism3/plugin build && npm run -w @prism3/plugin test:start
 *
 * ── why this is a browser suite ─────────────────────────────────────────────────────────────────
 *
 * `apps/studio/src/main.ts` touches `document` at import time, so it has no unit granularity at all —
 * the argument is written out in `apps/studio/test-smoke.mjs` and in `test-build-verdict.mjs` beside
 * this file. The subject here is additionally PLUGIN-ONLY in its trigger: the web decides "nothing is
 * stored" synchronously in `bootBrand`, while the plugin learns it from a host message that arrives
 * after boot. So the thing under test is a message-ordering behaviour of the built panel bundle, and
 * the subject is `apps/plugin/dist/ui.html`.
 *
 * Loaded TOP-LEVEL, where `parent === window`, so the UI's own outgoing `parent.postMessage` lands on
 * its own listener and this harness injects the main thread's replies with `window.postMessage` — the
 * bridge is exercised through `write-adapter.ts`'s real `figmaCommit`, including the validation that
 * translates a wire `type` into the UI's `kind`. What is NOT exercised is the plugin main thread; the
 * `restore-input-empty` POST side is covered by `apps/plugin/src/main.ts` typing plus the assertion in
 * §6 below that the three outcomes are total.
 *
 * ── independence: what is compared against what (docs/34) ───────────────────────────────────────
 *
 * EXPECTED is authored HERE, per scenario, as what a designer would SEE — "a start screen with four
 * paths", "an editor showing the brand the file stored". ACTUAL is read out of the rendered DOM of the
 * built bundle. Neither side reads `provenance`, calls `firstRun()`, or evaluates any of the subject's
 * own expressions. That matters more here than usual, because the subject IS a predicate over
 * provenance: a check that asked the app whether it considered itself on the start screen would agree
 * with itself in every case, including a broken one where the origin is cleared and nothing repaints.
 *
 * ── THE ASSERTION THAT MATTERS MOST IS THE NEGATIVE ONE ─────────────────────────────────────────
 *
 * §2 is the regression guard for the #1184 restore flow that had just tested green when this landed: a
 * file WITH a persisted brand must hydrate, and must NOT show a start screen. Every other scenario here
 * makes the start screen appear more often, so this is the one that fails if the trigger is too eager,
 * and it is written to fail loudly rather than by omission — it asserts the editor is present, not
 * merely that `.startview` is absent, because "nothing rendered at all" would satisfy the weaker form.
 *
 * ── AND §8, A SECOND SUBJECT IN THE SAME HARNESS (#1041) ────────────────────────────────────────
 *
 * The rendered legibility of this bundle — the only artifact whose shell once opted into `dark`, and the
 * only one with the plugin-only Components page. It lives here because this file already boots the panel
 * at the plugin's own sizes; its reasoning is at the section.
 */
import { chromium } from 'playwright';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { launchWithoutWebFonts } from '../studio/test-web-fonts-stub.mjs';
import { assertBundleFresh, PLUGIN_UI_SOURCE_ROOTS } from '../studio/test-bundle-freshness.mjs';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { firstLineAndWhy, hookGuard, openPaste, openScan, showWays, toTheme } from '../studio/test-hooks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Every element below is LOCATED by its `data-p3` hook (F1), never by a class name or a page title. The
// guard fails any hook this file names that never rendered, by name (`../studio/test-hooks.mjs`).
const hooks = hookGuard(import.meta.url);
const UI = resolve(HERE, 'dist/ui.html');
const REPO = resolve(HERE, '../..');

let failed = 0;
/** The label of the last check made, for a bounded call's failure (#4647). */
let lastCheck = '';
const ok = (cond, label) => {
  lastCheck = label;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
// #2229: a step that throws fails by name, and the run still reports (`finish`, at the end of the file).
hooks.net({ ok, finish });

// The panel this suite drives must be at least as new as its sources (#2101): rebuilt for the web alone, `ui.html` is the
// old panel, measured and reported as this one. The check and its roots: `../studio/test-bundle-freshness.mjs`.
assertBundleFresh({ repo: REPO, bundle: 'apps/plugin/dist/ui.html', roots: PLUGIN_UI_SOURCE_ROOTS, label: 'ui.html freshness',
  effect: 'this suite would test the old panel', build: 'npm run -w @prism3/plugin build' });

let html;
try {
  html = readFileSync(UI, 'utf8');
} catch {
  console.error('✗ apps/plugin/dist/ui.html is missing — run `npm run -w @prism3/plugin build` first.');
  process.exit(1);
}

/** Figma's theme injection, stubbed (§8). With `themeColors: true` Figma marks the iframe's `<html>` with
 *  `figma-light` / `figma-dark` and defines `--figma-color-*` on it before the page's own scripts run. Done
 *  here in the SERVED document, as Figma does it, rather than from an init script — which runs before
 *  `<html>` exists. `?figma=<theme>` selects one; no query serves the bundle byte-for-byte, as every other
 *  section of this file expects. */
const FIGMA_THEMES = {
  light: { cls: 'figma-light', vars: { '--figma-color-bg': '#ffffff', '--figma-color-text': '#000000e5' } },
  dark: { cls: 'figma-dark', vars: { '--figma-color-bg': '#2c2c2c', '--figma-color-text': '#ffffff' } },
};
const themed = (theme) => {
  const t = FIGMA_THEMES[theme];
  const style = `<style id="figma-style">:root{${Object.entries(t.vars).map(([k, v]) => `${k}:${v}`).join(';')}}</style>`;
  const out = html.replace(/<html([^>]*)>/, `<html$1 class="${t.cls}">`).replace(/<head>/, `<head>${style}`);
  if (out === html) throw new Error('the Figma theme stub did not apply — dist/ui.html has no <html>/<head> to inject into');
  return out;
};
const server = createServer((req, res) => {
  const theme = new URL(req.url, 'http://x').searchParams.get('figma');
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(theme && FIGMA_THEMES[theme] ? themed(theme) : html);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
// #3138: Google Fonts answers every request with nothing here (`test-web-fonts-stub.mjs`), so a run never reaches it.
const browser = await launchWithoutWebFonts(chromium);
/** #4647: every evaluate, raw input and CDP command on every page this suite opens is bounded (`boundEvaluates`,
 *  test-bounded.mjs, as in test-chrome), so a busy page fails the call by name, with its call site and the last check
 *  reached, in 60 s, not at the job timeout. Installed before any page; `lint-chrome-bounds` holds it there. */
const evalBounds = await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check') });
process.on('exit', () => console.log(`bounded calls (#4647): ${evalBounds.calls} settled; the slowest took ${(evalBounds.slowestMs / 1000).toFixed(1)}s of the 60s bound — ${evalBounds.slowestSite}`));

/** Post a main-thread → UI message in the wire shape `bridge-main.ts` puts on the bus. */
const post = (page, msg) => page.evaluate((m) => window.postMessage({ pluginMessage: m }, '*'), msg);

/**
 * A booted panel. One fresh context per scenario: a shared one would carry the previous scenario's
 * provenance into the next, and provenance is exactly what decides the screen under test.
 *
 * Waits on `#app` being ATTACHED rather than on the rail being visible. The rail is hidden at the
 * plugin's narrow tier, so a visibility wait would hang at the sizes §5 measures — and would hang
 * *after* the app had booted correctly, reporting a layout fact as a boot failure.
 */
const waitStartGuard = (page) => page.locator('[data-p3="start-guard-discard"]').waitFor({ timeout: 500 }).then(() => true, () => false);
/** #5484: Surfaces & fills' and Interactive's sections are closed groups; these cases are about what is in them. */
const openFolds = async (page) => { for (const f of (await page.locator('[data-p3="section-fold"][aria-expanded="false"]').all()).reverse()) if (await f.isVisible()) await hooks.click(f); };
/** #5345 step 2: the menu no longer lists examples, so an example is loaded the way a designer does: through Start (the
 *  menu's "Add a brand…" opens it when it is not already showing), over the overwrite confirm Start raises on edits. */
const openStartFromMenu = async (page) => {
  if (await page.locator('[data-p3="start-example"]').count()) { await showWays(hooks, page); return; }
  await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
  await hooks.click(page.locator('[data-p3="brand-menu-add"]'));
  await hooks.need(page, '[data-p3="start-example"]');
};
const startExampleLabels = async (page) => { await openStartFromMenu(page); return (await page.locator('[data-p3="start-example"]').allTextContents()).map((t) => t.trim()); };
const startExample = async (page, n = 0) => {
  await openStartFromMenu(page);
  const chip = page.locator('[data-p3="start-example"]').nth(n);
  const label = ((await chip.textContent()) ?? '').trim();
  await hooks.click(chip);
  if (await waitStartGuard(page)) await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
  await toTheme(hooks, page);   // #5484: the steps are on Start, and what these arms read is the editor
  return label;
};
const openPanel = async (viewport = { width: 1280, height: 900 }, options = {}) => {
  const page = await browser.newPage({ viewport, ...options });
  await hooks.watch(page);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
  await page.waitForSelector('#app', { state: 'attached' });
  return { page, errors };
};

/** Everything about the start moment a designer can read, from the rendered DOM only. */
const readStart = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  // #3207: a window leaving through its exit reads as closed.
  const startview = q('[data-p3="review-page"]');   // #5345 1b: the start moment is the Start area, not a dialog
  return {
    start: !!startview,
    heading: startview ? (q('[data-p3="review-title"]')?.textContent ?? null) : null,
    fromColor: !!q('[data-p3="start-go"]'),
    startBlank: q('[data-p3="start-blank"]')?.textContent === 'Start blank',
    chips: [...document.querySelectorAll('[data-p3="start-example"]')].map((c) => c.textContent.trim()),
    upload: !!q('[data-p3="start-file"]'),
    // The editor's own surfaces — asserted positively so "nothing rendered" cannot pass as "hydrated".
    editorTabs: document.querySelectorAll('[data-p3="tab-row"] [role="tab"]').length,
    brandSel: q('[data-p3="brand-switcher"]')?.textContent ?? null,
  };
});

// #5484 (Q-FR1 A): a chosen brand leaves the person on Start, at its steps, so leaving Start is going on to Theme.
const waitStart = async (page, want) => {
  if (!want) await toTheme(hooks, page);
  return page.waitForFunction((w) => !!document.querySelector('[data-p3="review-page"]') === w, want, { timeout: 4000 })
    .then(() => true, () => false);
};
/** #3717: the start window at an END STATE, not a frame of its entrance or its exit, so §8 measures what stays on screen.
 *  `waitStart` answers "is it open" as a designer reads it, and a leaving window reads as closed from its first frame, so
 *  `waitStart(page, false)` returns while the window is still drawn. And §8's `settle` waits only for animations still
 *  running: once the exit's last frame is past, the page has no animation left, but the window is not removed until
 *  `leave`'s `finished` promises resolve on a later frame (`shell/dom.ts`). Under load that frame comes late, and the
 *  sweep measured the window there, attached, at opacity 0. So: open is the window attached, not leaving, its scrim at
 *  opacity 1 with nothing on it running; closed is the window detached, which is `leave`'s own end. Waits, not a timer. */
const settleStart = (page, open) =>
  page.waitForFunction((o) => !!document.querySelector('[data-p3="review-page"]') === o, open, { timeout: 5000 }).then(() => true, () => false);

const REF_LEGACY_BRAND = { id: 'restored-brand', root: 'rb', modes: ['light'], primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.006, auto: true } };

console.log('Plugin start moment (#1197)\n');

// ── §1 — a fresh file surfaces the start screen ────────────────────────────────────────────────
console.log('1. a file with NO stored brand surfaces the start screen');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  ok(await waitStart(page, true), 'restore-input-empty puts the panel on the start screen');
  const s = await readStart(page);
  ok(s.heading === 'Start', `the first run opens on the Start area, titled Start (#5345 1b): "${s.heading}"`);
  ok(s.fromColor, 'path 1 — start from your color');
  ok(s.startBlank, 'path 2 — start blank');
  ok(s.chips.length >= 2, `path 3 — example chips (${s.chips.join(', ')})`);
  ok(s.upload, 'path 4 — design.md upload, the affordance the plugin had no route to');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §2 — THE REGRESSION GUARD: a file WITH a brand still hydrates ──────────────────────────────
console.log('\n2. a file WITH a persisted brand hydrates, and shows NO start screen (#1184 flow)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  ok(await waitStart(page, false), 'restore-input does NOT put the panel on the start screen');
  const s = await readStart(page);
  // POSITIVE, not merely "no start screen": a blank page satisfies the negative form.
  ok(s.editorTabs > 0, `the editor rendered — ${s.editorTabs} tabs`);
  ok((s.brandSel ?? '').includes('restored-brand'), `the restored brand is the working brand ("${s.brandSel}")`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §3 — "variables present, no blob" (#677/#1184 state 2) ─────────────────────────────────────
console.log('\n3. variables in the file but no stored brand: start screen, and the seed verdict survives');
{
  const { page, errors } = await openPanel();
  // Deliberately seed-info FIRST, then the empty restore — the two host reads are independent and
  // either may arrive first, and the start decision must not depend on which did.
  await post(page, { type: 'seed-info', ok: true, present: true, summary: 'Existing Prism3 theme found in this file.' });
  await post(page, { type: 'restore-input-empty' });
  ok(await waitStart(page, true), 'a file with applied variables but no brand blob is still a start moment');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  const { page } = await openPanel();
  // And the other order, since the messages race.
  await post(page, { type: 'restore-input-empty' });
  await post(page, { type: 'seed-info', ok: true, present: true, summary: 'Existing Prism3 theme found in this file.' });
  ok(await waitStart(page, true), 'the reverse arrival order reaches the same screen — the decision is order-independent');
  await page.close();
}

{
  // THE GUARD ON THE TRIGGER, which is the other half of §2. The UI is live between `ui-ready` and the
  // host's answer, so a designer can pick an example in that window. The empty-restore must not then
  // yank them onto a start screen and discard the choice they just made — "no brand in the file" stops
  // being the relevant fact the moment the session has one.
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  // Kept, not discarded: the start screen seen here by the same probe is what makes "no start screen"
  // below a measurement rather than a lookup that finds nothing (#1831).
  const sawStart = await waitStart(page, true);
  await hooks.click(page.locator('[data-p3="start-example"]').first());
  await waitStart(page, false);
  await post(page, { type: 'restore-input-empty' });
  // Give the handler a turn to do the wrong thing before asserting it did not.
  await page.waitForTimeout(150);
  const s = await readStart(page);
  hooks.absent(ok, { seen: sawStart, state: 'the start screen, earlier in this same panel' },
    !s.start, 'a late empty-restore does NOT discard a brand the designer already chose');
  ok(s.editorTabs > 0, 'and the editor is still standing');
  await page.close();
}

// ── §3b — #3697 R9: the file's brand arriving after the designer acted ─────────────────────────
// The boot read is asynchronous and the UI is live before it lands. The owner's A: an early restore loads as before; a
// late one (the designer has chosen or edited a brand) loads nothing, and the strip offers the file's brand instead;
// taking the offer loads it. EXPECTED is written here: the restored brand's id, `restored-brand`, and the offer's words
// as literals (a placeholder copy until the owner approves it; a change there changes this test on purpose).
console.log('\n3b. a late restore-input after the designer acted is offered, not applied (#3697 R9)');
{
  const OFFER = 'This file has its own brand You chose another first, so yours is on screen.';
  const ACTION = "Open the file's brand";
  const CONFIRM = /^Replace the current brand with this file’s brand\? Your edits to .+ are not saved anywhere else\.$/;
  const strip = (page) => page.evaluate(() => {
    // The offer is on a card since #5484 step 7; the question it asks over unsaved edits is on the strip.
    const bar = document.querySelector('[data-p3="error-bar"]'), c = document.querySelector('[data-message="file-brand-held"]'), t = (k) => c.querySelector(`[data-p3="${k}"]`).textContent;
    return { shown: !!c || (!!bar && !bar.hidden), text: bar && !bar.hidden ? bar.querySelector('.p3-errstrip-text')?.textContent ?? '' : c ? `${t('message-title')} ${t('message-body')}` : '', action: document.querySelector('[data-p3="error-fix"]')?.textContent ?? null };
  });
  // One edit on the Shape page's first slider, waited on as the state the checks read (#4489). ONE press (down from the
  // top, up from anywhere else), then a wait
  // until the slider as redrawn reads a new value: each step redraws the panel whole (`domains/shape.ts`, "HOW IT
  // REPAINTS"), and five presses with no wait between them sent the next press into that redraw. The three past the
  // slider's top changed nothing, and the press right after the one that reached it twice froze the page in a local
  // loop, which is CI's 30 s "waiting for locator" (the freeze itself is filed on its own). Never throws: a slider that
  // does not move returns `moved: false` and the old value, so the check that reads it fails by name.
  const SHAPE_SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const nudge = async (page) => {
    const range = page.locator(SHAPE_SLIDER).first();
    try {
      const v0 = await range.inputValue({ timeout: 5000 });
      const atTop = await range.evaluate((el) => Number(el.value) >= Number(el.max), undefined, { timeout: 5000 });
      await range.press(atTop ? 'ArrowLeft' : 'ArrowRight', { timeout: 5000 });
      const moved = await page.waitForFunction(([sel, was]) => document.querySelector(sel)?.value !== was, [SHAPE_SLIDER, v0], { timeout: 5000 }).then(() => true, () => false);
      return { v0, v1: await range.inputValue({ timeout: 5000 }), moved };
    } catch (e) { return { v0: null, v1: null, moved: false, err: firstLineAndWhy(e) }; }
  };
  // Early: nothing done yet, so the file's brand loads and nothing is offered.
  {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await page.waitForTimeout(150);
    const s = await readStart(page);
    const bar = await strip(page);
    ok((s.brandSel ?? '').includes('restored-brand') && bar.action === null,
      `#3697 R9 early-restore: a restore before the designer acts loads the file's brand and offers nothing — brand "${s.brandSel}", action ${JSON.stringify(bar.action)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // Late: the designer picks an example first, then the file's brand arrives.
  {
    const { page, errors } = await openPanel();
    const picked = await startExample(page);
    await page.waitForTimeout(150);
    const chosen = (await readStart(page)).brandSel ?? '';
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    const s = await readStart(page);
    const bar = await strip(page);
    ok(!(s.brandSel ?? '').includes('restored-brand') && s.brandSel === chosen && chosen !== '',
      `#3697 R9 late-restore: a restore after the designer chose ${JSON.stringify(picked)} does not replace it — brand "${s.brandSel}", chosen "${chosen}"`);
    ok(bar.shown && bar.text === OFFER && bar.action === ACTION,
      `#3697 R9 late-offer: and the strip offers the file's brand — ${JSON.stringify(bar)}`);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    const after = await readStart(page);
    const barAfter = await strip(page);
    ok((after.brandSel ?? '').includes('restored-brand') && barAfter.action === null && !barAfter.shown,
      `#3697 R9 take-offer: choosing the offer loads the file's brand and the offer goes — brand "${after.brandSel}", ${JSON.stringify(barAfter)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // #5729: a late file brand with an icon name #5131 removed. Taking the offer loads it migrated, and the strip names the
  // move. The engine refuses the old name, so a brand held as stored shows a refusal here, not the note. The line is typed
  // here. Mutation: hold `raw.input` and leave `heldMigrated` null (`main.ts`) → `#5729 late-icons` fails by name.
  {
    const { page, errors } = await openPanel();
    await startExample(page);
    await page.waitForTimeout(150);
    await post(page, { type: 'restore-input', input: { ...REF_LEGACY_BRAND, icons: { map: { home: 'eye' } } } });
    await page.waitForTimeout(150);
    const offered = await strip(page);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    const after = await readStart(page);
    // On a card since #5484 step 7, with the move in Details.
    const note = await page.evaluate(() => { const c = document.querySelector('[data-message="file-brand-updated"]'); return { shown: !!c, text: c?.querySelector('[data-p3="message-detail-text"]')?.textContent ?? '' }; });
    ok(offered.action === ACTION && (after.brandSel ?? '').includes('restored-brand') && note.shown && note.text.includes("Icons use their new names: 'eye' is now 'show'."),
      `#5729 late-icons: a late file brand with an old icon name loads from the offer with the new one, and the card names the move — offered ${JSON.stringify(offered)}, brand "${after.brandSel}", ${JSON.stringify(note)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // Edit only (#3740 review S2): the designer chooses nothing and nudges a lever on the boot brand. An edit does not
  // reassign provenance, so only `userActed()`'s `isDirty` half sees it. Mutation: drop that half and this fails by name.
  {
    const { page, errors } = await openPanel();
    const before = (await readStart(page)).brandSel ?? '';
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    const { v0, v1, moved } = await nudge(page);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    const s = await readStart(page);
    const bar = await strip(page);
    ok(moved && v1 !== v0 && !(s.brandSel ?? '').includes('restored-brand') && s.brandSel === before && bar.shown && bar.text === OFFER && bar.action === ACTION,
      `#3697 R9 edit-only: a restore after the designer only edited a lever does not replace the edit, and the strip offers the file's brand — lever ${v0} → ${v1}, brand "${s.brandSel}" (was "${before}"), ${JSON.stringify(bar)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // Edits, then the offer taken (#3740 review S1, owner Q-R9.1 A): the click goes through the same guard as every other
  // replacement (`stageLoad` → `needsOverwriteConfirm`, #1033), so with unsaved edits the usual replace confirm shows in
  // the strip's place, and a Cancel keeps the edits and puts the offer back; Replace brand then loads the file's brand.
  // EXPECTED is the confirm's own sentence, written here. Mutation: `takeHeldRestore` calling `loadBrand` directly (the
  // bypass the review reproduced) fails `#3697 R9 confirm-edits` by name.
  {
    const { page, errors } = await openPanel();
    const switcherReads = (want) => page.waitForFunction((w) => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes(w.toLowerCase()), want, { timeout: 4000 }).then(() => true, () => false);
    // The example is waited on by name (#4489): the Shape page is opened only once the switcher names it, not after a
    // fixed 150 ms, so a load that lands late cannot redraw the panel under the edit. It is the first example the
    // switcher does not already name (the boot brand is the first example), so the wait cannot pass before the load.
    const bootName = ((await readStart(page)).brandSel ?? '').toLowerCase();
    const labels = await startExampleLabels(page);
    const pickAt = labels.findIndex((l) => l.trim() !== '' && !bootName.includes(l.trim().toLowerCase()));
    const exampleName = pickAt < 0 ? '' : labels[pickAt].trim();
    await startExample(page, Math.max(pickAt, 0));
    const exampleLoaded = exampleName !== '' && await switcherReads(exampleName);
    const chosen = (await readStart(page)).brandSel ?? '';
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    const range = page.locator(SHAPE_SLIDER).first();
    const { v0, v1, moved } = await nudge(page);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    const held = await strip(page);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    const asked = await strip(page);
    const buttons = await page.evaluate(() => ['overwrite-replace', 'overwrite-cancel'].map((k) => document.querySelector(`[data-p3="error-bar"] [data-p3="${k}"]`)?.textContent ?? null));
    const mid = await readStart(page);
    ok(exampleLoaded && moved && held.action === ACTION && asked.shown && CONFIRM.test(asked.text) && buttons[0] === 'Replace brand' && buttons[1] === 'Cancel' && mid.brandSel === chosen,
      `#3697 R9 confirm-edits: taking the offer over unsaved edits asks first, in the strip, and replaces nothing yet — ${JSON.stringify(asked)}, buttons ${JSON.stringify(buttons)}, brand "${mid.brandSel}" (chosen "${chosen}"; example "${exampleName}" named by the switcher: ${exampleLoaded}; lever ${v0} → ${v1}, moved: ${moved})`);
    await hooks.click(page.locator('[data-p3="error-bar"] [data-p3="overwrite-cancel"]'));
    await page.waitForTimeout(150);
    const kept = await readStart(page);
    const v2 = await range.inputValue();
    const back = await strip(page);
    ok(v1 !== v0 && v2 === v1 && kept.brandSel === chosen && chosen !== '' && back.text === OFFER && back.action === ACTION,
      `#3697 R9 confirm-cancel: Cancel keeps the edits and the designer's brand, and the offer stays — lever ${v0} → ${v1}, now ${v2}, brand "${kept.brandSel}" (chosen "${chosen}"), ${JSON.stringify(back)}`);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    await hooks.click(page.locator('[data-p3="error-bar"] [data-p3="overwrite-replace"]'));
    await page.waitForTimeout(150);
    const after = await readStart(page);
    const gone = await strip(page);
    ok((after.brandSel ?? '').includes('restored-brand') && !gone.shown && gone.action === null,
      `#3697 R9 confirm-replace: Replace brand loads the file's brand and the strip clears — brand "${after.brandSel}", ${JSON.stringify(gone)}`);
    // #6141 (owner decision A): "Load the file's brand" over your own edits offers Undo load, as the other loads do, and
    // Undo load brings the edited brand back. Mutation that fails here BY NAME: the replace confirm loading a `file`
    // origin through `loadBrand` again (`main.ts`, `barActions.replace`) → `#6141 take-offer undo`.
    const settled = await switcherReads('restored-brand');
    const undo = page.locator('[data-p3="undo-load"]');
    const offered = await undo.count();
    const words = offered ? (await undo.textContent())?.trim() : null;
    if (offered) await hooks.click(undo);
    const returned = offered ? await switcherReads(exampleName) : false;
    const back2 = (await readStart(page)).brandSel ?? '';
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    const v3 = await page.locator(SHAPE_SLIDER).first().inputValue();
    ok(settled && words === 'Undo load' && returned && back2 === chosen && v3 === v1,
      `#6141 take-offer undo: after Replace brand, Undo load is offered and brings the edited brand back — button ${JSON.stringify(words)}, brand "${back2}" (chosen "${chosen}"), lever ${v3} (edited ${v1})`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // #1037: the file's brand arriving BY ITSELF offers none, and ends the offer standing: here a later restore, after the boot
  // read was answered, which loads with no question. An absence, so the same panel first draws the offer for a chosen
  // load (#4245). Mutation that fails here BY NAME: the arriving restore loading through `loadReplacing`
  // (`main.ts`, `handleHostMessage`) → `#1037 the file's own brand arriving offers no Undo load`.
  {
    const { page, errors } = await openPanel();
    const reads = (want) => page.waitForFunction((w) => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes(w.toLowerCase()), want, { timeout: 4000 }).then(() => true, () => false);
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await waitStart(page, false);
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    const edited = await nudge(page);
    const pickName = await startExample(page, 1);
    const chosenLoaded = pickName !== '' && await reads(pickName);
    const undoDrawn = () => page.evaluate(() => document.querySelectorAll('[data-p3="undo-load"]').length);
    const control = await undoDrawn();
    ok(edited.moved && chosenLoaded && control === 1, `#4245 control: a load the designer chooses over edits draws Undo load once the switcher names it ("${pickName}" loaded: ${chosenLoaded}, undo-load drawn: ${control}, lever ${edited.v0} → ${edited.v1}, moved: ${edited.moved})`);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    const arrived = await reads('restored-brand');
    const u = await undoDrawn();
    hooks.absent(ok, { seen: arrived && control === 1, state: 'Undo load drawn after a chosen load, in this same panel' },
      u === 0, `#1037 the file's own brand arriving offers no Undo load (arrived: ${arrived}, undo-load drawn: ${u})`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // #6141 and #6009: a held brand the host sent by number is answered `brand-taken` when it loads, and its Undo load says
  // it is off again, so the next write asks. The second panel takes the offer over a new project, which is nobody's
  // work, so it loads with no question and offers none. Mutation that fails here BY NAME:
  // `undoLastLoad` not posting it (`main.ts`) → `#6141 taken-off`.
  {
    const { page, errors } = await openPanel();
    await page.evaluate(() => { window.__taken = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'brand-taken') window.__taken.push({ sent: m.sent, undone: !!m.undone }); }); });
    await startExample(page);
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    await nudge(page);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND, sent: 7 });
    await page.waitForTimeout(150);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    await hooks.click(page.locator('[data-p3="error-bar"] [data-p3="overwrite-replace"]'));
    await page.waitForTimeout(150);
    const undo = page.locator('[data-p3="undo-load"]');
    if (await undo.count()) await hooks.click(undo);
    await page.waitForTimeout(150);
    const taken = await page.evaluate(() => window.__taken);
    ok(JSON.stringify(taken) === JSON.stringify([{ sent: 7, undone: false }, { sent: 7, undone: true }]),
      `#6141 taken-off: the host is told the file's brand is on screen, then, on Undo load, that it is off again — ${JSON.stringify(taken)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  {
    const { page, errors } = await openPanel();
    await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
    await hooks.click(page.locator('[data-p3="brand-menu-new-project"]'));
    await page.waitForTimeout(150);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    await hooks.click(page.locator('[data-p3="error-fix"]'));
    await page.waitForTimeout(150);
    const loaded = ((await readStart(page)).brandSel ?? '').includes('restored-brand');
    const u = await page.locator('[data-p3="undo-load"]').count();
    ok(loaded && u === 0, `#6141 nothing of yours to lose: the offer taken over a new project offers no Undo load (loaded ${loaded}, undo-load drawn ${u})`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // A Theme write that lands drops the offer (#3740 review N1): the file then holds the panel's brand. The brand on screen
  // stays the designer's. Mutation: drop the `apply-result` clear in `handleHostMessage` and this fails by name.
  {
    const { page, errors } = await openPanel();
    await startExample(page);
    await page.waitForTimeout(150);
    const chosen = (await readStart(page)).brandSel ?? '';
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    const held = await strip(page);
    await post(page, { type: 'apply-result', ok: true, headline: '✓ 42 roles written', summary: '42 roles written' });
    await page.waitForTimeout(150);
    const s = await readStart(page);
    const bar = await strip(page);
    ok(held.action === ACTION && bar.action === null && !bar.shown && s.brandSel === chosen && chosen !== '',
      `#3697 R9 apply-clears: a Theme write that lands drops the held offer and keeps the designer's brand — held ${JSON.stringify(held.action)}, after ${JSON.stringify(bar)}, brand "${s.brandSel}" (chosen "${chosen}")`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // Only the boot read is held: a LATER restore (#3394's override sync, sent after a Theme write the plugin ran for the
  // panel) still loads, even though the designer has acted since. Mutation: drop `!bootRestoreSeen` and this fails by name.
  {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await waitStart(page, false);
    await page.waitForTimeout(150);
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await page.waitForTimeout(150);
    const s = await readStart(page);
    const bar = await strip(page);
    ok((s.brandSel ?? '').includes('restored-brand') && bar.action === null,
      `#3697 R9 later-restore: a restore after the boot read was answered still loads, though the designer acted — brand "${s.brandSel}", action ${JSON.stringify(bar.action)}`);
    ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
}

// ── §4 — "+ New brand" returns to the start moment ─────────────────────────────────────────────
console.log('\n4. "+ New brand" surfaces the start screen (it used to load a neutral default in place)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
  await hooks.need(page, '[data-p3="brand-menu"]');
  const nb = page.locator('[data-p3="brand-menu-add"]');
  // #3553 Q-UI8 A: the vendored plus icon, then the words; no text "+". #5345 step 2: "New brand" became "Add a brand…".
  ok(await nb.count() > 0 && (await nb.textContent()) === 'Add a brand…' && (await nb.locator('svg[data-icon="plus"]').count()) === 1, 'the brand menu offers Add a brand…, with the plus icon');
  await hooks.click(nb);
  ok(await waitStart(page, true), 'clicking it returns to the start moment');
  const s = await readStart(page);
  ok(s.upload && s.chips.length >= 2, 'with the upload and the examples the direct load could not offer');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §4b — "+ New brand" before the host answers (UI redesign S12, the #1197 / #1200 trap) ──────────────
// Reopening the start changes no origin, so the identity guard still reads "nothing chosen" until the designer picks a
// path. Both orders the host can answer in are held: an empty file turns the reopened start into the first run (its X
// no longer goes back to a brand but opens the file without one, #2879), and a file with a brand loads it and closes the
// start.
console.log('\n4b. "+ New brand" before the host answers, then either answer');
{
  const { page, errors } = await openPanel();
  await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
  await hooks.click(page.locator('[data-p3="brand-menu-add"]'));   // #5345 step 2: "+ New brand" became "Add a brand…"
  ok(await waitStart(page, true), 'Start opens before the host has answered');
  await post(page, { type: 'restore-input-empty' });
  ok(await waitStart(page, true) && (await readStart(page)).start, 'an empty file then makes it the first run: Start stays (there is no dialog and no X, #5345 1b)');
  // Q-FR2 A: no brand has been chosen, so the top bar names none, whatever it showed before the host answered.
  // MUTATION: `none: false` in `barRead` (main.ts) → this arm, by name.
  const none = await page.evaluate(() => ['brand-switcher', 'brand-menu', 'update-file'].map((k) => document.querySelectorAll(`[data-p3="${k}"]`).length));
  ok(JSON.stringify(none) === '[0,0,1]', `Q-FR2 A: an empty file's top bar names no brand, and keeps Updates (${JSON.stringify(none)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  const { page } = await openPanel();
  await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
  await hooks.click(page.locator('[data-p3="brand-menu-add"]'));
  await waitStart(page, true);
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  ok(await page.waitForFunction(() => /restored-brand/.test(document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? ''), null, { timeout: 4000 }).then(() => true, () => false), 'a file with a brand then loads it: the file\'s brand is the working brand');
  await page.close();
}

// ── §4c — Reset to last save in the plugin (#4808, owner decision 2026-12-02) ──────────────────────
// The plugin's last save is the last Apply: the brand the file holds, which Reset asks the host for when it is chosen
// (`saved-input-request`) and loads from the answer, not the brand read at boot. So the answer here is a brand typed to
// differ from the boot one (its id), as a later Apply would have stored it, and EXPECTED is that brand on the switcher
// with the Shape slider back where it opened. Then Undo reset brings the edit back, and a file that holds no brand
// resets to the brand as it loaded. Reset is the bar's icon tile right of the brand switcher (owner decision B,
// 2026-12-03), shared with the web's shell, so here it is the same tile, `aria-disabled` while nothing differs, and Reset
// and Undo reset keep the page in view (owner decision 2026-12-03): the Shape tab the edit was made on is still the one
// selected, read before `slider()` clicks it again. Mutations that fail here BY NAME: the request never posted
// (`commit.isFigma` branch calling `resetWith(null)`) → `#4808 plugin: Reset asks the host for the file's brand`; the
// answer ignored (`savedFrom` returning null) → `#4808 plugin: Reset loads the last Apply`; Undo not offered →
// `#4808 plugin: Undo reset`; the tile out of the bar → `#4808 plugin: Reset is the bar tile`; the view reset to the first
// page (`keepView` ignored in `restoreInput`) → `#4808 plugin: Reset keeps the Shape tab in view`.
console.log('\n4c. Reset to last save: the plugin returns to the brand the file holds now (#4808)');
{
  const { page, errors } = await openPanel();
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const undo = '[data-p3="bar-main"] > [data-p3="undo-reset"]';
  const APPLIED = { ...REF_LEGACY_BRAND, id: 'applied-brand' };
  const switcherReads = (want) => page.waitForFunction((w) => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes(w), want, { timeout: 4000 }).then(() => true, () => false);
  const slider = async () => { await hooks.click(page.locator('[data-p3="tab-shape"]')); await hooks.need(page, SLIDER); return page.locator(SLIDER).first().inputValue({ timeout: 5000 }); };
  await page.evaluate(() => { window.__asks = 0; window.addEventListener('message', (e) => { if (e.data?.pluginMessage?.type === 'saved-input-request') window.__asks++; }); });
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  const booted = await switcherReads('restored-brand');
  const v0 = await slider();
  const range = page.locator(SLIDER).first();
  await range.press(Number(await range.evaluate((el) => el.max)) <= Number(v0) ? 'ArrowLeft' : 'ArrowRight');
  await page.waitForFunction(([sel, was]) => document.querySelector(sel)?.value !== was, [SLIDER, v0], { timeout: 5000 }).catch(() => {});
  const v1 = await range.inputValue();
  await hooks.need(page, reset);
  const tileAt = await page.evaluate(() => {
    const t = document.querySelector('[data-p3="bar-main"] > [data-p3="bar-reset"]');
    return { beforeUpdates: t?.nextElementSibling?.dataset.p3 === 'update-file', name: t?.getAttribute('aria-label') ?? null, icon: t?.querySelector('svg')?.dataset.icon ?? null };
  });
  ok(tileAt.beforeUpdates && tileAt.name === 'Reset to last save' && tileAt.icon === 'restore',
    `#4808 plugin: #5866: Reset is the bar button just before Updates, drawing Restore (${JSON.stringify(tileAt)})`);
  const on = (await page.locator(reset).getAttribute('aria-disabled')) !== 'true';
  const shapeShown = () => page.evaluate(() => document.querySelector('[data-p3="tab-shape"]')?.getAttribute('aria-selected') === 'true' && !!document.querySelector('[data-p3="shape-levers"]'));
  await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  const asks = await page.evaluate(() => window.__asks);
  const waiting = await page.locator(SLIDER).first().inputValue().catch(() => null);
  ok(booted && v1 !== v0 && on && asks === 1 && waiting === v1,
    `#4808 plugin: Reset asks the host for the file's brand, and moves nothing until it answers (booted ${booted}, slider ${v0} → ${v1}, tile on ${on}, asks ${asks}, slider while waiting ${waiting})`);
  await post(page, { type: 'saved-input', input: APPLIED });
  const applied = await switcherReads('applied-brand');
  const keptShape = await shapeShown();
  ok(keptShape, `#4808 plugin: Reset keeps the Shape tab in view (Shape selected ${keptShape})`);
  const vReset = await slider();
  ok(applied && vReset === v0, `#4808 plugin: Reset loads the last Apply, the brand the file holds now (switcher names it: ${applied}; slider ${v1} → ${vReset}, opened at ${v0})`);
  const turned = await page.locator(reset).count() === 0;
  const words = ((await page.locator(`${undo} > .p3-bar-word`).textContent().catch(() => null)) ?? '').trim();
  ok(turned && words === 'Undo reset', `#4808 plugin: #5866: after Reset the one button is Undo reset, in its place (Reset gone ${turned}, undo ${JSON.stringify(words)})`);
  if (await page.locator(undo).count() === 1) await hooks.click(page.locator(undo));
  const undone = await switcherReads('restored-brand');
  const undoKept = await shapeShown();
  ok(undoKept, `#4808 plugin: Undo reset keeps the Shape tab in view (Shape selected ${undoKept})`);
  const vUndo = await slider();
  ok(undone && vUndo === v1, `#4808 plugin: Undo reset brings the edit back (switcher restored-brand: ${undone}; slider ${vUndo}, edited to ${v1})`);
  // A file that holds no brand (never applied): Reset returns to the brand as it loaded.
  await hooks.need(page, reset);
  await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  await post(page, { type: 'saved-input', input: null });
  await page.waitForSelector(undo, { timeout: 4000 }).catch(() => {});
  const vNone = await slider();
  const name = (await readStart(page)).brandSel ?? '';
  ok(vNone === v0 && name.includes('restored-brand'), `#4808 plugin: with no brand in the file, Reset returns to the brand as it loaded (slider ${vNone}, opened at ${v0}; switcher "${name}")`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// Apply moves the plugin's last save (the review of #4808, must-fix 1). Reset is measured against the brand the panel's
// last successful Apply stored (the input that Apply posted), not the brand the file held at load: an Apply does not move
// the provenance (#3081). The Apply runs through Update file's Theme step, as a designer's does, and its verdict is typed
// here. EXPECTED: straight after the Apply nothing differs, so Reset is off; an edit back to the values the file held at
// load (which now differ from the Apply) turns Reset on; and Reset, answered with what the Apply stored, puts the applied
// value back. Mutation that fails here BY NAME: Reset measured against the provenance again (`canReset` without
// `lastApplied`) → `#4808 plugin: right after an Apply` and `#4808 plugin: an edit back to the loaded values`.
{
  const { page, errors } = await openPanel();
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const slider = async () => { await hooks.click(page.locator('[data-p3="tab-shape"]')); await hooks.need(page, SLIDER); return page.locator(SLIDER).first().inputValue({ timeout: 5000 }); };
  const nudge = async (key) => {
    const range = page.locator(SLIDER).first(); const was = await range.inputValue();
    await range.press(key);
    await page.waitForFunction(([sel, w]) => document.querySelector(sel)?.value !== w, [SLIDER, was], { timeout: 5000 }).catch(() => {});
    return range.inputValue();
  };
  const resetOn = async () => {
    await hooks.need(page, reset);
    return (await page.locator(reset).getAttribute('aria-disabled')) !== 'true';
  };
  await page.evaluate(() => {
    window.__sets = 0; window.__applied = null;
    window.addEventListener('message', (e) => {
      const m = e.data?.pluginMessage;
      if (m?.type === 'file-sets-request') window.__sets++;
      if (m?.type === 'apply-theme') window.__applied = JSON.parse(JSON.stringify(m.input));
    });
  });
  const sets = () => page.evaluate(() => window.__sets);
  // The radius lever's value stated in the file's brand, so an edit back to it is the loaded brand exactly, not the same
  // value written where the load left it implicit.
  const LOADED = { ...REF_LEGACY_BRAND, radiusScale: 1 };
  await post(page, { type: 'restore-input', input: LOADED });
  await waitStart(page, false);
  const v0 = await slider();
  const up = Number(await page.locator(SLIDER).first().evaluate((el) => el.max)) <= Number(v0) ? 'ArrowLeft' : 'ArrowRight';
  const back = up === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
  const v1 = await nudge(up);
  // Apply, through Update file's Theme step: the file read answered, Theme in the Queue, Update file, and the write's verdict.
  let asked = await sets();
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.need(page, '[data-p3="update-drawer"]');
  await page.waitForFunction((n) => window.__sets > n, asked, { timeout: 3000 }).catch(() => {});
  await post(page, { type: 'file-sets', present: [], setUp: true });
  // #5867: an empty Queue has no foot, so Theme's row, drawn in every Queue, says it is there.
  await page.waitForFunction(() => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'), null, { timeout: 15000 });
  // #4992 S1: Theme is in the Queue when its row is drawn; left out, its Add puts it back.
  if (!(await page.locator('[data-p3="update-row-theme"]').count())) {
    asked = await sets();
    await hooks.click(page.locator('[data-key="add-item=theme"]'));
    await page.waitForFunction((n) => window.__sets > n, asked, { timeout: 3000 }).catch(() => {});
    await post(page, { type: 'file-sets', present: [], setUp: true });
    await hooks.need(page, '[data-p3="update-go"]');
  }
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await page.waitForFunction(() => window.__applied !== null, null, { timeout: 4000 }).catch(() => {});
  const stored = await page.evaluate(() => window.__applied);
  await post(page, { type: 'apply-result', ok: true, headline: '✓ 42 roles written', summary: '42 roles written' });
  await page.waitForTimeout(200);
  if (await page.locator('[data-p3="update-collapse"]').count()) await hooks.click(page.locator('[data-p3="update-collapse"]'));
  const afterApply = await resetOn();
  ok(stored !== null && v1 !== v0 && !afterApply,
    `#4808 plugin: right after an Apply nothing differs from the last save, so Reset is off (applied at slider ${v1}, opened at ${v0}; posted ${stored !== null}; tile on ${afterApply})`);
  const vBack = await nudge(back);
  const backOn = await resetOn();
  ok(Number(v0) === LOADED.radiusScale && vBack === v0 && backOn, `#4808 plugin: an edit back to the loaded values differs from the last Apply, so Reset is on (slider ${v1} → ${vBack}, loaded at ${v0}; tile on ${backOn})`);
  await hooks.need(page, reset);
  await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  await post(page, { type: 'saved-input', input: stored });
  await page.waitForFunction(() => !!document.querySelector('[data-p3="bar-main"] > [data-p3="undo-reset"]'), null, { timeout: 4000 }).catch(() => {});
  const vApplied = await slider();
  // #5936: Undo reset stands in Reset's place, so Reset is gone while it is offered.
  const offAgain = !(await page.locator(reset).count());
  ok(vApplied === v1 && offAgain, `#4808 plugin: Reset after an Apply and an edit puts the applied brand back, and is off again (slider ${vBack} → ${vApplied}, applied at ${v1}; tile off ${offAgain})`);
  // #5936: that reset moved the brand, so Undo is offered, though the brand it replaced matched the one loaded.
  const undo = page.locator('[data-p3="bar-main"] > [data-p3="undo-reset"]'), offered = await undo.count();
  if (offered) await hooks.click(undo);
  await page.waitForFunction(([sel, was]) => document.querySelector(sel)?.value !== was, [SLIDER, vApplied], { timeout: 4000 }).catch(() => {});
  const vUndone = await slider();
  ok(offered === 1 && vUndone === v0, `#5936 plugin: that Reset offers Undo reset, which puts the edited values back (offered ${offered}; slider ${vApplied} → ${vUndone}, want ${v0})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// A load before the host answers cancels the pending reset (the review of #4808, should-fix 2): `replaceWorking` drops
// `resetAsked`, so the host's late answer resets over nothing. EXPECTED: the example chosen while Reset waited stays on
// the switcher once `saved-input` lands, and the Undo beside it is the load's, not a reset's. Mutation that fails here BY
// NAME: `resetAsked = false;` removed from `replaceWorking` → `#4808 plugin: a load before the host answers`.
{
  const { page, errors } = await openPanel();
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const undo = '[data-p3="bar-main"] > [data-p3="undo-reset"]';
  const switcher = () => page.locator('[data-p3="brand-switcher"]').first().textContent().then((t) => (t ?? '').trim().toLowerCase());
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await hooks.click(page.locator('[data-p3="tab-shape"]'));
  await hooks.need(page, SLIDER);
  const range = page.locator(SLIDER).first();
  const v0 = await range.inputValue();
  await range.press(Number(await range.evaluate((el) => el.max)) <= Number(v0) ? 'ArrowLeft' : 'ArrowRight');
  await page.waitForFunction(([sel, was]) => document.querySelector(sel)?.value !== was, [SLIDER, v0], { timeout: 5000 }).catch(() => {});
  await hooks.need(page, reset);
  await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  // Before the host answers: an example, through the replace confirm the edit raises.
  await startExample(page);
  await page.waitForFunction(() => !(document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes('restored-brand'), null, { timeout: 4000 }).catch(() => {});
  const loaded = await switcher();
  await post(page, { type: 'saved-input', input: { ...REF_LEGACY_BRAND, id: 'applied-brand' } });
  await page.waitForTimeout(300);
  const after = await switcher();
  const words = await page.locator(undo).count() ? 'Undo reset' : '';
  ok(!loaded.includes('restored-brand') && after === loaded && words !== 'Undo reset',
    `#4808 plugin: a load before the host answers cancels the pending reset (loaded "${loaded}", after the answer "${after}", undo ${JSON.stringify(words)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// A failed Apply is not the last save (the fix delta of #4808, should-fix 2): the `apply-result` keeps the input an Apply
// posted only when it is ok. The file's brand states the radius lever's value, as above. EXPECTED: an edit, an Apply whose
// verdict is a failure, and Reset is still on with no further edit (the file still holds the loaded brand); an edit back
// to the loaded values leaves nothing to reset. Mutation that fails here BY NAME: `m.ok &&` dropped from the
// `apply-result` line in `main.ts` (a failed Apply counted) → `#4808 plugin: a failed Apply is not the last save` and
// `#4808 plugin: after a failed Apply, an edit back`.
{
  const { page, errors } = await openPanel();
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const slider = async () => { await hooks.click(page.locator('[data-p3="tab-shape"]')); await hooks.need(page, SLIDER); return page.locator(SLIDER).first().inputValue({ timeout: 5000 }); };
  const nudge = async (key) => {
    const range = page.locator(SLIDER).first(); const was = await range.inputValue();
    await range.press(key);
    await page.waitForFunction(([sel, w]) => document.querySelector(sel)?.value !== w, [SLIDER, was], { timeout: 5000 }).catch(() => {});
    return range.inputValue();
  };
  const resetOn = async () => {
    await hooks.need(page, reset);
    return (await page.locator(reset).getAttribute('aria-disabled')) !== 'true';
  };
  await page.evaluate(() => {
    window.__sets = 0; window.__applied = null;
    window.addEventListener('message', (e) => {
      const m = e.data?.pluginMessage;
      if (m?.type === 'file-sets-request') window.__sets++;
      if (m?.type === 'apply-theme') window.__applied = JSON.parse(JSON.stringify(m.input));
    });
  });
  const sets = () => page.evaluate(() => window.__sets);
  const LOADED = { ...REF_LEGACY_BRAND, radiusScale: 1 };
  await post(page, { type: 'restore-input', input: LOADED });
  await waitStart(page, false);
  const v0 = await slider();
  const up = Number(await page.locator(SLIDER).first().evaluate((el) => el.max)) <= Number(v0) ? 'ArrowLeft' : 'ArrowRight';
  const back = up === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
  const v1 = await nudge(up);
  let asked = await sets();
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.need(page, '[data-p3="update-drawer"]');
  await page.waitForFunction((n) => window.__sets > n, asked, { timeout: 3000 }).catch(() => {});
  await post(page, { type: 'file-sets', present: [], setUp: true });
  // #5867: an empty Queue has no foot, so Theme's row, drawn in every Queue, says it is there.
  await page.waitForFunction(() => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'), null, { timeout: 15000 });
  // #4992 S1: Theme is in the Queue when its row is drawn; left out, its Add puts it back.
  if (!(await page.locator('[data-p3="update-row-theme"]').count())) {
    asked = await sets();
    await hooks.click(page.locator('[data-key="add-item=theme"]'));
    await page.waitForFunction((n) => window.__sets > n, asked, { timeout: 3000 }).catch(() => {});
    await post(page, { type: 'file-sets', present: [], setUp: true });
    await hooks.need(page, '[data-p3="update-go"]');
  }
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await page.waitForFunction(() => window.__applied !== null, null, { timeout: 4000 }).catch(() => {});
  const posted = await page.evaluate(() => window.__applied !== null);
  await post(page, { type: 'apply-result', ok: false, headline: '✗ write failed', summary: 'write failed' });
  await page.waitForTimeout(200);
  if (await page.locator('[data-p3="update-collapse"]').count()) await hooks.click(page.locator('[data-p3="update-collapse"]'));
  await page.keyboard.press('Escape');
  const afterFail = await resetOn();
  ok(posted && v1 !== v0 && afterFail,
    `#4808 plugin: a failed Apply is not the last save, so Reset stays on with no edit (slider ${v0} → ${v1}; Apply posted ${posted}, failed; tile on ${afterFail})`);
  const vBack = await nudge(back);
  const backOn = await resetOn();
  ok(Number(v0) === LOADED.radiusScale && vBack === v0 && !backOn,
    `#4808 plugin: after a failed Apply, an edit back to the file's brand leaves nothing to reset (slider ${v1} → ${vBack}, loaded at ${v0}; tile on ${backOn})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// Before any Apply, the last save is the brand the file already stores (the fix delta of #4808, should-fix 3; the owner's
// decision: the plugin's last save is the input stored in the file). The boot read seeds it. EXPECTED: an example loaded
// over the file's brand, with no edit, leaves Reset on, and Reset answered with the file's brand puts it back on the
// switcher. Mutation that fails here BY NAME: the boot read seeding no last save (`lastApplied = null` in the
// `restore-input` branch of `handleHostMessage`) → `#4808 plugin: an example loaded over the file's brand`.
{
  const { page, errors } = await openPanel();
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const switcher = () => page.locator('[data-p3="brand-switcher"]').first().textContent().then((t) => (t ?? '').trim().toLowerCase());
  await page.evaluate(() => { window.__asks = 0; window.addEventListener('message', (e) => { if (e.data?.pluginMessage?.type === 'saved-input-request') window.__asks++; }); });
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await page.waitForFunction(() => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes('restored-brand'), null, { timeout: 4000 }).catch(() => {});
  await startExample(page);
  await page.waitForFunction(() => !(document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes('restored-brand'), null, { timeout: 4000 }).catch(() => {});
  const example = await switcher();
  await hooks.need(page, reset);
  const on = (await page.locator(reset).getAttribute('aria-disabled')) !== 'true';
  ok(!example.includes('restored-brand') && on,
    `#4808 plugin: an example loaded over the file's brand before any Apply leaves Reset on (switcher "${example}"; tile on ${on})`);
  if (on) await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  const asks = await page.evaluate(() => window.__asks);
  await post(page, { type: 'saved-input', input: REF_LEGACY_BRAND });
  await page.waitForFunction(() => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes('restored-brand'), null, { timeout: 4000 }).catch(() => {});
  const back = await switcher();
  ok(asks === 1 && back.includes('restored-brand'),
    `#4808 plugin: Reset from that example returns to the file's brand (asks ${asks}; switcher "${back}")`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// A held boot read seeds the last save too (the fix delta of #4808, review should-fix 1): an example picked before the
// boot read lands keeps the screen (#3697 R9), and the file's brand it holds back is still the last save. EXPECTED: the
// example stays on the switcher, Reset is on with no edit, and Reset answered with the file's brand puts it on the
// switcher. Mutation that fails here BY NAME: the held read seeding nothing (`effect === 'loadBrand' && !late` in place
// of `(effect === 'loadBrand' || late)` on the seed line in `main.ts`) → `#4808 plugin: a held boot read`.
{
  const { page, errors } = await openPanel();
  const reset = '[data-p3="bar-main"] > [data-p3="bar-reset"]';
  const switcher = () => page.locator('[data-p3="brand-switcher"]').first().textContent().then((t) => (t ?? '').trim().toLowerCase());
  await page.evaluate(() => { window.__asks = 0; window.addEventListener('message', (e) => { if (e.data?.pluginMessage?.type === 'saved-input-request') window.__asks++; }); });
  await startExample(page);
  await page.waitForTimeout(150);
  const example = await switcher();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await page.waitForTimeout(200);
  const held = await switcher();
  await hooks.need(page, reset);
  const on = (await page.locator(reset).getAttribute('aria-disabled')) !== 'true';
  ok(example !== '' && !example.includes('restored-brand') && held === example && on,
    `#4808 plugin: a held boot read is the last save, so Reset is on over the example picked first (example "${example}", after the read "${held}"; tile on ${on})`);
  if (on) await hooks.click(page.locator(reset));
  await page.waitForTimeout(150);
  const asks = await page.evaluate(() => window.__asks);
  await post(page, { type: 'saved-input', input: REF_LEGACY_BRAND });
  await page.waitForFunction(() => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes('restored-brand'), null, { timeout: 4000 }).catch(() => {});
  const back = await switcher();
  ok(asks === 1 && back.includes('restored-brand'),
    `#4808 plugin: Reset after a held boot read returns to the held brand (asks ${asks}; switcher "${back}")`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §4d — the file's brand changed under an open panel (#6009) ─────────────────────────────────────────
// `main.ts` stops an Update file whose brand would go back over a teammate's or an agent's, and answers with `brandMoved`
// (`test-brand-moved.ts` holds that half). Here is the panel's half: the choice it opens, what each button posts, and that
// an edit made by hand is never lost unsaid. EXPECTED: typed brands and messages.
// Mutations that fail here BY NAME: `load` calling `resetWith(null)` → `#6009 panel: Load asks the host`; `replace` posting
// no `replace` → `#6009 panel: Replace it posts`; the `loadAsked` branch dropped → `#6009 panel: an unreadable brand`;
// `unsaved` not sent → `#6009 panel: the recount says`; the `dueTimer` clause of `late` dropped → `#6009 panel: an agent's brand`.
console.log("\n4d. The file's brand changed under the panel: load it or replace it (#6009)");
{
  const { page, errors } = await openPanel();
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const DLG = '[data-p3="brand-moved-dialog"]';
  const REFUSED = { type: 'apply-result', ok: false, headline: '✗ not applied', summary: 'Nothing was written.', lines: ['Nothing was written.'], brandMoved: { loadable: true } };
  const TEAM = { ...REF_LEGACY_BRAND, id: 'teammate-brand' };
  const reads = (want) => page.waitForFunction((w) => (document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? '').toLowerCase().includes(w), want, { timeout: 4000 }).then(() => true, () => false);
  const posts = (type) => page.evaluate((t) => window.__p6009.filter((m) => m.type === t), type);
  const clear = () => page.evaluate(() => { window.__p6009 = []; });
  const nudge = async () => {
    const r = page.locator(SLIDER).first(), was = await r.inputValue();
    await r.press(Number(await r.evaluate((el) => el.max)) <= Number(was) ? 'ArrowLeft' : 'ArrowRight');
    await page.waitForFunction(([sel, v]) => document.querySelector(sel)?.value !== v, [SLIDER, was], { timeout: 5000 }).catch(() => {});
    return r.inputValue();
  };
  const dueSays = async () => { await page.waitForFunction(() => window.__p6009.some((m) => m.type === 'due-request'), null, { timeout: 4000 }).catch(() => {}); return (await posts('due-request')).at(-1)?.unsaved; };
  await page.evaluate(() => { window.__p6009 = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m && !m.kind) window.__p6009.push(JSON.parse(JSON.stringify(m))); }); });
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await reads('restored-brand');
  const clean = await dueSays();
  await hooks.click(page.locator('[data-p3="tab-shape"]'));
  await hooks.need(page, SLIDER);
  const v0 = await page.locator(SLIDER).first().inputValue();
  await clear();
  const v1 = await nudge();
  const dirty = await dueSays();
  ok(clean === false && dirty === true, `#6009 panel: the recount says whether the panel holds unsaved edits (as loaded ${clean}, after an edit ${dirty})`);
  await post(page, REFUSED);
  await hooks.need(page, DLG);
  const d = await page.evaluate((sel) => { const e = document.querySelector(sel); return { modal: e.getAttribute('aria-modal'), inside: e.contains(document.activeElement), text: e.textContent, buttons: [...e.querySelectorAll('.p3-bardlg-foot button')].map((b) => b.textContent) }; }, DLG);
  ok(d.modal === 'true' && d.inside && /Nothing was written/.test(d.text) && JSON.stringify(d.buttons) === JSON.stringify(['Cancel', 'Replace it', "Load the file's brand"]),
    `#6009 panel: the refusal opens a modal choice with focus in it (${JSON.stringify(d.buttons)}, modal ${d.modal}, focus ${d.inside})`);
  await clear();
  await page.keyboard.press('Escape');
  const shut = await page.locator(DLG).count();
  ok(shut === 0 && (await posts('apply-theme')).length === 0 && (await posts('saved-input-request')).length === 0, `#6009 panel: Escape closes it and asks for nothing (${shut} open)`);
  await post(page, REFUSED);
  await hooks.click(page.locator('[data-p3="brand-moved-replace"]'));
  await page.waitForFunction(() => window.__p6009.some((m) => m.type === 'apply-theme'), null, { timeout: 4000 }).catch(() => {});
  const rep = await posts('apply-theme');
  ok(rep.length === 1 && rep[0].replace === true && !!rep[0].input && (await page.locator(DLG).count()) === 0, `#6009 panel: Replace it posts the brand on screen, marked as a replacement (${JSON.stringify(rep.map((m) => ({ replace: m.replace, id: m.input?.id })))})`);
  await post(page, REFUSED);
  await hooks.click(page.locator('[data-p3="brand-moved-load"]'));
  await page.waitForFunction(() => window.__p6009.some((m) => m.type === 'saved-input-request'), null, { timeout: 4000 }).catch(() => {});
  const asks = (await posts('saved-input-request')).length;
  await post(page, { type: 'saved-input', input: null, error: 'unreadable' });
  await page.waitForSelector(DLG, { timeout: 4000 }).catch(() => {});
  const un = await page.evaluate((sel) => [...document.querySelectorAll(`${sel} .p3-bardlg-foot button`)].map((b) => b.textContent), DLG);
  const still = await page.locator(SLIDER).first().inputValue().catch(() => null);
  const tookNone = (await posts('brand-taken')).length;
  ok(JSON.stringify(un) === JSON.stringify(['Cancel', 'Replace it']) && still === v1 && tookNone === 0, `#6009 panel: an unreadable brand loads nothing, and the choice stays without Load (${JSON.stringify(un)}, slider ${v1} → ${still}, ${tookNone} taken)`);
  if (un.length) await hooks.click(page.locator('[data-p3="brand-moved-cancel"]'));
  await post(page, { ...REFUSED, brandMoved: { loadable: false, variables: true } });
  await page.waitForSelector(DLG, { timeout: 4000 }).catch(() => {});
  const vm = await page.evaluate((sel) => ({ text: document.querySelector(sel)?.textContent ?? '', b: [...document.querySelectorAll(`${sel} .p3-bardlg-foot button`)].map((x) => x.textContent) }), DLG);
  ok(JSON.stringify(vm.b) === JSON.stringify(['Cancel', 'Replace it']) && vm.text.includes('The file may have changed') && vm.text.includes("Prism3 can't tell") && !vm.text.includes('Someone, or an undo') && !vm.text.includes("can't read"), `#6009 panel: a file the plugin can't vouch for says so, and offers no Load (${JSON.stringify(vm.b)}, "${vm.text.slice(0, 160)}")`);
  if (vm.b.length) await hooks.click(page.locator('[data-p3="brand-moved-cancel"]'));
  await post(page, REFUSED);
  await hooks.click(page.locator('[data-p3="brand-moved-load"]'));
  await post(page, { type: 'saved-input', input: TEAM, sent: 7 });
  const loaded = await reads('teammate-brand');
  const took = await posts('brand-taken');
  ok(took.length === 1 && took[0].sent === 7, `#6009 panel: once the file's brand is on screen, the host is told so (${JSON.stringify(took.map((m) => m.sent))})`);
  const undo = page.locator('[data-p3="undo-reset"]');   // Load goes through Reset, so its Undo is Reset's (#5866)
  await undo.waitFor({ timeout: 4000 }).catch(() => {});
  const offered = await undo.count();
  if (offered) await hooks.click(undo);
  const back = await reads('restored-brand');
  const off = (await posts('brand-taken')).slice(1);
  ok(off.length === 1 && off[0].sent === 7 && off[0].undone === true, `#6009 panel: Undo reset tells the host the file's brand is off the screen again (${JSON.stringify(off)})`);
  await hooks.click(page.locator('[data-p3="tab-shape"]'));
  await hooks.need(page, SLIDER);
  const v2 = await page.locator(SLIDER).first().inputValue();
  ok(asks === 1 && loaded && offered === 1 && back && v2 === v1, `#6009 panel: Load asks the host for the file's brand, shows it, and Undo brings the edits back (asked ${asks}, loaded ${loaded}, undo ${offered}, slider ${v1} → ${v2}, opened at ${v0})`);
  // An agent's brand lands within the recount's wait after an edit, which the host has not heard of. The edit stays, and
  // the strip offers the file's brand.
  const [v3] = await page.evaluate(async ([sel, m]) => {
    const r = document.querySelector(sel);
    const to = Number(r.value) >= Number(r.max) ? Number(r.min) : Number(r.max);
    r.value = String(to); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true }));
    window.postMessage({ pluginMessage: m }, '*');
    await new Promise((res) => setTimeout(res, 600));
    return [document.querySelector(sel)?.value === String(to)];
  }, [SLIDER, { type: 'restore-input', input: TEAM, sent: 8 }]);
  // #6615: the refused write above asked a question, so it leaves no card that says a failure, and this one stands alone.
  const strip = await page.evaluate(() => document.querySelector('[data-message="file-brand-held"]')?.textContent ?? '');
  ok(v3 && /Open the file's brand/.test(strip) && !(await reads('teammate-brand')) && (await posts('brand-taken')).length === 2, `#6009 panel: an agent's brand that lands on an edit the host hasn't heard of is offered, not loaded over it (edit kept ${v3}, card "${strip}")`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  // An imported brand, unedited, in a file that holds none: the person's work, so the recount calls it unsaved.
  // MUTATION: the `import` clause dropped from the recount → this arm, by name.
  const { page } = await openPanel();
  await page.evaluate(() => { window.__due6009 = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'due-request') window.__due6009.push(m.unsaved); }); });
  await post(page, { type: 'restore-input-empty' });
  await waitStart(page, true);
  await hooks.setInputFiles(page.locator('[data-p3="start-file"]'), resolve(REPO, 'packages/engine/examples/harbor.design.md'));
  await waitStart(page, false);
  await page.waitForFunction(() => window.__due6009.length > 0, null, { timeout: 5000 }).catch(() => {});
  const said = await page.evaluate(() => window.__due6009);
  ok(said.length > 0 && said.at(-1) === true, `#6009 panel: an imported brand the file doesn't hold is unsaved (${JSON.stringify(said)})`);
  await page.close();
}

// ── Start's agent card, its steps, waiting and connected (#6310; Q-AG1, 2, 4, 5, 6 A) ─────────────────────
// The link's state is the host's, so it is posted here. EXPECTED: typed words, and what the panel posts.
console.log('\nStart: set up with an AI agent (#6310)');
{
  const { page, errors } = await openPanel();
  await page.evaluate(() => { window.__sent = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'agent-link' || m?.type === 'open-agent-apps') window.__sent.push(m.type === 'agent-link' ? `link ${m.on}` : 'apps'); }); });
  const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 50)));
  const sent = async () => { await settle(); return page.evaluate(() => window.__sent.splice(0).join()); };
  const link = async (on, heard = null, standby = false) => { await post(page, { type: 'agent-link-state', state: { v: 1, on, since: on ? new Date().toISOString() : null, engineVersion: '0', build: 'x', pollMs: 1000, transports: { mailbox: on, bridge: false }, lastCommand: null, inboxError: null, fileName: 'Untitled', commands: [], session: 's', beat: null, standby, check: '4827', heard } }); await settle(); };
  const text = (k) => page.evaluate((k) => document.querySelector(`[data-p3="${k}"]`)?.textContent ?? null, k);
  const heard = (read) => ({ at: new Date().toISOString(), cmd: 'status', read });
  await post(page, { type: 'restore-input-empty' });
  await link(false);
  ok(await waitStart(page, true), '#6310 card premise: an empty file shows Start');
  ok((await text('start-agent-card'))?.startsWith('Set up with an AI agent'), `#6310 card: an empty file offers an agent, under the brand color (${await text('start-agent-card')})`);
  await hooks.click(page.locator('[data-p3="start-agent-connect"]'));
  ok((await sent()) === '' && (await page.locator('[data-p3="start-agent-steps"] > li').count()) === 3, '#6310 steps: three, and nothing is switched on by opening them');
  await hooks.click(page.locator('[data-p3="start-agent-steps"] summary'));
  await hooks.click(page.locator('[data-p3="start-agent-list"]'));
  ok((await sent()) === 'apps', '#6310 how to add it: opens Figma’s own list');
  ok((await page.locator('[data-p3="start-agent-message"]').inputValue()).includes('check number'), '#6310 message: asks the agent for the check number');
  await hooks.click(page.locator('[data-p3="start-agent-on"]'));
  ok((await sent()) === 'link true', '#6310 Turn on and copy: one press switches the link on');
  await link(true);
  ok((await text('start-agent-steps'))?.includes('Waiting for your agent') && (await text('start-agent-check')) === null, '#6310 waiting: no number until an agent has asked');
  await link(true, heard(false));
  ok((await text('start-agent-check')) === null, '#6310 asked and not read: still waiting (Q-AG4 A)');
  await link(true, heard(true));
  ok((await text('start-agent-check')) === 'Check number4827' && (await text('start-agent-connected'))?.includes('It has read Prism3’s answer.'), `#6310 connected: the check number, and that its answer was read (${await text('start-agent-connected')})`);
  await link(true, heard('bridge'));
  ok((await text('start-agent-connected'))?.includes('Prism3 answered it.'), '#6310 connected over the bridge: says answered, which is what it knows');
  await hooks.click(page.locator('[data-p3="start-agent-back"]'));
  ok((await text('start-agent-card'))?.startsWith('Your agent is connected') && (await page.locator('[data-p3="start-others"]').count()) === 1, '#6310 other ways: still there, and the card says the agent is connected');
  await hooks.click(page.locator('[data-p3="start-agent-connect"]'));
  await link(false);
  await sent();
  await link(true);
  await hooks.click(page.locator('[data-p3="start-agent-cancel"]'));
  ok((await sent()) === 'link false', '#6310 Cancel: switches the link off');
  await link(false);
  await hooks.click(page.locator('[data-p3="start-agent-back"]'));
  await hooks.click(page.locator('[data-p3="start-example"]').first());
  await waitStart(page, false);
  await hooks.click(page.locator('[data-p3="rail-start"]'));
  ok((await page.locator('[data-p3="start-agent-card"]').count()) === 0, '#6310 a brand chosen: Start is its steps, with no agent card');
  ok(errors.length === 0, `#6310 card: no console errors (${errors[0] ?? 'none'})`);
  await page.close();

  // The review of #7127: two windows, a link already on, a clipboard that refuses, and where focus and the words go.
  {
    const p = await openPanel(), q = p.page;
    const settled = () => q.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 50)));
    const say = async (on, heard = null, standby = false) => { await post(q, { type: 'agent-link-state', state: { v: 1, on, since: on ? new Date().toISOString() : null, engineVersion: '0', build: 'x', pollMs: 1000, transports: { mailbox: on && !standby, bridge: false }, lastCommand: null, inboxError: null, fileName: 'Untitled', commands: [], session: 's', beat: null, standby, check: '4827', heard } }); await settled(); };
    const at = (k) => q.evaluate((k) => document.querySelector(`[data-p3="${k}"]`)?.textContent ?? null, k);
    const focus = () => q.evaluate(() => document.activeElement?.dataset.p3 ?? document.activeElement?.tagName);
    const press = async (k) => { await q.locator(`[data-p3="${k}"]`).focus(); await q.keyboard.press('Enter'); await settled(); };
    await q.evaluate(() => { window.__clip = 0; navigator.clipboard.writeText = () => { window.__clip++; return window.__refuse ? Promise.reject(new Error('no')) : Promise.resolve(); }; document.execCommand = () => false; });
    await post(q, { type: 'restore-input-empty' });
    await say(true);
    await waitStart(q, true);
    await q.evaluate(() => { window.__line = document.querySelector('[data-p3="start-agent-said"]'); });
    await press('start-agent-connect');
    ok((await focus()) === 'start-agent-copy', `#6310 focus: Connect an agent leaves focus on the step's action (${await focus()})`);
    ok((await q.locator('[data-p3="start-agent-message"]').count()) === 1 && (await at('start-agent-copy')) === 'Copy the message' && !(await at('start-agent-steps')).includes('message copied'),
      '#6310 link already on: the message shows, with a button to copy it, and nothing says it was copied');
    await press('start-agent-copy');
    ok((await q.evaluate(() => window.__clip)) === 1 && (await at('start-agent-copy')) === 'Copy again' && (await q.locator('[data-p3="start-agent-message"]').count()) === 0, '#6310 link already on: one press copies it, and the step reads done');
    await say(true, null, true);
    ok((await at('start-agent-standby'))?.startsWith('Another Prism3 window has the agent link on') && !(await at('start-agent-steps')).includes('Waiting for your agent'), `#6310 two windows: on standby Start says which window takes the requests, and waits for nothing (${await at('start-agent-standby')})`);
    ok((await at('start-agent-said'))?.startsWith('Another Prism3 window') && (await q.evaluate(() => window.__line === document.querySelector('[data-p3="start-agent-said"]'))), '#6310 spoken: one line, there from the start, is given the words');
    await say(true, { at: new Date().toISOString(), cmd: 'status', read: true }, true);
    ok((await at('start-agent-check')) === null, '#6310 two windows: a window on standby is never connected');
    await say(false);
    await press('start-agent-on');
    await say(true);
    ok((await focus()) === 'start-agent-copy', `#6310 focus: after Turn on and copy, focus stays in the step (${await focus()})`);
    await say(true, { at: new Date().toISOString(), cmd: 'status', read: true });
    await q.locator('[data-p3="start-agent-back"]').focus();
    await q.keyboard.press('Enter');
    await settled();
    ok((await focus()) === 'start-agent-connect', `#6310 focus: Other ways to start leaves focus on the card (${await focus()})`);
    await q.evaluate(() => { window.__refuse = true; });
    await press('start-agent-connect');
    ok((await at('start-agent-connected'))?.includes('Select the message below') && (await q.locator('[data-p3="start-agent-message"]').count()) === 1, `#6310 a copy that fails from the connected card shows the message to select (${await at('start-agent-connected')})`);
    ok((await at('start-agent-said'))?.includes('Select the message below'), '#6310 spoken: the failed copy is said');
    await say(true);
    await q.locator('[data-p3="start-agent-cancel"]').focus();
    await say(true, { at: new Date().toISOString(), cmd: 'status', read: true });
    ok((await focus()) === 'start-agent-title' && (await at('start-agent-said'))?.includes('Your agent is connected'), `#6310 focus: when the wait ends, focus goes to what replaced it, and it is said (${await focus()})`);
    ok(p.errors.length === 0, `#6310 review: no console errors (${p.errors[0] ?? 'none'})`);
    await q.close();
  }
}

// ── §4d, on Start — your own write, then Undo reset to a picked brand (#7094, #6948) ─────────────────────────
// The file holds the first pick. Another is picked, Reset goes back to the file's, that one is written again, and Undo
// reset brings the pick back. The file doesn't hold it, so Start's steps can't say it does. EXPECTED: typed text.
console.log('\n4d, on Start. Your own write, then Undo reset to a picked brand (#7094)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  ok(await waitStart(page, true), '#7094 premise: an empty file shows Start');
  // The host's side of a write and of Reset: the file holds what was last applied.
  await page.evaluate(() => {
    const back = (m) => window.postMessage({ pluginMessage: m }, '*');
    let held = null;
    window.addEventListener('message', (e) => { const m = e.data?.pluginMessage;
      if (m?.type === 'apply-theme') { held = m.input; back({ type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'], added: { variables: 789, styles: 78 } }); }
      if (m?.type === 'file-setup') back({ type: 'file-setup-result', ok: true, headline: '✓ file set up', summary: 'Set up.', pages: 9 });
      if (m?.type === 'saved-input-request') back({ type: 'saved-input', input: held }); });
  });
  const examples = page.locator('[data-p3="start-example"]');
  const switcher = () => page.locator('[data-p3="brand-switcher"]').textContent();
  const start = async () => { await hooks.click(page.locator('[data-p3="rail-start"]')); await waitStart(page, true); };
  const said = () => page.locator('[data-p3="review-page"]').textContent();
  await hooks.click(examples.first());
  const first = await switcher();
  await start();
  await hooks.click(page.locator('[data-p3="start-setup"]'));
  await page.waitForFunction(() => document.querySelector('[data-p3="review-page"]')?.textContent.includes('The file has your brand'), null, { timeout: 4000 }).catch(() => {});
  // A real host also says which components the file holds: none.
  await post(page, { type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
  ok((await said()).includes('The file has your brand'), `#7094 premise: after your own write, Start says the file has your brand (${(await said()).slice(0, 80)})`);
  if (!(await examples.nth(1).isVisible())) await hooks.click(page.locator('[data-p3="start-another"]'));
  await hooks.click(examples.nth(1));
  await page.waitForTimeout(150);
  // The file holds the first, so picking another asks.
  await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
  await page.waitForTimeout(150);
  const picked = await switcher();
  await hooks.click(page.locator('[data-p3="bar-main"] > [data-p3="bar-reset"]'));
  await page.locator('[data-p3="bar-main"] > [data-p3="undo-reset"]').waitFor({ timeout: 4000 }).catch(() => {});
  ok(picked !== first && (await switcher()) === first, `#7094 premise: Reset goes back from the pick to the file's brand (${JSON.stringify([first, picked, await switcher()])})`);
  await post(page, { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'] });
  await page.waitForTimeout(150);
  await hooks.click(page.locator('[data-p3="bar-main"] > [data-p3="undo-reset"]'));
  await page.waitForTimeout(150);
  const after = await switcher();
  await start();
  const text = await said();
  ok(after === picked && !text.includes('The file has your brand') && text.includes('This file already has a Prism3 theme'),
    `#7094 Undo reset after your own write: Start doesn't say the file has the pick (${JSON.stringify([after, text.slice(0, 120)])})`);
  ok(errors.length === 0, `#7094: no console errors (${errors[0] ?? 'none'})`);
  await page.close();
}

// The ids say nothing: every brand started from a color is `untitled`, an edit keeps its brand's, and Undo load is an
// offer too. Each ends with the file holding something other than what is brought back.
{
  const open = async () => {
    const p = await openPanel(), { page } = p;
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await page.evaluate(() => {
      const back = (m) => window.postMessage({ pluginMessage: m }, '*');
      let held = null;
      window.addEventListener('message', (e) => { const m = e.data?.pluginMessage;
        if (m?.type === 'apply-theme') { held = m.input; back({ type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'], added: { variables: 789, styles: 78 } }); }
        if (m?.type === 'file-setup') back({ type: 'file-setup-result', ok: true, headline: '✓ file set up', summary: 'Set up.', pages: 9 });
        if (m?.type === 'saved-input-request') back({ type: 'saved-input', input: held }); });
    });
    return p;
  };
  const SLIDER = '[data-p3="shape-levers"] input[type="range"]:not([disabled])';
  const show = async (page, sel) => { if (!(await page.locator(sel).first().isVisible())) await hooks.click(page.locator('[data-p3="start-another"]')); };
  const start = async (page) => { await hooks.click(page.locator('[data-p3="rail-start"]')); await waitStart(page, true); };
  const replace = async (page) => { await page.waitForTimeout(150); const yes = page.locator('[data-p3="start-guard-discard"]'); if (await yes.count()) await hooks.click(yes); await page.waitForTimeout(150); };
  const color = async (page, hex) => { await show(page, '[data-p3="start-hex"]'); await hooks.fill(page.locator('[data-p3="start-hex"]'), hex); await hooks.click(page.locator('[data-p3="start-go"]')); await replace(page); };
  const setUp = async (page) => {
    await start(page);
    await hooks.click(page.locator('[data-p3="start-setup"]'));
    await page.waitForTimeout(150);
    await post(page, { type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
  };
  const bar = async (page, role) => { await hooks.click(page.locator(`[data-p3="bar-main"] > [data-p3="${role}"]`)); await page.waitForTimeout(200); };
  const write = async (page) => { await post(page, { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'] }); await page.waitForTimeout(150); };
  const check = async (p, name) => {
    await start(p.page);
    const text = await p.page.locator('[data-p3="review-page"]').textContent();
    ok(!text.includes('The file has your brand') && text.includes('This file already has a Prism3 theme'), `#7094 ${name}: Start doesn't say the file has what came back (${JSON.stringify(text.slice(0, 140))})`);
    ok(p.errors.length === 0, `#7094 ${name}: no console errors (${p.errors[0] ?? 'none'})`);
    await p.page.close();
  };
  {
    const p = await open(), { page } = p;
    await color(page, '#c02020');
    await setUp(page);
    await color(page, '#0a7d55');
    await bar(page, 'bar-reset');
    await write(page);
    await bar(page, 'undo-reset');
    await check(p, 'two color picks, which share an id');
  }
  {
    const p = await open(), { page } = p;
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await setUp(page);
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await hooks.click(page.locator('[data-p3="tab-shape"]'));
    const range = page.locator(SLIDER).first();
    await hooks.need(page, SLIDER);
    await range.press(Number(await range.evaluate((el) => el.max)) <= Number(await range.inputValue()) ? 'ArrowLeft' : 'ArrowRight');
    await page.waitForTimeout(300);
    await bar(page, 'bar-reset');
    await write(page);
    await bar(page, 'undo-reset');
    await check(p, 'an edit the file never got');
  }
  {
    const p = await open(), { page } = p;
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await setUp(page);
    await show(page, '[data-p3="start-example"]');
    await hooks.click(page.locator('[data-p3="start-example"]').nth(1));
    await replace(page);
    await write(page);
    await bar(page, 'undo-load');
    await check(p, 'Undo load after a write');
  }
}

// ── Updates opens for an agent a person began from Start's card (#6310; Q-AG3 B, Q-AG7 A) ─────────────────
// EXPECTED: typed words. The agent's messages are the host's, so they are posted here.
console.log('\nStart: Updates opens for your own agent (#6310)');
{
  const AGENT = { type: 'restore-input', input: { ...REF_LEGACY_BRAND, id: 'agent-brand' }, sent: 1 };
  const run = async (fromCard) => {
    const { page, errors } = await openPanel();
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.resolve(); });
    const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 80)));
    const send = async (...ms) => { for (const m of ms) await post(page, m); await settle(); };
    const drawer = () => page.locator('[data-p3="update-drawer"]').isVisible();
    const wrote = (cmd, id, writes = true) => [{ type: 'agent-started', id, cmd, busy: true, writes }, { type: 'agent-finished', id, cmd }];
    await send({ type: 'restore-input-empty' });
    await waitStart(page, true);
    if (fromCard) {
      await hooks.click(page.locator('[data-p3="start-agent-connect"]'));
      await hooks.click(page.locator('[data-p3="start-agent-on"]'));
      await send();
    }
    await send(...wrote('status', 'a0', false), ...wrote('add-queue', 'a1'));
    const early = await drawer();
    await send({ type: 'agent-started', id: 'a2', cmd: 'file-setup', busy: true, writes: true });
    return { page, errors, send, drawer, wrote, early, opened: await drawer() };
  };
  {
    const p = await run(true), { page } = p;
    ok(!p.early && p.opened, `#6310 your own agent: Updates opens at its first write, not at its questions or its list (${JSON.stringify([p.early, p.opened])})`);
    await p.send({ type: 'agent-finished', id: 'a2', cmd: 'file-setup' }, { type: 'agent-started', id: 'a3', cmd: 'apply-theme', busy: true, writes: true }, AGENT,
      { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'] }, { type: 'agent-finished', id: 'a3', cmd: 'apply-theme' },
      { type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
    ok((await p.drawer()) && (await page.locator('[data-p3="brand-switcher"]').textContent()).includes('agent-brand'), '#6310 your own agent: Updates stays open as the brand lands');
    const line = await page.locator('[data-p3="update-theme-agent"]').textContent().catch(() => null);
    ok(line === 'agent-brand, from your agent' && (await page.locator('[data-p3="update-theme-agent"] .p3-upd-agentdot').count()) === 1, `#6310 Q-AG7: the Theme row names the brand with its color (${line})`);
    await hooks.click(page.locator('[data-p3="update-collapse"]').first());
    await p.send();
    const folded = await p.drawer();
    await p.send(...p.wrote('build-components', 'a4'));
    ok(!folded && !(await p.drawer()), `#6310 your own agent: folded away, it stays folded for the rest (${JSON.stringify([folded, await p.drawer()])})`);
    ok(p.errors.length === 0, `#6310 Updates: no console errors (${p.errors[0] ?? 'none'})`);
    await page.close();
  }
  // The review of #7214: somebody typing, the link gone off, a second copy, an override, Open it, and an edit.
  {
    const link = (on) => ({ type: 'agent-link-state', state: { v: 1, on, since: on ? new Date().toISOString() : null, engineVersion: '0', build: 'x', pollMs: 1000, transports: { mailbox: on, bridge: false }, lastCommand: null, inboxError: null, fileName: 'Untitled', commands: [], session: 's', beat: null, standby: false, check: '4827', heard: null } });
    const open = async (options) => {
      const { page, errors } = await openPanel(undefined, options);
      await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.resolve(); });
      const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 80)));
      const send = async (...ms) => { for (const m of ms) await post(page, m); await settle(); };
      const drawer = () => page.locator('[data-p3="update-drawer"]').isVisible();
      const writes = (id) => send({ type: 'agent-started', id, cmd: 'build-components', busy: true, writes: true }, { type: 'agent-finished', id, cmd: 'build-components' });
      await send({ type: 'restore-input-empty' });
      await waitStart(page, true);
      await hooks.click(page.locator('[data-p3="start-agent-connect"]'));
      await hooks.click(page.locator('[data-p3="start-agent-on"]'));
      await send(link(true));
      const line = async () => { const l = page.locator('[data-p3="update-theme-agent"]'); return (await l.count()) ? l.textContent() : null; };
      return { page, errors, send, settle, drawer, writes, line };
    };
    const end = async (p, name) => { ok(p.errors.length === 0, `#6310 ${name}: no console errors (${p.errors[0] ?? 'none'})`); await p.page.close(); };
    {
      const p = await open(), { page } = p;
      await hooks.click(page.locator('[data-p3="start-agent-back"]'));
      await hooks.click(page.locator('[data-p3="start-example"]').first());
      await waitStart(page, false);
      await hooks.click(page.locator('[data-p3="rail-theme"]'));
      await p.writes('w1');
      ok(!(await p.drawer()), '#6310 a brand picked by hand and taken to Theme: no agent is being waited for');
      await end(p, 'picked and left');
    }
    {
      const p = await open(), { page } = p;
      await p.send(link(false), link(true));
      await p.writes('w1');
      ok(!(await p.drawer()), '#6310 the link went off: a later agent opens nothing');
      await end(p, 'link off');
    }
    {
      const p = await open(), { page } = p;
      await p.writes('w1');
      await hooks.click(page.locator('[data-p3="update-collapse"]').first());
      await p.send({ ...link(true), state: { ...link(true).state, heard: { at: new Date().toISOString(), cmd: 'status', read: true } } });
      await hooks.click(page.locator('[data-p3="start-agent-back"]'));
      await hooks.click(page.locator('[data-p3="start-agent-connect"]'));
      await p.settle();
      await p.writes('w2');
      ok(!(await p.drawer()), '#6310 Copy the setup message again: Updates opens once, not a second time');
      await end(p, 'a second copy');
    }
    {
      // A field with the keyboard: a brand the file holds, so Theme is open, and the card's message already taken.
      const p = await open(), { page } = p;
      await page.evaluate(() => { const i = document.createElement('input'); i.type = 'text'; i.id = 'p6310-field'; document.body.append(i); i.focus(); });
      await page.keyboard.type('Ab');
      await p.writes('w1');
      await page.keyboard.type('CD');
      const held = await page.evaluate(() => [document.getElementById('p6310-field').value, document.activeElement?.id]);
      ok(!(await p.drawer()) && JSON.stringify(held) === '["AbCD","p6310-field"]', `#6310 somebody typing: Updates waits, and no key is lost (${JSON.stringify(held)})`);
      await page.evaluate(() => document.getElementById('p6310-field').blur());
      await p.settle();
      ok(await p.drawer(), '#6310 somebody typing: it opens when they leave the field');
      await end(p, 'typing');
    }
    // Leaving the field by a real press: the press does its job first. Each way out a person has.
    {
      const fields = (page) => page.evaluate(() => {
        for (const id of ['p6310-field', 'p6310-next']) { const i = document.createElement('input'); i.type = 'text'; i.id = id; i.style.cssText = `position:fixed;top:0;left:${id === 'p6310-field' ? 200 : 400}px;width:180px`; document.body.append(i); }
        window.__links = [];
        window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'agent-link') window.__links.push(m.on); });
        document.getElementById('p6310-field').focus();
      });
      const waiting = async (options) => { const p = await open(options); await fields(p.page); await p.writes('w1'); return p; };
      const wait = (p) => p.page.waitForTimeout(800);
      const middle = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      for (const [how, press, options] of [
        ['a mouse press', async (page) => { await hooks.hover(page.locator('[data-p3="agent-toggle"]')); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); }],
        ['a press with no time in it', async (page) => { await hooks.hover(page.locator('[data-p3="agent-toggle"]')); await page.mouse.down(); await page.mouse.up(); }],
        ['a tap', (page) => hooks.tap(page.locator('[data-p3="agent-toggle"]')), { hasTouch: true }],
      ]) {
        const p = await waiting(options), { page } = p;
        await press(page);
        await page.waitForTimeout(100);
        const sent = await page.evaluate(() => window.__links);
        await p.send(link(false));
        await wait(p);
        ok(JSON.stringify(sent) === '[false]' && !(await p.drawer()), `#6310 leaving the field by ${how} on the Agent tile: the agent link is turned off, and Updates stays shut (${JSON.stringify(sent)}, open ${await p.drawer()})`);
        await end(p, how);
      }
      {
        const p = await waiting(), { page } = p;
        await page.evaluate(() => { const b = document.createElement('button'); b.id = 'p6310-press'; b.textContent = 'Press'; b.onclick = () => { window.__pressed = true; }; b.style.cssText = 'position:fixed;top:0;left:600px'; document.body.append(b); });
        await hooks.hover(page.locator('#p6310-press'));
        await page.mouse.down();
        await page.mouse.up();
        await wait(p);
        ok((await page.evaluate(() => window.__pressed === true)) && (await p.drawer()), '#6310 leaving the field by a press elsewhere: the button does its job, then Updates opens');
        await end(p, 'a press elsewhere');
      }
      // A second press held across the half second the first one started.
      {
        const p = await waiting(), { page } = p;
        // Left by a press on the page's title, which does nothing of its own.
        await hooks.hover(page.locator('[data-p3="review-title"]'));
        await page.mouse.down();
        await page.mouse.up();
        await page.waitForTimeout(350);
        await hooks.hover(page.locator('[data-p3="agent-toggle"]'));
        await page.mouse.down();
        await page.waitForTimeout(400);
        await page.mouse.up();
        await page.waitForTimeout(100);
        const sent = await page.evaluate(() => window.__links);
        await p.send(link(false));
        await wait(p);
        ok(JSON.stringify(sent) === '[false]' && !(await p.drawer()), `#6310 a second press within the half second: it does its job too, and Updates stays shut (${JSON.stringify(sent)}, open ${await p.drawer()})`);
        await end(p, 'a second press');
      }
      // A host that takes longer than the wait to say the link is off.
      {
        const p = await waiting(), { page } = p;
        await hooks.hover(page.locator('[data-p3="agent-toggle"]'));
        await page.mouse.down();
        await page.mouse.up();
        await page.waitForTimeout(900);
        const early = await p.drawer();
        await p.send(link(false));
        ok(!early && !(await p.drawer()), `#6310 a slow host: the press that turned the link off is remembered, so Updates doesn't open while the host answers (${JSON.stringify([early, await p.drawer()])})`);
        await end(p, 'a slow host');
      }
      // Opened by hand with the press that left the field, and folded: it isn't opened again.
      {
        const p = await waiting(), { page } = p;
        await hooks.hover(page.locator('[data-p3="update-file"]'));
        await page.mouse.down();
        await page.mouse.up();
        await page.waitForTimeout(100);
        const byHand = await p.drawer();
        await hooks.click(page.locator('[data-p3="update-collapse"]').first());
        await wait(p);
        ok(byHand && !(await p.drawer()), `#6310 opened by hand as the field is left, then folded: it isn't opened again (${JSON.stringify([byHand, await p.drawer()])})`);
        await end(p, 'opened by hand');
      }
      {
        const p = await waiting(), { page } = p;
        await page.keyboard.press('Tab');
        await wait(p);
        const between = await p.drawer();
        await page.keyboard.press('Tab');
        await wait(p);
        ok(!between && (await p.drawer()), `#6310 by keyboard: from one field to the next it waits, and Tab out opens it (${JSON.stringify([between, await p.drawer()])})`);
        await end(p, 'Tab');
      }
      {
        const p = await waiting(), { page } = p;
        await p.send(link(false));
        await page.evaluate(() => document.getElementById('p6310-field').blur());
        await wait(p);
        ok(!(await p.drawer()), '#6310 the link went off while somebody typed: leaving the field opens nothing');
        await end(p, 'off while typing');
      }
    }
    {
      const AGENT = (sent, id = 'agent-brand') => ({ type: 'restore-input', input: { ...REF_LEGACY_BRAND, id }, sent });
      const { page, errors } = await openPanel();
      const p = { page, errors };
      const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 80)));
      // Each brand is counted before the next arrives, as a host's answer would be (#6009).
      const send = async (...ms) => { for (const m of ms) await post(page, m); await page.waitForTimeout(900); await settle(); };
      const line = async () => { const l = page.locator('[data-p3="update-theme-agent"]'); return (await l.count()) ? l.textContent() : null; };
      await send({ type: 'restore-input', input: REF_LEGACY_BRAND });
      await waitStart(page, false);
      await hooks.click(page.locator('[data-p3="update-file"]'));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      await send(AGENT(1, REF_LEGACY_BRAND.id));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      ok((await line()) === null, `#6310 your own brand sent back after a color change: the row names no agent (${await line()})`);
      await send(AGENT(2));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      ok((await line()) === 'agent-brand, from your agent', `#6310 an agent's brand: the row names it (${await line()})`);
      await send(AGENT(3));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      ok((await line()) === 'agent-brand, from your agent', `#6310 the agent's brand sent again: still named (${await line()})`);
      await hooks.click(page.locator('[data-p3="update-collapse"]').first());
      await hooks.click(page.locator('[data-p3="rail-theme"]'));
      await hooks.click(page.locator('[data-p3="tab-shape"]'));
      const range = page.locator('[data-p3="shape-levers"] input[type="range"]:not([disabled])').first();
      await range.press(Number(await range.evaluate((el) => el.max)) <= Number(await range.inputValue()) ? 'ArrowLeft' : 'ArrowRight');
      await page.waitForTimeout(300);
      await hooks.click(page.locator('[data-p3="update-file"]'));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      const drawn = ((await page.locator('[data-p3="update-drawer"]').textContent()) ?? '').includes('Variables and styles');
      ok(drawn && (await line()) === null, `#6310 an edit since: the Theme row is drawn and names no agent (${drawn}, ${await line()})`);
      await end(p, 'the line');
    }
    // A brand of the person's own, sent back while an edit is still being counted, waits on a card. No agent wrote it.
    {
      const { page, errors } = await openPanel();
      const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 80)));
      const send = async (...ms) => { for (const m of ms) await post(page, m); await settle(); };
      await send({ type: 'restore-input', input: REF_LEGACY_BRAND });
      await waitStart(page, false);
      await hooks.click(page.locator('[data-p3="rail-theme"]'));
      await hooks.click(page.locator('[data-p3="tab-shape"]'));
      const range = page.locator('[data-p3="shape-levers"] input[type="range"]:not([disabled])').first();
      await range.press(Number(await range.evaluate((el) => el.max)) <= Number(await range.inputValue()) ? 'ArrowLeft' : 'ArrowRight');
      await send({ type: 'restore-input', input: REF_LEGACY_BRAND, sent: 1 });
      const held = await page.locator('[data-p3="error-fix"]').count();
      await hooks.click(page.locator('[data-p3="error-fix"]'));
      await settle();
      const yes = page.locator('[data-p3="overwrite-replace"]');
      if (await yes.count()) await hooks.click(yes);
      await page.waitForTimeout(900);
      await hooks.click(page.locator('[data-p3="update-file"]'));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      const drawn = ((await page.locator('[data-p3="update-drawer"]').textContent()) ?? '').includes('Variables and styles');
      const named = await page.locator('[data-p3="update-theme-agent"]').count();
      ok(held === 1 && drawn && named === 0, `#6310 your own brand held on a card, then opened: the row names no agent (card ${held}, row ${drawn}, named ${named})`);
      await end({ page, errors }, 'held, own');
    }
    {
      const { page, errors } = await openPanel();
      const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 80)));
      const send = async (...ms) => { for (const m of ms) await post(page, m); await settle(); };
      await send({ type: 'restore-input-empty' });
      await waitStart(page, true);
      await hooks.fill(page.locator('[data-p3="start-hex"]'), '#12ab34');
      await send({ type: 'agent-started', id: 'a1', cmd: 'apply-theme', busy: true, writes: true }, { type: 'restore-input', input: { ...REF_LEGACY_BRAND, id: 'agent-brand' }, sent: 1 },
        { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'] }, { type: 'agent-finished', id: 'a1', cmd: 'apply-theme' });
      await hooks.click(page.locator('[data-p3="agent-brand-open"]'));
      await settle();
      await hooks.click(page.locator('[data-p3="update-file"]'));
      await send({ type: 'file-sets', present: [], setUp: true, due: {}, queued: [] });
      const line = (await page.locator('[data-p3="update-theme-agent"]').count()) ? await page.locator('[data-p3="update-theme-agent"]').textContent() : null;
      ok(line === 'agent-brand, from your agent', `#6310 opened with Open it: the row names the agent's brand (${line})`);
      await end({ page, errors }, 'Open it');
    }
  }
  {
    const p = await run(false);
    ok(!p.opened, '#6310 any other agent: Updates stays as it was');
    ok(p.errors.length === 0, `#6310 any other agent: no console errors (${p.errors[0] ?? 'none'})`);
    await p.page.close();
  }
}

// ── §4d, on Start — an agent sets up the file while Start shows (#6009, #6310) ───────────────────────────
// The owner's answers: Q-ST1 A (2026-12-23), the agent's brand opens by itself on Theme and a card says so, unless the person
// has typed on Start: then they stay, and the card has Open it. Q-ST2 A, while the agent's command runs Start says so and its
// choices wait, however the command ends. #6614 (owner B, 2026-12-26): a brand picked on Start and not in the file is replaced,
// the card says so, and there is a way back. EXPECTED: typed brands and text.
// Mutations that fail here BY NAME: `agentNote` never set → `#6310 Start untouched: the card says`; `typedOnStart` always
// false → `#6310 something typed: stays`; `pickedOnStart` always false → `#6614 an example picked: the card says`;
// `waitingBrand` null → `#6310 something typed: Theme isn't held`; `startAgentWorks` never called → `#6310 while it works`;
// it called with true only → every `#6310 … choices are back`; `postBrandTaken(resetSent, true)` dropped → `#6614 … the host is told`.
console.log('\n4d, on Start. An agent sets up the file while Start shows (#6009, #6310)');
{
  const AGENT = (id = 'agent-brand', sent = 1) => ({ type: 'restore-input', input: { ...REF_LEGACY_BRAND, id }, sent });
  const started = (cmd, id = 'a1') => ({ type: 'agent-started', id, cmd, busy: true });
  const finished = (cmd, id = 'a1') => ({ type: 'agent-finished', id, cmd });
  // A successful write, in the order the host posts it (`main.ts` `applyTheme`): the brand, then the write's own result, between
  // the command's start and end. The result is what a panel that hears only the brand never gets.
  const APPLIED = { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'] };
  const agentWrites = async (page, msg, id = `w${msg.sent}`) => { for (const m of [started('apply-theme', id), msg, APPLIED, finished('apply-theme', id)]) await post(page, m); };
  const LINE = 'Your agent set up this file with agent-brand.', WORKS = 'Your agent is setting up this file. You can choose here when it’s done.';
  const look = (page) => page.evaluate(() => { const q = (k) => document.querySelector(`[data-p3="${k}"]`), seen = (n) => !!n && n.getClientRects().length > 0; const card = q('message-title')?.closest('.p3-msgcard-text') ?? null;
    return { start: seen(q('review-page')), brand: q('brand-switcher')?.textContent ?? null, place: q('frame')?.dataset.place, taken: window.__p6310, card: seen(card) ? card.querySelector('[data-p3="message-title"]').textContent : null, said: q('message-status')?.textContent ?? null,
      strip: seen(q('error-bar')) && !q('error-bar').hidden ? q('error-bar').textContent : null, acts: seen(card) ? [...card.querySelectorAll('button')].map((b) => b.textContent) : [], agent: q('start-agent')?.textContent ?? null, held: q('start-example')?.getAttribute('aria-disabled') ?? null, theme: q('rail-theme')?.getAttribute('aria-disabled') ?? null, focus: document.activeElement?.getAttribute('data-p3') ?? document.activeElement?.tagName }; });
  const onStart = async () => {
    const { page, errors } = await openPanel();
    await page.evaluate(() => { window.__p6310 = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'brand-taken') window.__p6310.push(m.sent); }); });
    await post(page, { type: 'restore-input-empty' });
    ok(await waitStart(page, true), '#6310 premise: an empty file shows Start');
    return { page, errors };
  };
  const settled = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const done = async (p, name) => { ok(p.errors.length === 0, `#6310 ${name}: no console errors (${p.errors[0] ?? 'none'})`); await p.page.close(); };
  {
    const p = await onStart(), { page } = p;
    await page.locator('[data-p3="start-example"]').first().focus();
    await post(page, started('file-setup')); await post(page, finished('file-setup'));
    await agentWrites(page, AGENT(), 'a2');
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    const a = await look(page);
    ok(!a.start && a.brand === 'agent-brand' && a.place === 'color-palettes' && JSON.stringify(a.taken) === '[1]', `#6310 Start untouched: the agent's brand opens on Theme by itself, and the host is told (${JSON.stringify(a)})`);
    ok(a.card === LINE && a.said === `Info: ${LINE}` && JSON.stringify(a.acts) === '["Dismiss"]', `#6310 Start untouched: the card says the agent did it, to a screen reader too (${JSON.stringify([a.card, a.said, a.acts])})`);
    ok(a.focus === 'color-sub-palettes', `#6310 Start untouched: focus that was on Start goes to the page that opened, never to nothing (${a.focus})`);
    await hooks.click(page.locator('[data-p3="message-dismiss"]'));
    const b = await look(page);
    ok(b.card === null, `#6310 Start untouched: Dismiss puts the card away (${JSON.stringify([b.card, b.focus])})`);
    // The owner's bar: an open panel shows an agent's brand live, from any page, with nothing reopened.
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    await agentWrites(page, AGENT('agent-second', 2));
    await page.waitForFunction(() => window.__p6310.length > 1, null, { timeout: 4000 }).catch(() => {});
    const c = await look(page);
    ok(c.brand === 'agent-second' && c.card === null, `#6310 a second brand from Components: it is on screen, with nothing reopened (${JSON.stringify([c.brand, c.card])})`);
    for (const [where, id, sent, set] of [
      ['from Theme', 'agent-third', 3, () => hooks.click(page.locator('[data-p3="rail-theme"]'))],
      ['minimized', 'agent-fourth', 4, () => post(page, { type: 'ui-minimized', minimized: true })],
    ]) {
      await set();
      await agentWrites(page, AGENT(id, sent));
      await page.waitForFunction((n) => window.__p6310.length >= n, sent, { timeout: 4000 }).catch(() => {});
      if (where === 'minimized') await post(page, { type: 'ui-minimized', minimized: false });
      const d = await look(page);
      ok(d.brand === id && d.taken.at(-1) === sent, `#6310 another brand ${where}: it is on screen, with nothing reopened (${JSON.stringify([d.brand, d.taken])})`);
    }
    await done(p, 'Start untouched');
  }
  {
    const name = 'something typed';
    const p = await onStart(), { page } = p;
    await openPaste(hooks, page);
    await hooks.fill(page.locator('[data-p3="start-hex"]'), '#12ab34');
    await hooks.fill(page.locator('[data-p3="start-paste"]'), 'half a brief');
    const was = await look(page);
    await agentWrites(page, AGENT());
    await settled(page);
    const a = await look(page);
    ok(a.brand === was.brand && a.start && a.focus === was.focus && a.taken.length === 0, `#6310 ${name}: stays, with focus where it was (${JSON.stringify([was.brand, was.focus, a])})`);
    ok(a.card === LINE && JSON.stringify(a.acts) === '["Open it","Dismiss"]' && a.strip === null, `#6310 ${name}: the card has Open it, and nothing else says a brand is held (${JSON.stringify([a.card, a.acts])})`);
    // Q-SA1 B: past the ten seconds an Info card has, the two with a button are still there.
    await page.waitForTimeout(11000);
    ok((await look(page)).card === LINE, `#6310 ${name}: the card with Open it stays past ten seconds (${JSON.stringify((await look(page)).card)})`);
    const kept = async () => { await openPaste(hooks, page); return [await page.locator('[data-p3="start-hex"]').inputValue(), await page.locator('[data-p3="start-paste"]').inputValue()]; };
    ok(JSON.stringify(await kept()) === '["#12ab34","half a brief"]', `#6310 ${name}: what was typed is still there (${JSON.stringify(await kept())})`);
    ok(a.theme !== 'true', `#6310 ${name}: Theme isn't held once the file has a brand (${a.theme})`);
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    const t = await look(page);
    ok(!t.start && t.brand === 'agent-brand' && t.card === null, `#6310 ${name}: Theme opens the agent's brand (${JSON.stringify(t)})`);
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await waitStart(page, true);
    ok(JSON.stringify(await kept()) === '["#12ab34","half a brief"]', `#6310 ${name}: and Start still holds it after (${JSON.stringify(await kept())})`);
    await done(p, name);
  }
  {
    const p = await onStart(), { page } = p;
    await hooks.fill(page.locator('[data-p3="start-hex"]'), '#12ab34');
    await agentWrites(page, AGENT());
    await settled(page);
    await hooks.click(page.locator('[data-p3="agent-brand-open"]'));
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    const t = await look(page);
    ok(t.brand === 'agent-brand' && t.card === null && t.focus !== 'BODY', `#6310 a color typed: Open it opens the agent's brand, and focus is not lost (${JSON.stringify(t)})`);
    await done(p, 'a color typed');
  }
  {
    const p = await onStart(), { page } = p;
    await page.evaluate(() => { window.__undone = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'brand-taken' && m.undone) window.__undone.push(m.sent); }); });
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await waitStart(page, false);
    const picked = (await look(page)).brand;
    // #6948 with #6310: a picked brand stays on Start's steps, so an agent's command finds them there, and they wait too.
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await hooks.need(page, '[data-p3="start-setup"]');
    const setup = () => page.evaluate(() => { const b = document.querySelector('[data-p3="start-setup"]'); return [document.querySelector('[data-p3="start-agent"]')?.textContent ?? null, !!b && (b.disabled || b.getAttribute('aria-disabled') === 'true')]; });
    await post(page, started('file-setup', 'h1'));
    await settled(page);
    const during = await setup();
    await post(page, finished('file-setup', 'h1'));
    await settled(page);
    const after = await setup();
    ok(during[0] === WORKS && during[1] === true && after[0] === '' && after[1] === false, `#6310 on the steps, while an agent works: Start says so and Set up this file waits, then comes back (${JSON.stringify([during, after])})`);
    await agentWrites(page, AGENT());
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    const a = await look(page);
    const body = () => page.locator('[data-p3="message-body"]').textContent().catch(() => null);
    ok(a.brand === 'agent-brand' && a.card === `Your agent’s brand replaced ${picked}` && (await body()) === `This file now has agent-brand. You had picked ${picked} here and not added it to the file.` && JSON.stringify(a.acts) === JSON.stringify([`Bring ${picked} back`, 'Dismiss']),
      `#6614 an example picked: the card says the agent's brand replaced it, with a way back (${JSON.stringify([a.brand, a.card, await body(), a.acts])})`);
    await page.waitForTimeout(11000);
    ok((await look(page)).card === `Your agent’s brand replaced ${picked}`, `#6614 an example picked: the card with Bring back stays past ten seconds (${JSON.stringify((await look(page)).card)})`);
    await agentWrites(page, AGENT('agent-second', 2));
    await page.waitForFunction(() => window.__p6310.length > 1, null, { timeout: 4000 }).catch(() => {});
    const b = await look(page);
    ok(b.brand === 'agent-second' && b.card === `Your agent’s brand replaced ${picked}`, `#6614 a second agent brand, untouched: the pick is still offered (${JSON.stringify([b.brand, b.card])})`);
    await hooks.click(page.locator('[data-p3="agent-brand-back"]'));
    await settled(page);
    const c = await look(page);
    const undone = await page.evaluate(() => window.__undone);
    ok(c.brand === picked && c.card === null && c.focus !== 'BODY', `#6614 Bring it back: the pick is on screen again, the card is gone, and focus is not lost (${JSON.stringify([c.brand, c.card, c.focus])})`);
    ok(JSON.stringify(undone) === '[2]', `#6614 Bring it back: the host is told the file's brand is off the screen, so Update file asks first (${JSON.stringify(undone)})`);
    await done(p, 'an example picked');
  }
  {
    const p = await onStart(), { page } = p;
    await hooks.fill(page.locator('[data-p3="start-hex"]'), '#12ab34');
    await hooks.fill(page.locator('[data-p3="start-hex"]'), '');
    await agentWrites(page, AGENT());
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    const t = await look(page);
    ok(!t.start && t.brand === 'agent-brand', `#6310 a color typed and cleared: nothing is held, so the agent's brand opens (${JSON.stringify([t.start, t.brand])})`);
    await done(p, 'a color cleared');
  }
  {
    // A brand the file held before the agent wrote was nobody's pick, so nothing is said to have been replaced.
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await agentWrites(page, AGENT());
    await page.waitForFunction(() => document.querySelector('[data-p3="brand-switcher"]')?.textContent.includes('agent-brand'), null, { timeout: 4000 }).catch(() => {});
    const cards = await page.locator('[data-p3="message-title"]').allTextContents();
    ok(!cards.some((t) => /agent/i.test(t)) && errors.length === 0, `#6614 a file's own brand: an agent's next one says nothing of a pick (${JSON.stringify(cards)})`);
    await page.close();
  }
  // Where #6310 meets #6948: the file holds the agent's brand, set up and applied, so once the pick is back Start's steps can't
  // say the file has it. Each way back: the card's button, and the bar's Undo reset.
  for (const [way, hook] of [['Bring back', 'agent-brand-back'], ['Undo reset', 'undo-reset']]) {
    const p = await onStart(), { page } = p;
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await waitStart(page, false);
    const picked = (await look(page)).brand;
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await hooks.need(page, '[data-p3="start-setup"]');
    for (const m of [started('file-setup', 's1'), { type: 'file-setup-result', ok: true, headline: '✓ file set up', summary: 'Set up.', pages: 9 }, finished('file-setup', 's1'),
      started('apply-theme', 's2'), AGENT(), { ...APPLIED, added: { variables: 789, styles: 78 } }, finished('apply-theme', 's2')]) await post(page, m);
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    await hooks.click(page.locator(`[data-p3="${hook}"]`));
    await settled(page);
    const brand = (await look(page)).brand;
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await waitStart(page, true);
    const said = await page.locator('[data-p3="review-page"]').textContent();
    ok(brand === picked && !said.includes('The file has your brand') && said.includes('This file already has a Prism3 theme'),
      `#6614 ${way}: Start doesn't say the file has the pick (${JSON.stringify([brand, said.slice(0, 160)])})`);
    await done(p, way);
  }
  // The pick was made while the file's brand couldn't be opened. The agent has written a good one since, so bringing the
  // pick back doesn't say the file's can't be.
  {
    const { page, errors } = await openPanel();
    await page.evaluate(() => { window.__p6310 = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type === 'brand-taken') window.__p6310.push(m.sent); }); });
    await post(page, { type: 'restore-input-error', message: 'bad JSON' });
    await settled(page);
    const titles = () => page.locator('[data-p3="message-title"]').allTextContents();
    const cant = async () => (await titles()).some((t) => t.replace(/\u2019/g, "'") === "This file's brand couldn't be opened");
    const before = await cant();
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
    await settled(page);
    const picked = (await look(page)).brand;
    await agentWrites(page, AGENT());
    await page.waitForFunction(() => window.__p6310.length > 0, null, { timeout: 4000 }).catch(() => {});
    await hooks.click(page.locator('[data-p3="agent-brand-back"]'));
    await settled(page);
    const after = await look(page);
    ok(before && after.brand === picked && !(await cant()), `#6614 Bring back after a file brand that didn't open: nothing says it still can't (${JSON.stringify([before, after.brand, await titles()])})`);
    await done({ page, errors }, 'a failed file brand');
  }
  // Q-ST2 A. A command ends in one message whatever ended it (`agent-dispatch.ts`, a `finally`), so each case is what the host
  // posts then: nothing more when it failed before a verdict, a refusal's verdict, and the end alone when it was stopped or the link went.
  for (const [name, cmd, ends] of [
    ['the run fails', 'apply-theme', [{ type: 'apply-result', ok: false, headline: '✗ not applied', summary: 'It failed.', lines: ['It failed.'] }]],
    ['the run is stopped', 'build-components', []],
    ['the link drops', 'file-setup', [{ type: 'agent-link-state', state: { v: 1, on: false, since: null, engineVersion: '0', build: 'x', pollMs: 1000, transports: { mailbox: false, bridge: false }, lastCommand: null, inboxError: null, fileName: null } }]],
  ]) {
    const p = await onStart(), { page } = p;
    await hooks.fill(page.locator('[data-p3="start-hex"]'), '#12ab34');
    await page.locator('[data-p3="start-example"]').first().focus();
    await post(page, started(cmd));
    await settled(page);
    const a = await look(page);
    ok(a.agent === WORKS && a.held === 'true' && a.focus === 'start-example', `#6310 while it works (${name}): Start says so, its choices wait, and focus stays (${JSON.stringify([a.agent, a.held, a.focus])})`);
    await page.keyboard.press('Enter');
    await page.locator('[data-p3="start-example"]').first().evaluate((n) => n.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
    await settled(page);
    const pressed = await look(page);
    ok(pressed.start && !(await page.locator('[data-p3="start-guard"]').count()), `#6310 while it works (${name}): a press on a choice does nothing (${JSON.stringify([pressed.start, pressed.brand])})`);
    for (const m of ends) await post(page, m);
    await post(page, finished(cmd));
    await settled(page);
    const b = await look(page);
    ok(b.start && b.agent === '' && b.held === null && b.focus === 'start-example' && (await page.locator('[data-p3="start-hex"]').inputValue()) === '#12ab34', `#6310 ${name}: the choices are back, with what was typed (${JSON.stringify([b.agent, b.held, b.focus])})`);
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    ok(await waitStart(page, false), `#6310 ${name}: a choice works again`);
    await done(p, name);
  }
  {
    const p = await onStart(), { page } = p;
    await post(page, started('set-text'));
    await settled(page);
    const a = await look(page);
    ok(a.agent === '' && a.held === null, `#6310 a layer edit isn't setting up the file, so Start's choices stay (${JSON.stringify([a.agent, a.held])})`);
    await done(p, 'a layer edit');
  }
}


// ── §4d, with Updates — the brand that arrives is the one Updates runs, and nothing runs before it (#6009, #6646) ──────
// With no brand chosen, Updates runs nothing (#6646); a brand an agent writes then loads, is told to the host as taken, and
// is what Update file posts. EXPECTED: typed brands and message types, read from what the panel posts.
// Mutations that fail here BY NAME: `noBrand()` dropped from `runApply` and `run`, and the Queue drawn without it → `#6009+#6646
// Updates open`, `typed` and `refused`; `postBrandTaken` dropped from the restore → `#6009+#6646
// Updates closed`; `heldRestore` loaded at once (`late` false) → `#6009+#6646 late`.
console.log('\n4d, with Updates. A brand arrives while Updates is open or closed (#6009, #6646)');
{
  const AGENT = { type: 'restore-input', input: { ...REF_LEGACY_BRAND, id: 'agent-brand' }, sent: 1 };
  const WRITES = ['apply-theme', 'file-setup', 'update-sets', 'build-components', 'style-guide', 'draw-specs'];
  // The file is not set up until the brand arrives, so a Queue drawn without one has something ticked to run.
  const FILE = { type: 'file-sets', present: [], setUp: false };
  const boot = async (setUp = false, more = {}) => {
    const { page, errors } = await openPanel();
    await page.evaluate((file) => { window.__p = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (!m?.type) return; if (m.type === 'restore-input' && !file.bare) file.setUp = true; window.__p.push(JSON.parse(JSON.stringify(m)));
      if (m.type === 'file-sets-request') window.postMessage({ pluginMessage: { ...file, seq: m.seq } }, '*'); }); }, { ...FILE, setUp, ...more });
    return { page, errors };
  };
  const got = (page, types) => page.evaluate((t) => window.__p.filter((m) => t.includes(m.type)), types);
  const till = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 5000 }).then(() => true, () => false);
  const openUpdates = async (page) => { await hooks.click(page.locator('[data-p3="update-file"]')); await hooks.need(page, '[data-p3="update-drawer"]'); };
  /** Nothing to run: no Update file to press, and the keys that could press one post no write. */
  const idle = async (page) => {
    await page.waitForTimeout(150);
    const go = await page.locator('[data-p3="update-go"]:not([disabled])').count();
    if (go) await hooks.click(page.locator('[data-p3="update-go"]'));
    else for (const k of ['Enter', 'Control+Enter']) await page.keyboard.press(k);
    return go === 0 && (await got(page, WRITES)).length === 0;
  };
  const lists = (page) => till(page, () => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'));
  const taken = async (page) => JSON.stringify((await got(page, ['brand-taken'])).map((m) => m.sent));
  const onScreen = (page, id) => till(page, (w) => document.querySelector('[data-p3="brand-switcher"]')?.textContent === w, id);
  /** Update file pressed with Theme in the Queue: the brand it posts, and whether it was marked as a replacement. */
  const runs = async (page) => {
    if (!(await page.locator('[data-p3="update-row-theme"]').count())) { await hooks.click(page.locator('[data-key="add-item=theme"]')); await hooks.need(page, '[data-p3="update-row-theme"]'); }
    await hooks.click(page.locator('[data-p3="update-go"]'));
    await till(page, () => window.__p.some((m) => m.type === 'apply-theme'));
    return JSON.stringify((await got(page, ['apply-theme'])).map((m) => [m.input?.id, m.replace ?? false]));
  };
  {
    // #6804: Update file's run stopped at Theme on the question. "Replace it" goes on with the rest of what was ticked, and the
    // run says what happened. Mutations: `goOnReplacing` left out of `replace` → `#6804 Replace it`; Cancel or Load keeping the
    // run (`runAsked`) → `#6804 Cancel`.
    const { page, errors } = await boot(false, { queued: ['button', 'badge'], due: {}, bare: true });
    const DLG = '[data-p3="brand-moved-dialog"]';
    const ASKED = { type: 'apply-result', ok: false, headline: '✗ not applied', summary: 'Nothing was written.', lines: ['Nothing was written.'], brandMoved: { loadable: false, variables: true } };
    const texts = () => page.evaluate(() => document.querySelector('[data-p3="update-drawer"]')?.innerText ?? '');
    const order = async () => (await got(page, WRITES)).map((m) => `${m.type}${m.replace ? ' over' : ''}`);
    const wait = (n) => till(page, ([t, k]) => window.__p.filter((m) => t.includes(m.type)).length >= k, [WRITES, n]);
    const forget = () => page.evaluate(() => { window.__p = []; });
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await openUpdates(page);
    await lists(page);
    if (!(await page.locator('[data-p3="update-row-theme"]').count())) { await hooks.click(page.locator('[data-key="add-item=theme"]')); await hooks.need(page, '[data-p3="update-row-theme"]'); }
    await hooks.click(page.locator('[data-p3="update-go"]'));
    await wait(1);
    await post(page, { type: 'file-setup-result', ok: true, headline: '✓ set up', summary: 'Set up.', lines: ['Set up.'] });
    await wait(2);
    await post(page, ASKED);
    await hooks.need(page, DLG);
    const stopped = await texts();
    await hooks.click(page.locator('[data-p3="brand-moved-replace"]'));
    await wait(3);
    const going = await texts();
    await post(page, { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'], modes: 'written' });
    for (const n of [4, 5]) { await wait(n); await post(page, { type: 'component-result', ok: true, headline: '✓ built', summary: 'Built.', lines: ['Built.'], def: n === 4 ? 'button' : 'badge' }); }
    // Then the cover, checked first, as in every run after Set up file.
    await till(page, () => window.__p.some((m) => m.type === 'update-check-request'));
    await post(page, { type: 'update-check', previewHash: 'H', missing: [], refused: [], sets: [] });
    await wait(6);
    await post(page, { type: 'component-update-result', ok: true, headline: '✓ updated', summary: 'Updated.', lines: ['Updated.'] });
    const over = await till(page, () => !!document.querySelector('[data-p3="update-receipt"]') || /took/.test(document.querySelector('[data-p3="update-drawer"]')?.innerText ?? ''));
    const ended = await texts(), did = await order();
    ok(/1 of \d done/.test(stopped) && /Waiting for your answer/.test(stopped) && /Theme\nVariables and styles\nWaiting/.test(stopped) && !/Failed/.test(stopped) && /1 of \d done/.test(going) && !/Not run/.test(going)
      && JSON.stringify(did) === JSON.stringify(['file-setup', 'apply-theme', 'apply-theme over', 'build-components', 'build-components', 'update-sets']),
    `#6804 Replace it: the run goes on from Theme with the sets that were ticked, and Set up isn't run again (${JSON.stringify(did)}, ${JSON.stringify(going.slice(0, 160))})`);
    ok(over && /(\d) of \1 done/.test(ended) && !/Failed|Not run|not applied|Stopped/.test(ended), `#6804 Replace it, the result: every step reads as done, and Theme is not said to have failed (${JSON.stringify(ended.slice(0, 300))})`);
    await hooks.click(page.locator('[data-p3="update-receipt-done"]'));
    await lists(page);
    const queue = await texts();
    ok(!/not applied|last update stopped/i.test(queue), `#6804 Replace it, after Done: nothing says "not applied" of a theme that was written (${JSON.stringify(queue.slice(0, 200))})`);
    // Cancel ends it there: nothing is posted, and what a later Theme writes on its own is no failed one either.
    await forget();
    if (!(await page.locator('[data-p3="update-row-theme"]').count())) { await hooks.click(page.locator('[data-key="add-item=theme"]')); await hooks.need(page, '[data-p3="update-row-theme"]'); }
    await hooks.click(page.locator('[data-p3="update-go"]'));
    await wait(1);
    await post(page, { type: 'file-setup-result', ok: true, headline: '✓ set up', summary: 'Set up.', lines: ['Set up.'] });
    await wait(2);
    await post(page, ASKED);
    await hooks.click(page.locator('[data-p3="brand-moved-cancel"]'));
    await page.waitForTimeout(150);
    const after = await order(), receipt = await texts();
    await hooks.click(page.locator('[data-p3="update-receipt-done"]'));
    const said = await texts();
    await post(page, ASKED);   // asked with no run out, as after a collision's choice: Replace is Theme alone
    await hooks.click(page.locator('[data-p3="brand-moved-replace"]'));
    await till(page, () => window.__p.some((m) => m.type === 'apply-theme' && m.replace));
    await post(page, { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'Applied.', lines: ['Applied.'], modes: 'written' });
    await page.waitForTimeout(150);
    const alone = await order(), then = await texts();
    ok(after.filter((x) => /apply-theme|build/.test(x)).join() === 'apply-theme' && /Waiting for your answer/.test(receipt) && !/Failed|Stopped at/.test(receipt) && !/last update stopped/i.test(said), `#6804 Cancel: the run stays, waiting for the person, and nothing says it failed (${JSON.stringify(after)}, ${JSON.stringify(said.slice(0, 200))})`);
    ok(alone.filter((x) => /apply-theme|build/.test(x)).join() === 'apply-theme,apply-theme over' && !/not applied|last update stopped/i.test(then), `#6804 Cancel, then a Theme written on its own: the old run isn't taken up, and nothing says "not applied" (${JSON.stringify(alone)}, ${JSON.stringify(then.slice(0, 200))})`);
    ok(errors.length === 0, `no console errors (${errors[0] ?? 'none'})`);
    await page.close();
  }
  // #6739 (Q6): on Start in an empty file no brand of theirs is on screen, so the line says only that the file has one.
  {
    const { page, errors } = await boot();
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await post(page, { type: 'file-brand', moved: true, loadable: true });
    const line = await till(page, () => !!document.querySelector('[data-p3="file-brand-load"]'));
    const said = await page.evaluate(() => document.querySelector('[data-p3="error-bar"] .p3-errstrip-text')?.textContent ?? null);
    ok(line && said === 'This file has a brand now.', `#6739 first brand: with no brand chosen, the line says the file has one (${JSON.stringify(said)})`);
    ok(errors.length === 0, `no console errors (${errors[0] ?? 'none'})`);
    await page.close();
  }
  for (const open of [true, false]) {
    const { page, errors } = await boot();
    await post(page, { type: 'restore-input-empty' });
    const start = await waitStart(page, true);
    if (open) await openUpdates(page);
    const still = await idle(page);
    await post(page, AGENT);
    const shown = await onScreen(page, 'agent-brand');
    if (!open) await openUpdates(page);
    const listed = await lists(page);
    const told = await taken(page);
    const ran = listed ? await runs(page) : 'nothing listed';
    ok(start && still && shown && listed && told === '[1]' && ran === '[["agent-brand",false]]',
      `#6009+#6646 Updates ${open ? 'open' : 'closed'}: on Start nothing runs, and the agent's brand that arrives is shown, told as taken and what Update file posts (idle ${still}, shown ${shown}, lists ${listed}, taken ${told}, posted ${ran})`);
    ok(errors.length === 0, `no console errors (${errors[0] ?? 'none'})`);
    await page.close();
  }
  {
    // A whole brand typed into Start's paste field and left there: it is not the panel's brand until it is used.
    const typed = readFileSync(resolve(REPO, 'packages/engine/examples/harbor.design.md'), 'utf8');
    const { page } = await boot();
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await openPaste(hooks, page);
    await hooks.fill(page.locator('[data-p3="start-paste"]'), typed);
    await openUpdates(page);
    const chooses = await page.locator('[data-p3="update-choose-brand"]').count();
    const still = await idle(page);
    await post(page, AGENT);
    const held = await idle(page);   // #6310: held for what was typed, so there is still no brand to run
    await page.keyboard.press('Escape');
    await hooks.click(page.locator('[data-p3="agent-brand-open"]'));
    const shown = await onScreen(page, 'agent-brand');
    await openUpdates(page);
    const ran = await lists(page) ? await runs(page) : 'nothing listed';
    ok(chooses === 1 && still && held && shown && ran === '[["agent-brand",false]]', `#6009+#6646 typed, not used: Updates asks for a brand and runs nothing, also while the agent's waits; opened, it runs the agent's (asks ${chooses}, idle ${still}/${held}, shown ${shown}, posted ${ran})`);
    await page.close();
  }
  {
    // The file's brand can't be read: nothing may write the placeholder. An agent's brand then ends that.
    const { page } = await boot(true);
    await openUpdates(page);
    await post(page, { type: 'restore-input-error', message: 'unreadable' });
    await till(page, () => !document.querySelector('[data-p3="update-checking"]'));
    const still = (await got(page, WRITES)).length === 0 && await idle(page);
    await post(page, AGENT);
    const shown = await onScreen(page, 'agent-brand');
    const ran = await lists(page) ? await runs(page) : 'nothing listed';
    ok(still && shown && await taken(page) === '[1]' && ran === '[["agent-brand",false]]', `#6009+#6646 failed: after a restore that fails nothing runs, and an agent's brand that arrives then does (idle ${still}, shown ${shown}, posted ${ran})`);
    await page.close();
  }
  {
    // The agent's brand is one this build's engine refuses: Start stays, the host is not told it was taken, nothing runs.
    const { page } = await boot();
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await openUpdates(page);
    await post(page, { type: 'restore-input', input: { id: 'refused-brand', anchors: {} }, sent: 1 });
    await page.waitForTimeout(600);
    const start = await page.locator('[data-p3="review-page"]').count();
    ok(start === 1 && await idle(page) && await taken(page) === '[]', `#6009+#6646 refused: an agent's brand this build can't open leaves Start, runs nothing and is not told as taken (Start ${start}, taken ${await taken(page)})`);
    await page.close();
  }
  {
    // An example picked before the host answers: the late brand is offered, not loaded over it, and Updates runs the example.
    const { page } = await boot();
    await openUpdates(page);
    const still = await idle(page);
    await page.keyboard.press('Escape');
    const was = await page.locator('[data-p3="brand-switcher"]').textContent();
    await startExample(page, 1);
    const mine = await page.locator('[data-p3="brand-switcher"]').textContent();
    await post(page, { ...AGENT, sent: undefined });
    const offered = await till(page, () => !!document.querySelector('[data-message="file-brand-held"]'));
    await openUpdates(page);
    const ran = await lists(page) ? await runs(page) : 'nothing listed';
    ok(still && mine !== was && offered && await taken(page) === '[]' && JSON.parse(ran)[0]?.[0]?.toLowerCase() === mine.toLowerCase(), `#6009+#6646 late: the file's brand that lands after one is picked is offered, and Updates runs the picked one (idle before ${still}, picked ${mine}, offered ${offered}, posted ${ran})`);
    await page.close();
  }
}

// ── §4e — a Theme edit in an added brand's mode, in the panel (#5734, owner option B) ─────────────
// The panel bundles the Studio's own store and pages; this holds its copy. EXPECTED typed here: the two mode names, the
// chosen tempo and its label's hook. What the panel would write is read from the `apply-theme` message Update file posts.
// Mutation that fails here BY NAME: `setModeLever` writing `mode` alone → `#5734 plugin: a Theme edit in an added brand's mode`.
console.log("\n4e. a Theme edit in an added brand's mode (#5734)");
const TWO_BRANDS = { ...REF_LEGACY_BRAND, modes: ['light', 'dark'], customModes: [{ name: 'second-light', base: 'light', brand: 'second' }, { name: 'second-dark', base: 'dark', brand: 'second' }] };
{
  const { page, errors } = await openPanel();
  await page.evaluate(() => { window.__applied = null; window.__sets = 0; window.addEventListener('message', (e) => {
    const m = e.data?.pluginMessage;
    if (m?.type === 'file-sets-request') window.__sets++;
    if (m?.type === 'apply-theme') window.__applied = JSON.parse(JSON.stringify(m.input));
  }); });
  await post(page, { type: 'restore-input', input: TWO_BRANDS });
  await waitStart(page, false);
  await hooks.click(page.locator('[data-p3="tab-motion"]').first());
  await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
  await hooks.click(page.locator('[data-p3="brand-menu-brand"]').nth(1));
  await hooks.click(page.locator('[data-p3="mode-option"][data-mode="second-light"]'));
  await hooks.click(page.locator('[data-p3="tempo-snappy"]'));
  await hooks.click(page.locator('[data-p3="mode-option"][data-mode="second-dark"]'));
  await page.waitForFunction(() => document.querySelector('[data-p3="mode-option"][data-mode="second-dark"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 5000 }).catch(() => {});
  const shown = await page.locator('[data-p3="tempo-snappy"]').getAttribute('aria-checked');
  const bar = await page.evaluate(() => { const e = document.querySelector('[data-p3="error-bar"]'); return e?.checkVisibility() ? e.textContent : ''; });
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.need(page, '[data-p3="update-drawer"]');
  await page.waitForFunction(() => window.__sets > 0, null, { timeout: 3000 }).catch(() => {});
  await post(page, { type: 'file-sets', present: [], setUp: true });
  // #5867: an empty Queue has no foot, so Theme's row, drawn in every Queue, says it is there.
  await page.waitForFunction(() => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'), null, { timeout: 15000 });
  if (!(await page.locator('[data-p3="update-row-theme"]').count())) {
    const asked = await page.evaluate(() => window.__sets);
    await hooks.click(page.locator('[data-key="add-item=theme"]'));
    await page.waitForFunction((n) => window.__sets > n, asked, { timeout: 3000 }).catch(() => {});
    await post(page, { type: 'file-sets', present: [], setUp: true });
    await hooks.need(page, '[data-p3="update-go"]');
  }
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await page.waitForFunction(() => window.__applied !== null, null, { timeout: 4000 }).catch(() => {});
  const levers = await page.evaluate(() => window.__applied?.modeLevers ?? null);
  ok(shown === 'true' && bar === '' && JSON.stringify(levers) === JSON.stringify({ 'second-light': { tempo: 'snappy' }, 'second-dark': { tempo: 'snappy' } }),
    `#5734 plugin: a Theme edit in an added brand's mode reaches both of its modes, and Update file posts both (second-dark shows it: ${shown}; bar ${JSON.stringify(bar)}; posted ${JSON.stringify(levers)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  const { page } = await openPanel();
  await post(page, { type: 'restore-input', input: { ...TWO_BRANDS, modeLevers: { 'second-light': { tempo: 'snappy' } } } });
  await hooks.need(page, '[data-p3="message-card"]', { timeout: 5000 }).catch(() => {});
  const said = await page.evaluate(() => document.querySelector('[data-p3="message-dock"]')?.textContent ?? '');
  ok(said.includes("This file's brand couldn't be opened") && said.includes('must hold the same non-color settings'),
    `#5734 plugin: a file whose added brand's modes disagree is not opened, and the card says why (${JSON.stringify(said.slice(0, 80))})`);
  await page.close();
}

// ── §5 — the paths actually leave the start screen ─────────────────────────────────────────────
console.log('\n5. each path lands in the editor');
{
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  await waitStart(page, true);
  await hooks.click(page.locator('[data-p3="start-example"]').first());
  ok(await waitStart(page, false), 'an example chip enters the editor');
  ok((await readStart(page)).editorTabs > 0, 'and the editor rendered');
  await page.close();
}
{
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  await waitStart(page, true);
  await hooks.click(page.locator('[data-p3="start-blank"]'));
  ok(await waitStart(page, false), '"Start blank" enters the editor');
  await page.close();
}
{
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-empty' });
  await waitStart(page, true);
  // The owner's specific want: a real design.md, uploaded through the plugin's own file input.
  const md = resolve(REPO, 'packages/engine/examples/harbor.design.md');
  await hooks.setInputFiles(page.locator('[data-p3="start-file"]'), md);
  ok(await waitStart(page, false), 'a design.md upload enters the editor — reachable in the plugin for the first time');
  const s = await readStart(page);
  ok((s.brandSel ?? '').toLowerCase().includes('harbor'), `and the uploaded brand is the working brand ("${s.brandSel}")`);
  await page.close();
}

// ── §5b — a file read that finishes after its window closed loads nothing (A14, #2487) ──────────
// Both upload pickers read the file asynchronously, so a designer can close the window the file was chosen in before the
// read finishes. That late read must load nothing. `FileReader.readAsText` is held here until the test releases it, so
// "late" is a fact of this harness rather than of the machine's speed. EXPECTED is the brand the file already held
// (`restored-brand`), named here. ACTUAL is the brand switcher, read from the DOM after the held read has finished and
// every task it queued has run. The controls release a held read with the window still open: it must load harbor, so a
// hold that broke the read could not pass the closed-window arms as "loads nothing".
//
// MUTATIONS, each run against the built bundle and failing here by name:
//   · the generation check in `shell/start.ts`'s upload removed → `A14 a start-window upload read after Close loads nothing …`.
//   · the generation check in `main.ts`'s `importFile` removed → `A14 a brand-menu upload read after the menu closed loads nothing …`.
console.log('\n5b. a late file read loads nothing once its window has closed (A14)');
{
  const MD = resolve(REPO, 'packages/engine/examples/harbor.design.md');
  const hold = (page) => page.evaluate(() => {
    window.__held = []; window.__readsDone = 0;
    const orig = FileReader.prototype.readAsText;
    FileReader.prototype.readAsText = function (blob) {
      this.addEventListener('loadend', () => { window.__readsDone++; });
      window.__held.push(() => orig.call(this, blob));
    };
  });
  const heldOne = (page) => page.waitForFunction(() => window.__held.length === 1, null, { timeout: 4000 }).then(() => true, () => false);
  // Release the held read, wait for it to finish, then for one more task, so every `then` it queued has run.
  const release = async (page) => {
    await page.evaluate(() => { window.__held.splice(0).forEach((f) => f()); });
    await page.waitForFunction(() => window.__readsDone === 1, null, { timeout: 4000 }).catch(() => {});
    await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
  };
  const brandNow = async (page) => ((await readStart(page)).brandSel ?? '');
  const reopenStart = async (page) => {
    await hooks.click(page.locator('[data-p3="brand-switcher"]').first());
    await hooks.click(page.locator('[data-p3="brand-menu-add"]'));   // #5345 step 2: "New brand" became "Add a brand…"
    await waitStart(page, true);
  };
  const booted = async () => {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await hold(page);
    return { page, errors };
  };

  // The start window, closed while its upload is read.
  {
    const { page, errors } = await booted();
    await reopenStart(page);
    await hooks.setInputFiles(page.locator('[data-p3="start-file"]'), MD);
    const held = await heldOne(page);
    await hooks.click(page.locator('[data-p3="rail-theme"]'));   // leaving Start is what the dialog's X was (#5345 1b)
    await release(page);
    const b = await brandNow(page);
    ok(held && !(await readStart(page)).start && b.includes('restored-brand') && !/harbor/i.test(b),
      `A14 a start-window upload read after Close loads nothing: the file's brand stays — held ${held}, brand "${b}"`);
    ok(errors.length === 0, `A14 start window: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // Control: the same held read, released with the start window still open, loads harbor.
  {
    const { page } = await booted();
    await reopenStart(page);
    await hooks.setInputFiles(page.locator('[data-p3="start-file"]'), MD);
    const held = await heldOne(page);
    await release(page);
    const b = await brandNow(page);
    // #5345 step 3: Start here is the add mode, so the released upload ends in the file as modes beside its own brand.
    const added = await page.evaluate(() => document.querySelector('[data-p3="start-added"]')?.textContent ?? '');
    ok(held && /^Added .*harbor/i.test(added) && b.includes('restored-brand'), `A14 control: a held start-window upload released while Start is open is added to the file — held ${held}, brand "${b}", result "${added}"`);
    await page.close();
  }
  // #5345 step 2: the brand menu's import box, and with it the menu-upload arms of A14, #2503 and #2504, went (Start takes the
  // design.md; its own upload read is the A14 arms above). Their subject, `importGen` and the box's open state, is gone.
}

// ── §5c — a change to the contrast count is heard (#6331) ───────────────────────────────────────────────────────
//
// The tile beside a page's title went from "All … at or above floor" to "2 of … below floor" and nothing said so. EXPECTED
// is the tile's own line as drawn, and how often: once for a break, nothing for an edit that breaks nothing. ACTUAL is every
// change of the polite region in the built panel. One source draws the tile on both hosts, so the panel answers for the web.
//
// MUTATIONS, each failing here by name: `say(v.fail)` dropped → `#6331 three edits …`; `if (n !== fails)`
// dropped → `#6331 an edit that breaks nothing …`; the wait dropped (said on every paint) → `#6331 three edits …`.
console.log('\n5c. a change to the contrast count is heard (#6331)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await page.evaluate(() => {
    window.__said = [];
    const r = document.querySelector('[data-p3="verdict-live"]');
    if (r) new MutationObserver(() => window.__said.push(r.textContent)).observe(r, { childList: true, characterData: true, subtree: true });
  });
  const heard = async (ms = 1200) => { await page.waitForTimeout(ms); return page.evaluate(() => window.__said.splice(0)); };
  const line = () => page.evaluate(() => document.querySelector('[data-p3="verdict"]').dataset.line);
  await hooks.click(page.locator('[data-p3="tab-shape"]'));
  await hooks.click(page.locator('[data-p3="density-choice-compact"]'));
  const quiet = await heard();
  ok(quiet.length === 0 && /^All /.test(await line()), `#6331 an edit that breaks nothing says nothing — ${JSON.stringify(quiet)}, ${JSON.stringify(await line())}`);
  await hooks.click(page.locator('[data-p3="tab-color"]'));
  await hooks.click(page.locator('[data-p3="color-sub-fills"]'));
  await openFolds(page);
  const row = page.locator('[data-p3="fill-pick"][aria-label^="Danger: "]').first();
  await hooks.click(row);
  await hooks.need(page, '[data-p3="step-picker-step"]');
  // Break, back to Auto, break: three counts inside the wait, as a drag moves them. The page's clock stands still between the
  // presses, so a slow runner can't spread them past it.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60000);
  const state = () => page.evaluate(() => document.querySelector('[data-p3="verdict"]').dataset.state);
  const counts = [];
  for (const b of [page.locator('[data-p3="step-picker-step"]').nth(0), page.locator('[data-p3="step-picker-auto"]'), page.locator('[data-p3="step-picker-step"]').nth(1)]) {
    await hooks.click(b);
    await page.clock.runFor(20);
    counts.push(await state());
  }
  await page.clock.runFor(2000);
  const broke = await heard(0), now = await line();
  ok(JSON.stringify(counts) === '["fail","ok","fail"]' && broke.length === 1 && /below floor/.test(now) && broke[0] === now,
    `#6331 three edits in a row that end in a break are said once, as the tile then reads — ${JSON.stringify(counts)}, ${JSON.stringify(broke)}, tile ${JSON.stringify(now)}`);
  const placed = await page.evaluate(() => { const r = document.querySelector('[data-p3="verdict-live"]'); return !!r && r.getAttribute('role') === 'status' && !r.closest('[data-p3="frame"]'); });
  ok(placed, `#6331 the line sits outside the frame, where an open drawer can't silence it — ${placed}`);
  ok(errors.length === 0, `#6331: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §6 — the screen holds at plugin dimensions ─────────────────────────────────────────────────
// The web start screen was laid out for a browser viewport; the plugin iframe is smaller and its floor
// is 380×420 (`MIN_SIZE` in apps/plugin/src/main.ts). Asserted rather than eyeballed, at the floor and
// at the default, because "it looked fine" is not a measurement and a clipped upload card is exactly
// the kind of thing that ships.
console.log('\n6. the start screen holds at plugin dimensions');
for (const vp of [{ width: 1280, height: 900 }, { width: 500, height: 560 }, { width: 380, height: 420 }]) {
  const { page } = await openPanel(vp);
  await post(page, { type: 'restore-input-empty' });
  await waitStart(page, true);
  const m = await page.evaluate(() => {
    const c = document.querySelector('[data-p3="review-page"]').getBoundingClientRect();
    const doc = document.documentElement;
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= doc.clientWidth; };
    return {
      hOverflow: doc.scrollWidth - doc.clientWidth,
      clippedTop: c.top < 0,
      reachable: (() => { const mp = document.querySelector('[data-p3="menu-page"]'); mp.scrollTop = mp.scrollHeight; return document.querySelector('[data-p3="review-page"]').getBoundingClientRect().bottom <= mp.getBoundingClientRect().bottom + 1; })(),
      controlsInView: [...document.querySelectorAll('[data-p3="start-go"], [data-p3="start-blank"], [data-p3="start-example"], [data-p3="start-upload"]')].every(inView),
      ways: ['start-source-color', 'start-source-examples', 'start-source-import', 'start-source-blank', 'start-source-scan'].filter((k) => document.querySelector(`[data-p3="${k}"]`)).length,
    };
  });
  const at = `${vp.width}×${vp.height}`;
  ok(m.hOverflow === 0, `${at}: no horizontal overflow (${m.hOverflow}px)`);
  ok(!m.clippedTop, `${at}: the column is not clipped by the centering`);
  ok(m.reachable, `${at}: the whole column is scrollable into view`);
  ok(m.controlsInView, `${at}: every control sits inside the viewport width`);
  // Q-FR2 A: the brand color, then the other four in one list.
  ok(m.ways === 5, `${at}: all five ways to start render (${m.ways})`);
  await page.close();
}

// ── §7 — the three restore outcomes are total ──────────────────────────────────────────────────
// `restore-input-empty` only means "no brand" if it is sent exactly when the other two are not. That is
// a property of the HOST, which this browser harness cannot execute — so it is asserted against the
// host source, and stated as the source scan it is rather than dressed up as behaviour.
console.log('\n7. the host reports absence rather than staying silent');
{
  const hostSrc = readFileSync(resolve(REPO, 'apps/plugin/src/main.ts'), 'utf8');
  const fn = (name) => { const at = hostSrc.indexOf(`const ${name}`); return at < 0 ? '' : hostSrc.slice(at, hostSrc.indexOf('\n};\n', at)); };
  const body = fn('restoreToUi');
  // #2879: absence runs the file check, whose answer is the library outcome or restore-input-empty.
  ok(/else void fileKindToUi\(\)/.test(body), 'restoreToUi runs the file check on absence, as the ELSE of the found-a-brand branch, so the two are exclusive');
  ok(/restore-input-error/.test(body), 'with the refusal arm still present');
  const kind = fn('fileKindToUi');
  ok(/outcomeOf\(classifyFile\(signals\)\) === 'restore-input-library'\) postToUi\(\{ type: 'restore-input-library'/.test(kind) && /else postToUi\(\{ type: 'restore-input-empty' \}\)/.test(kind),
    'and the file check posts restore-input-library or, as its ELSE, restore-input-empty — four outcomes, total over the read (#2879)');
}

// ── §8 — the built panel is LEGIBLE, in both schemes and both Figma themes (#1041) ─────────────
//
// WHY HERE. `apps/studio/test-smoke.mjs` measures what the web bundle renders, and it cannot see this
// artifact: the web shell declares no `color-scheme`, so the UA resolves light whatever the host
// prefers, and #1031's defect — the UA supplying near-white field ink over a light field, 1.11:1 in
// Figma's dark theme — needs a shell that opts into dark. THIS shell is the one that did. It is also
// the only bundle with the Components page (`figmaOnly`), which no studio sweep can reach. This file
// already boots `dist/ui.html` at the plugin's own sizes, so the missing thing was the measurement,
// not a harness (#1041's review comment).
//
// TWO ARMS, and the split is the one #1046 settled by mutation for the studio shell:
//   · DIRECT — the shell's RESOLVED `color-scheme` must not name `dark`. This is the arm that fails the
//     moment `color-scheme: light dark` comes back to `src/ui/index.html`. A ratio walk alone would NOT:
//     every control now carries an author `color`, so re-opting into dark moves no ratio (measured at
//     15.97:1 in both schemes on #1041), and the regression would sit green until some later control
//     omitted its `color`.
//   · RATIO — every rendered text node and form control against the bar the studio sweep holds the same
//     node to: chrome at WCAG 1.4.3 (4.5:1, 3:1 large), a field's caret at 1.4.11's 3:1, specimens at
//     the 2.0:1 "invisible" floor they keep in the studio until #779's specimen-contract decision. That is
//     the compound tripwire for a new control that omits `color`, and the one place the plugin-only
//     page is measured at all.
//
// THE FIGMA THEME IS STUBBED, BOTH WAYS. Figma injects `--figma-color-*` custom properties into the
// iframe (`themeColors: true` in `src/main.ts`) and marks `<html>` with `figma-light` / `figma-dark`.
// They are not UA-resolved, so #1031's fix did not touch them, and the shell's `body` reads two of them.
// A harness that never sets them measures a panel no designer sees; this one sets Figma's own light and
// dark values for the two the shell reads, crossed with the emulated OS scheme, because the two are set
// independently on a real machine.
//
// THE PROBE IS A SECOND COPY of `LEGIBILITY_PROBE` in `apps/studio/test-smoke.mjs`, deliberately: that
// file runs its sweep on import, so it cannot export the function, and moving the probe into a shared
// module would restructure the studio's gate in a lane about the plugin's. The two must agree on what
// "drawn" means — in particular, NEITHER carries the old `op < 0.02` carve-out (#1069): a node at
// near-zero opacity is measured, composites to ~1:1, and fails.
console.log('\n8. the built panel is legible in both schemes and both Figma themes (#1041)');
{
  const LEGIBILITY = async () => {
    /** Every computed color this probe could not read, by node and property (review of #1777). A node whose
     *  ink or ground could not be parsed used to be dropped by `if (!col) continue` — uncounted, the same
     *  silence as #1069's carve-out by another route — so it is RECORDED here and the suite fails on it by name.
     *
     *  Chrome serializes hex, named and `rgb()` colors as `rgb[a](…)`, but a `color-mix()` in sRGB as
     *  `color(srgb …)`, and `oklch()` / `lab()` / mixes in other spaces in their own notation. Anything not
     *  already sRGB is converted BY THE BROWSER — relative color syntax, `color(from <c> srgb r g b / alpha)`,
     *  on a scratch node — so this reads what Chrome paints rather than re-implementing color spaces. Channels
     *  outside the sRGB gamut are clipped, which is what the display does with them. */
    const unparsed = [];
    let scratch = null;
    const toSrgb = (s) => {
      if (!scratch) { scratch = document.createElement('i'); scratch.style.display = 'none'; document.body.append(scratch); }
      scratch.style.color = '';
      scratch.style.color = `color(from ${s} srgb r g b / alpha)`;
      return scratch.style.color ? getComputedStyle(scratch).color : '';
    };
    const parseSrgb = (s) => {
      let m = /^rgba?\(([^)]+)\)$/.exec(s);
      if (m) { const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
      m = /^color\(srgb\s+([^)]+)\)$/.exec(s);
      if (m) {
        const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
        const ch = (v) => Math.min(255, Math.max(0, v * 255));
        return { r: ch(p[0]), g: ch(p[1]), b: ch(p[2]), a: p.length > 3 ? Math.min(1, Math.max(0, p[3])) : 1 };
      }
      return null;
    };
    const parse = (s, el, prop) => {
      const v = (s ?? '').trim();
      const c = parseSrgb(v) ?? (v ? parseSrgb(toSrgb(v)) : null);
      if (!c || [c.r, c.g, c.b, c.a].some((n) => !Number.isFinite(n))) {
        if (el) unparsed.push({ cls: name(el), prop, value: v.slice(0, 60) });
        return null;
      }
      return c;
    };
    const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
    const lum = (c) => {
      const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const groundOf = (el) => {
      let acc = null;
      for (let n = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        const c = parse(cs.backgroundColor, n, 'background-color');
        if (c && c.a > 0) {
          const layer = { ...c, a: c.a * Number(cs.opacity) };
          acc = acc ? over(acc, layer) : layer;
          if (acc.a >= 0.999) return { ...acc, a: 1 };
        }
      }
      const white = { r: 255, g: 255, b: 255, a: 1 };
      return acc ? over(acc, white) : white;
    };
    const drawn = (el, cs) => {
      if (cs.visibility === 'hidden' || cs.display === 'none') return null;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return null;
      let op = 1;
      for (let n = el; n; n = n.parentElement) op *= Number(getComputedStyle(n).opacity);
      return op;
    };
    const round = (n) => Math.round(n * 100) / 100;
    const name = (el) => `${el.tagName.toLowerCase()}.${(typeof el.className === 'string' ? el.className : '').trim().replace(/\s+/g, '.') || '-'}`;
    const classify = (el, cs) => ({ px: parseFloat(cs.fontSize), weight: Number(cs.fontWeight), specimen: el.closest('[data-specimen]') !== null });
    /** The control a node sits in when that control is really disabled (X4 A), `:disabled` or `aria-disabled="true"`,
     *  never by class or hook: its element, classes, colors and four edges, whether it carries the disabled property or
     *  `aria-disabled`, whether focus takes, and, for one that does take focus, whether activating it (`click()`)
     *  changes it or anything the page stores. A running write's control (`aria-busy`) is never activated here. */
    const offSeen = new Map();
    /** ACTIVATION, AFTER THE WALK AND A FRAME LATER (#2230). Each off control that takes focus, and is not a running
     *  write's (`aria-busy`), is queued here as the walk meets it, and activated once the walk is done: in the page, as
     *  the platform performs it (`HTMLElement.prototype.click`, which Enter and Space also reach), then read again two
     *  frames later, the way `test:chrome`'s `holdsOff` reads it. Read in the same task as the click, a control that
     *  changes the page a frame later read as changing nothing, and kept the exemption. After the walk, so an activation
     *  that does change the page cannot move what the walk measures. What an activation could move: the control, what
     *  the page stores, the place shown, whether the start window is up, and which windows and menus are open. The
     *  activations run one after another, so a change that lands more than two frames after its click would be read as
     *  the next control's (#5238 review); that is narrower than the same-task read it replaces, and left as it is. */
    const activateOffs = [];
    const activationSnap = (c) => JSON.stringify([c.outerHTML, Object.entries(localStorage), document.querySelector('[data-p3="frame"]')?.dataset.place ?? null,
      [...document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"]')]
        .filter((d) => d.getClientRects().length).map((d) => d.getAttribute('data-p3') ?? d.getAttribute('role'))]);
    const offControl = (el) => {
      const c = el.closest('button, [role="button"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"], [role="menuitemradio"], a[href]');
      if (!c || !(c.matches(':disabled') || c.getAttribute('aria-disabled') === 'true')) return null;
      if (offSeen.has(c)) return offSeen.get(c);
      const cs = getComputedStyle(c);
      const prev = document.activeElement;
      c.focus();
      const focusable = document.activeElement === c;
      if (focusable) { c.blur(); prev?.focus?.(); }
      // Activated after the walk, and read two frames later (#2230): see `activateOffs` below.
      const clickChanged = null;
      const o = {
        tag: c.tagName.toLowerCase(), cls: typeof c.className === 'string' ? c.className : '', hook: c.getAttribute('data-p3'), checked: c.getAttribute('aria-checked'),
        prop: c.disabled === true, aria: c.getAttribute('aria-disabled') === 'true', focusable, clickChanged,
        fill: cs.backgroundColor, ink: cs.color, edges: ['Top', 'Right', 'Bottom', 'Left'].map((x) => [cs[`border${x}Color`], cs[`border${x}Style`], parseFloat(cs[`border${x}Width`])]),
      };
      offSeen.set(c, o);
      if (focusable && c.getAttribute('aria-busy') !== 'true') activateOffs.push([c, o]);
      return o;
    };
    const text = [];
    for (const el of document.querySelectorAll('*')) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const cs = getComputedStyle(el);
      const op = drawn(el, cs);
      if (op === null) continue;
      const col = parse(cs.color, el, 'color');
      if (!col) continue;   // recorded in `unparsed`, which fails by name
      const ground = groundOf(el);
      text.push({
        offCtl: offControl(el), ink: cs.color, canary: el.closest('[data-ccanary]') !== null,
        ratio: round(ratio(over({ ...col, a: col.a * op }, ground), ground)), op: round(op), cls: name(el),
        text: [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').slice(0, 40),
        inlineInk: (() => { for (let n = el; n; n = n.parentElement) if (n.style?.color) return true; return false; })(),
        shared: el.closest('#app') !== null,
        hook: el.getAttribute('data-p3'),
        ...classify(el, cs),
      });
    }
    const CHROMELESS = new Set(['checkbox', 'radio', 'range', 'color', 'file', 'image', 'hidden', 'submit', 'reset', 'button']);
    const fields = [];
    for (const el of document.querySelectorAll('input, textarea, select')) {
      if (el.tagName === 'INPUT' && CHROMELESS.has(el.type)) continue;
      const cs = getComputedStyle(el);
      const op = drawn(el, cs);
      if (op === null) continue;
      const col = parse(cs.color, el, 'color');
      if (!col) continue;   // recorded in `unparsed`, which fails by name
      const ground = groundOf(el);
      const caret = el.tagName === 'SELECT' ? null : parse(cs.caretColor, el, 'caret-color');
      // A transparent caret on an editable field is an invisible caret (1:1), not "no caret".
      const editable = el.tagName !== 'SELECT' && !el.readOnly && !el.disabled;
      // OFF (F1 A): really disabled, `:disabled` or `aria-disabled="true"`, never by class or hook; with its colors and
      // whether focus takes, so Node can hold an exempted field to the exemption's conditions.
      const off = el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true';
      let focusable = null;
      if (off) {
        const prev = document.activeElement;
        el.focus();
        focusable = document.activeElement === el;
        if (focusable) { el.blur(); prev?.focus?.(); }
      }
      fields.push({
        off, focusable, canary: el.hasAttribute('data-ccanary'), disabledProp: el.disabled === true, ariaDisabled: el.getAttribute('aria-disabled') === 'true',
        fill: cs.backgroundColor, ink: cs.color,
        edges: ['Top', 'Right', 'Bottom', 'Left'].map((x) => [cs[`border${x}Color`], cs[`border${x}Style`]]),
        ratio: round(ratio(over({ ...col, a: col.a * op }, ground), ground)),
        caretRatio: !editable || !caret ? null : round(ratio(over({ ...caret, a: caret.a * op }, ground), ground)),
        op: round(op), cls: name(el), text: `[${el.tagName === 'INPUT' ? el.type : el.tagName.toLowerCase()}] "${String(el.value ?? '').slice(0, 20)}"`,
        hook: el.getAttribute('data-p3'),
        // #1031's first half, per field: the scheme the UA resolves for this control, and how light the
        // ground it is drawn on is. A dark scheme over a light ground is the mechanism exactly.
        scheme: cs.colorScheme, groundLum: round(lum(ground)),
        ...classify(el, cs),
      });
    }
    scratch?.remove();
    for (const [c, o] of activateOffs) {
      const before = activationSnap(c);
      HTMLElement.prototype.click.call(c);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      o.clickChanged = activationSnap(c) !== before;
    }
    return { text, fields, unparsed, scheme: getComputedStyle(document.documentElement).colorScheme };
  };
  // #2230: the exemption's activation check reads a change that lands a frame after the click. A fixture plants two focusable
  // `aria-disabled` buttons: "Late", whose click stores a value one frame later, and "Still", whose click does nothing.
  // EXPECTED: the probe reads Late as changed and Still as unchanged. MUTATION: the probe reads its snapshot in the same task
  // as the click (the code before #2230) → Late reads unchanged, keeps the exemption, and this check fails by name.
  {
    const ctx = await browser.newContext();
    await ctx.route('http://p3-2230.test/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><div id="fx2230"><button aria-disabled="true" id="late">Late</button> <button aria-disabled="true" id="still">Still</button></div><script>
      document.getElementById('late').onclick = () => requestAnimationFrame(() => localStorage.setItem('p3-2230', 'late'));
    </script>` }));
    const page = await ctx.newPage();
    await page.goto('http://p3-2230.test/');
    const m = await page.evaluate(LEGIBILITY);
    const read = (t) => m.text.find((r) => r.text === t)?.offCtl ?? null;
    const late = read('Late'), still = read('Still');
    ok(late?.focusable === true && late.clickChanged === true && still?.focusable === true && still.clickChanged === false,
      `#2230 test:start: the exemption's activation check reads a change a frame after the click: Late (stores a value a frame later) changed, Still (does nothing) unchanged — read Late ${JSON.stringify(late && { focusable: late.focusable, clickChanged: late.clickChanged })}, Still ${JSON.stringify(still && { focusable: still.focusable, clickChanged: still.clickChanged })}`);
    await Promise.race([ctx.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);
  }

  // The bars, AUTHORED here as WCAG states them — not imported from the studio suite, so a change to one
  // side's number is a disagreement, not a silent shared move.
  const TEXT_MIN = 4.5, LARGE_TEXT_MIN = 3, CARET_MIN = 3, SPECIMEN_FLOOR = 2.0;
  const isLarge = (r) => r.px >= 24 || (r.px >= 18.66 && r.weight >= 700);
  const barOf = (r) => (r.specimen ? SPECIMEN_FLOOR : isLarge(r) ? LARGE_TEXT_MIN : TEXT_MIN);
  const caretBarOf = (f) => (f.specimen ? SPECIMEN_FLOOR : CARET_MIN);
  /**
   * THE CONTRAST EXEMPTION FOR INACTIVE FIELDS (owner decision F1 A, 2026-10-05). WCAG 2.2 exempts a component that
   * is not available for user interaction from SC 1.4.3 and 1.4.11, and the owner decided that a disabled text field
   * in the chrome draws Prism3's own disabled text field skin exactly, under the text bar on purpose (about 3.05:1).
   * The full exemption lives in `apps/studio/test-chrome.mjs` (`checkExempt`); this is the same rule on this walk. A
   * chrome field is exempt only when it is REALLY DISABLED (`:disabled` or `aria-disabled="true"`, never a class or
   * hook) and under its bar; each exempted one is asserted, by name, to carry the disabled property or `aria-disabled`,
   * to take no focus, and to draw `color.disabled.fill`, a solid `color.disabled.border` edge and `color.disabled.on-fill`
   * ink for the chrome theme, read here from the committed default theme emission, never from the CSS.
   */
  const PRISM3_DISABLED = (() => {
    const out = resolve(REPO, 'packages/engine/out');
    const base = JSON.parse(readFileSync(resolve(out, 'prism3.tokens.json'), 'utf8'));
    const root = Object.keys(base).find((k) => !k.startsWith('$'));
    const leafAt = (tree, path) => path.split('.').reduce((n, k) => n?.[k], tree);
    const dark = structuredClone(base);
    const put = (src, dst) => { for (const [k, v] of Object.entries(src)) { if (k.startsWith('$')) continue; if (v && typeof v === 'object' && '$value' in v) dst[k] = v; else put(v, dst[k] ??= {}); } };
    put(JSON.parse(readFileSync(resolve(out, 'prism3.dark.overlay.tokens.json'), 'utf8')), dark);
    const hex = (tree, path, seen = 0) => {
      const v = leafAt(tree, path)?.$value;
      if (typeof v !== 'string' || seen > 20) return null;
      const m = /^\{(.+)\}$/.exec(v);
      return m ? hex(tree, m[1], seen + 1) : v.toLowerCase();
    };
    // X4 A: the two roles the button definitions bind and the text field does not, `disabled.text` and `disabled.icon`.
    const skin = (tree) => ({ fill: hex(tree, `${root}.color.disabled.fill`), edge: hex(tree, `${root}.color.disabled.border`), ink: hex(tree, `${root}.color.disabled.on-fill`),
      text: hex(tree, `${root}.color.disabled.text`), icon: hex(tree, `${root}.color.disabled.icon`) });
    return { light: skin(base), dark: skin(dark) };
  })();
  /**
   * THE CONTRAST EXEMPTION FOR INACTIVE BUTTONS (owner decision X4 A, 2026-10-05, #2155), this walk's own copy. A
   * disabled chrome button draws Prism3's own disabled button for its appearance, typed here from the engine's
   * definitions (`button.ts`, `icon-button.ts`): filled on the disabled fill with the on-fill ink and no edge; outline
   * (the page-colored button: the start's Import while the paste box is empty) with no fill, a solid `disabled.icon`
   * edge and the label on `disabled.text`; text (a ghost button, the mode check) the same with no edge. A chrome text
   * node is exempt only when the control it sits in is REALLY DISABLED (`:disabled` or `aria-disabled="true"`, never a
   * class, hook, color or cursor) and the node is under its bar; each exempted node is asserted, by name, to sit in a
   * control that carries the disabled property or `aria-disabled`, takes no focus or changes nothing when activated,
   * and draws its appearance's roles, the node's own ink included, read from the emission, never from the CSS.
   */
  const DISABLED_APPEARANCE = (o) => {
    if (['input', 'select', 'textarea'].includes(o.tag)) return 'field';
    const c = new Set(o.cls.split(/\s+/));
    // A held segment takes the skin of what it draws at rest, the preview's mode control (#2321) and Docs' choices (#4882:
    // Cover's, until the file is read) alike. The one selected draws an edge, so outline; the others draw none, so text (as
    // X4 A maps the outline and ghost buttons).
    if (c.has('p3-mode') || c.has('p3-seg-tab')) return o.checked === 'true' ? 'outline' : 'text';
    if (['p3-btn-primary', 'p3-next', 'p3-btn-danger'].some((k) => c.has(k))) return 'filled';
    if (['p3-btn-ghost', 'p3-check'].some((k) => c.has(k))) return 'text';
    return 'outline';
  };
  const DISABLED_SKIN = (appearance, scheme) => {
    const d = PRISM3_DISABLED[scheme];
    if (!d) return null;
    return {
      field: { fill: d.fill, edge: d.edge, ink: d.ink },
      filled: { fill: d.fill, edge: 'none', ink: d.ink },
      outline: { fill: 'none', edge: d.icon, ink: d.text },
      text: { fill: 'none', edge: 'none', ink: d.text },
    }[appearance];
  };
  const paintOf = (x) => {
    const m = /^rgba?\(([^)]+)\)$/.exec((x ?? '').trim());
    if (!m) return String(x);
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] === 0) return 'none';
    if (p.length > 3 && p[3] !== 1) return String(x);
    return `#${p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  };
  const drawnSkin = (o) => {
    const sides = o.edges.filter(([c, st, wd]) => st !== 'none' && wd > 0 && paintOf(c) !== 'none');
    const colors = [...new Set(sides.map(([c]) => paintOf(c)))];
    const styles = [...new Set(sides.map(([, st]) => st))];
    const edge = !sides.length ? 'none' : sides.length === 4 && colors.length === 1 && styles.join() === 'solid' ? colors[0] : `${sides.length} side(s) ${colors.join('/')} ${styles.join('/')}`;
    return { fill: paintOf(o.fill), edge, ink: paintOf(o.ink) };
  };
  /** Every button exemption granted this run: [where, hook or class]. Floored on the start moment, and printed. */
  const BUTTON_EXEMPTIONS = [];
  const isExemptText = (r) => !!r.offCtl && !r.specimen && r.ratio < barOf(r);
  /** The canary (F1 A, X4 A, #2174): beside the real disabled control `sel`, a copy that is NOT disabled and carries,
   *  inline, EVERY computed style of the real control and of each element inside it (its class and hook too). */
  const PLANT_CANARY = (sel) => {
    // What a copy may differ in and still be a lookalike: the size its place in the row gives it (and the origins that
    // follow from that size), a shorthand that serializes differently from the same longhands, and a non-standard one.
    const CANARY_LAYOUT = new Set(['width', 'height', 'inline-size', 'block-size', 'transform-origin', 'perspective-origin', 'text-decoration', 'app-region']);
    const src = document.querySelector(sel);
    if (!src) return { planted: false };
    const c = src.cloneNode(true);
    const from = [src, ...src.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')];
    from.forEach((n, i) => { const cs = getComputedStyle(n); for (const p of cs) to[i].style.setProperty(p, cs.getPropertyValue(p)); });
    c.disabled = false;
    for (const a of ['disabled', 'aria-disabled', 'id']) c.removeAttribute(a);
    c.setAttribute('data-ccanary', '');
    src.after(c);
    const a = getComputedStyle(src), b = getComputedStyle(c);
    return { planted: true, live: !c.matches(':disabled') && c.getAttribute('aria-disabled') !== 'true',
      differ: [...a].filter((p) => !CANARY_LAYOUT.has(p) && a.getPropertyValue(p) !== b.getPropertyValue(p)).slice(0, 6) };
  };
  const hexOfRgb = (x) => {
    const m = /^rgba?\(([^)]+)\)$/.exec((x ?? '').trim());
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] !== 1) return null;
    return `#${p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  };
  /** Every field exemption granted this run: [where, hook]. Floored on the Layout tab after the sweep, and printed. */
  const FIELD_EXEMPTIONS = [];
  const fieldFails = (f) => f.ratio < barOf(f) || (f.caretRatio !== null && f.caretRatio < caretBarOf(f));
  const isExemptField = (f) => f.off && !f.specimen && fieldFails(f);
  // Non-empty floors. A state that measured almost nothing fails naming itself rather than passing as
  // "every one of 0 nodes clears 4.5:1" — #779's first defect, which this file would otherwise repeat.
  const STATE_TEXT_FLOOR = 10;
  const SWEEP_TEXT_FLOOR = 2000;
  const SWEEP_FIELD_FLOOR = 20;

  // The panel's sizes, READ from the host source rather than restated, so a change to either is a
  // change to what this measures.
  const hostSrc = readFileSync(resolve(REPO, 'apps/plugin/src/main.ts'), 'utf8');
  const sizeOf = (nm) => {
    const m = new RegExp(`const ${nm} = \\{ width: (\\d+), height: (\\d+) \\}`).exec(hostSrc);
    return m ? { width: Number(m[1]), height: Number(m[2]) } : null;
  };
  const DEFAULT = sizeOf('DEFAULT_SIZE'), MIN = sizeOf('MIN_SIZE');
  ok(DEFAULT !== null && MIN !== null, `read the panel's sizes from src/main.ts — default ${DEFAULT?.width}×${DEFAULT?.height}, min ${MIN?.width}×${MIN?.height}`);

  const openThemed = async (viewport, scheme, theme) => {
    const context = await browser.newContext({ viewport, colorScheme: scheme });
    const page = await context.newPage();
    await hooks.watch(page);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${ORIGIN}/?figma=${theme}`, { waitUntil: 'load' });
    await page.waitForSelector('#app', { state: 'attached' });
    // The stub LANDED — read back from the rendered document, not assumed from the request (docs/34
    // shape 19: a mutation of the environment that did not apply looks exactly like a clean run).
    const got = await page.evaluate(() => ({
      cls: document.documentElement.className,
      bg: getComputedStyle(document.documentElement).getPropertyValue('--figma-color-bg').trim(),
    }));
    ok(got.cls.includes(FIGMA_THEMES[theme].cls) && got.bg === FIGMA_THEMES[theme].vars['--figma-color-bg'],
      `${scheme} scheme / Figma ${theme}: the panel carries Figma's ${theme} theme (class "${got.cls}", --figma-color-bg ${got.bg || 'unset'})`);
    return { context, page, errors };
  };
  // Finite running animations finish first — what stays on screen, not a frame of a transition (#1069) —
  // CAPPED, and a tripped cap fails naming what was still moving (review of #1777: a 1000s transition hung
  // the uncapped wait with no message, and CI sets no timeout).
  const SETTLE_CAP_MS = 5000;
  const settle = async (page, where) => {
    const stuck = await page.evaluate((cap) => {
      const live = document.getAnimations()
        .filter((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming?.().endTime));
      const label = (a) => {
        const t = a.effect?.target;
        return `${a.animationName ?? a.transitionProperty ?? 'animation'} on ${t ? `${t.tagName.toLowerCase()}.${String(t.className ?? '').trim().replace(/\s+/g, '.') || '-'}` : '?'}`;
      };
      const done = Promise.all(live.map((a) => a.finished.catch(() => null))).then(() => []);
      const capped = new Promise((r) => setTimeout(() => r(live.filter((a) => a.playState === 'running').map(label)), cap));
      return Promise.race([done, capped]);
    }, SETTLE_CAP_MS);
    ok(stuck.length === 0, `${where}: every finite animation settles within ${SETTLE_CAP_MS}ms before measuring${
      stuck.length ? ` — still running: ${stuck.slice(0, 3).join(' | ')}` : ''}`);
  };
  /** #3717: the guard for every measure. The start window it measures is at an end state: absent, or open at opacity 1
   *  and not leaving. Read off the page, apart from `settleStart`, which each step calls before it measures. Without
   *  that wait the legibility arms below still fail, but on a fading window's text, so this names the cause. Its
   *  mutation, and the case that holds the exit's end back so the mutation fails every run, follow the sweep (#3717). */
  const startLook = async () => {};   // #5345 1b: Start is a page, with no exit to measure mid-way

  let unparsedTotal = 0;
  let textTotal = 0, fieldTotal = 0, worst = { ratio: Infinity, where: '' };
  const pagesSeen = new Set();
  /** A small file for the Build style guides page, typed here: one table of each kind, so every option group draws. */
  const SG_CATALOG = {
    setUp: true,
    collections: [
      { id: 'C:core', name: 'core', modes: ['Default'], items: [{ name: 'pds3/core/palette/primary/100', table: 0, value: '#E0E0FF' }, { name: 'pds3/core/dimension/4', table: 1, value: '4px' }, { name: 'pds3/core/font/size/16', table: 2, value: '16' }] },
      { id: 'text-styles', name: 'Text styles', modes: [], textStyles: true, items: [{ name: 'body/md', table: 3, value: '' }] },
    ],
    tables: [
      { key: 'color|C:core|pds3/core/palette/primary', title: 'Primary', kind: 'color', page: 'Primitive tokens', rows: 1 },
      { key: 'dimension|C:core|pds3/core/dimension', title: 'Dimension', kind: 'dimension', page: 'Primitive tokens', rows: 1 },
      { key: 'fontSize|C:core|pds3/core/font/size', title: 'Font size', kind: 'font', page: 'Primitive tokens', rows: 1 },
      { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', rows: 1 },
    ],
    notes: [],
  };
  const tabsSeen = new Set();
  /** The moved tabs the sweep measures (S8.2), each by its tab's hook and its levers' hook. Literal. */
  const TAB_SWEEP = [
    ['[data-p3="tab-color"]', '[data-p3="palettes-levers"]', 'Color'], ['[data-p3="tab-type"]', '[data-p3="type-levers"]', 'Type'],
    // #4812 (owner, 2026-12-02): Depth merged into Shape, one tab, "Shape & depth".
    ['[data-p3="tab-shape"]', '[data-p3="shape-levers"]', 'Shape & depth'],
    // #4571 (Q-ME3 A): Motion, split from Depth & motion.
    ['[data-p3="tab-motion"]', '[data-p3="motion-levers"]', 'Motion'],
    ['[data-p3="tab-layout"]', '[data-p3="layout-levers"]', 'Layout'], ['[data-p3="rail-components"]', '[data-p3="components-levers"]', 'Components'],
  ];
  const measure = async (page, where) => {
    await settle(page, where);
    await startLook(page, where);
    const m = await page.evaluate(LEGIBILITY);
    // Every color READ — an unparsed one fails naming the node, never a silent skip (review of #1777).
    const uniq = [...new Map(m.unparsed.map((u) => [`${u.cls}|${u.prop}|${u.value}`, u])).values()];
    unparsedTotal += uniq.length;
    ok(uniq.length === 0, `${where}: every computed color the probe met was parsed${
      uniq.length ? ` — ${uniq.length} not: ${uniq.slice(0, 3).map((u) => `${u.cls} ${u.prop} "${u.value}"`).join(' | ')}` : ''}`);
    textTotal += m.text.length; fieldTotal += m.fields.length;
    for (const r of m.text.filter((x) => !x.specimen && !isExemptText(x))) if (r.ratio < worst.ratio) worst = { ratio: r.ratio, where: `${where} — ${r.cls} "${r.text}"` };
    // #1031's FIRST HALF. Until UI redesign S1.2 this read the document, which had to resolve light. The
    // chrome now follows Figma's theme for real, so in Figma's dark theme the document resolves dark, and
    // the line held is the one #1031 was about: no control resolves a dark scheme over a light ground, and
    // the legacy frame, whose surfaces are still painted from light tokens, resolves light.
    const mismatched = m.fields.filter((f) => /\bdark\b/.test(f.scheme) && f.groundLum > 0.5);
    ok(mismatched.length === 0,
      `${where}: no form control resolves a dark color-scheme over a light ground — that hands the UA the field ink, caret and option lists (#1031)${mismatched.length ? ` — ${mismatched.slice(0, 3).map((f) => `${f.hook ?? f.cls} "${f.scheme}" on a ground at luminance ${f.groundLum}`).join(' | ')}` : ''}`);
    ok(m.text.length >= STATE_TEXT_FLOOR, `${where}: measured ${m.text.length} text nodes (floor ${STATE_TEXT_FLOOR})`);
    // X4 A: a label in a really disabled button, under its bar, is exempt as an inactive component, and held here instead.
    const exemptText = m.text.filter(isExemptText);
    for (const r of exemptText) {
      const c = r.offCtl;
      BUTTON_EXEMPTIONS.push([where, c.hook ?? c.cls]);
      ok((c.prop || c.aria) && (c.focusable === false || (c.aria && c.clickChanged === false)),
        `${where}: the exempted "${r.text}" sits in a disabled control, ${c.hook ?? c.cls}, that takes no focus or changes nothing when activated (disabled ${c.prop}, aria-disabled ${c.aria}, took focus ${c.focusable}, activation changed ${c.clickChanged})`);
      const appearance = DISABLED_APPEARANCE(c);
      const want = DISABLED_SKIN(appearance, m.scheme);
      const got = { ...drawnSkin(c), label: paintOf(r.ink) };
      ok(!!want && got.fill === want.fill && got.edge === want.edge && got.ink === want.ink && got.label === want.ink,
        `${where}: the exempted "${r.text}" in ${c.hook ?? c.cls} draws Prism3's disabled ${appearance} roles for the ${m.scheme} chrome (want fill ${want?.fill}, edge ${want?.edge}, ink ${want?.ink}; drew ${JSON.stringify(got)})`);
    }
    const textUnder = m.text.filter((r) => r.ratio < barOf(r) && !exemptText.includes(r));
    ok(textUnder.length === 0, `${where}: every one of ${m.text.length} text nodes meets its bar (chrome ${TEXT_MIN}:1, ${LARGE_TEXT_MIN}:1 large; specimens ${SPECIMEN_FLOOR}:1)${
      textUnder.length ? ` — ${textUnder.slice(0, 3).map((u) => `${u.cls} "${u.text}" at ${u.ratio}:1 (${u.px}px/${u.weight}, op ${u.op}, needs ${barOf(u)}:1)`).join(' | ')}` : ''}`);
    const under = m.fields.filter(fieldFails);
    const exempt = under.filter(isExemptField);
    const want = PRISM3_DISABLED[m.scheme];
    for (const f of exempt) {
      FIELD_EXEMPTIONS.push([where, f.hook ?? f.cls]);
      ok((f.disabledProp || f.ariaDisabled) && f.focusable === false,
        `${where}: the exempted field ${f.cls} ${f.text} is disabled and takes no focus (disabled ${f.disabledProp}, aria-disabled ${f.ariaDisabled}, took focus ${f.focusable})`);
      const got = { fill: hexOfRgb(f.fill), edge: [...new Set(f.edges.map(([c]) => hexOfRgb(c)))].join(' '), style: [...new Set(f.edges.map(([, st]) => st))].join(' '), ink: hexOfRgb(f.ink) };
      ok(!!want && got.fill === want.fill && got.edge === want.edge && got.style === 'solid' && got.ink === want.ink,
        `${where}: the exempted field ${f.cls} ${f.text} draws Prism3's disabled roles for the ${m.scheme} chrome: fill color.disabled.fill ${want?.fill}, a solid edge color.disabled.border ${want?.edge}, ink color.disabled.on-fill ${want?.ink} (drew ${JSON.stringify(got)})`);
    }
    const fieldUnder = under.filter((f) => !exempt.includes(f));
    ok(fieldUnder.length === 0, `${where}: every one of ${m.fields.length} form control(s) inks its value at its text bar and its caret at ${CARET_MIN}:1${
      fieldUnder.length ? ` — ${fieldUnder.slice(0, 3).map((u) => `${u.cls} ${u.text} at ${u.ratio}:1 (needs ${barOf(u)}:1), caret ${u.caretRatio ?? 'n/a'}:1 (needs ${caretBarOf(u)}:1)`).join(' | ')}` : ''}`);
    // The marker audit, as in the studio sweep: inside the SHARED UI (`#app`), inline ink is what
    // specimens paint with and chrome does not, so an unmarked inline-inked node there is a specimen held
    // to AA or chrome someone mis-classified. Scoped to `#app` because the plugin's own entry mounts one
    // piece of chrome beside it — the Agent link chip (`src/agent-link-ui.ts`), inked inline by design and
    // held to the chrome bar like any other chrome node.
    const unmarked = m.text.filter((r) => r.shared && r.inlineInk && !r.specimen);
    ok(unmarked.length === 0, `${where}: every inline-inked text node is marked data-specimen${unmarked.length ? ` — ${unmarked.slice(0, 3).map((u) => `${u.cls} "${u.text}"`).join(' | ')}` : ''}`);
    return m;
  };
  // The brand menu's control BY IDENTITY — the surface #1031's 1.11:1 lived on, in this bundle. A pass that
  // never opens it is a clean report over a corpus that excludes the defect (docs/34 shape 9), which is the
  // first of the two reasons the studio suite missed #1031. UI redesign S3 moved the Name and Namespace fields
  // to Brand › Identity, and Brand's two fields are measured on Brand. #5345 step 2: the menu's import textarea went, so the
  // menu is measured open, by its New project… item and the brand it lists (text, not a field).
  const BRANDMENU_ITEMS = ['brand-menu-brand', 'brand-menu-new-project'];
  const measureBrandMenu = async (page, where) => {
    await hooks.click(page.locator('[data-p3="brand-switcher"]'));
    for (const hk of BRANDMENU_ITEMS) await hooks.need(page, `[data-p3="brand-menu"] [data-p3="${hk}"]`);
    const m = await measure(page, where);
    const seenText = m.text.some((r) => /Brands in this file/.test(r.text ?? ''));
    ok(seenText, `${where}: the menu's "Brands in this file" caption is mounted and was measured`);
  };
  // Brand (S3): Identity's two fields BY IDENTITY, typed into, with the Style guide in the preview beside them.
  const BRAND_CONTROLS = ['[data-p3="brand-name"]', '[data-p3="brand-namespace"]'].map(hooks.role);
  const measureBrand = async (page, where) => {
    // #2909: Brand is a Theme page; from the Components area the tab row holds no tabs, so the rail goes back first.
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await hooks.click(page.locator('[data-p3="tab-brand"]'));
    await hooks.need(page, '[data-p3="brand-levers"] [data-p3="brand-name"]');
    await hooks.need(page, '[data-p3="brand-style-guide"] [data-p3="specimen"]');
    await hooks.fill(page.locator('[data-p3="brand-name"]'), 'plugin-brand');
    const m = await measure(page, where);
    const seen = new Set(m.fields.map((f) => f.hook));
    for (const want of BRAND_CONTROLS) ok(seen.has(want), `${where}: the "${want}" control is mounted and was measured`);
  };

  /** From the start window just left, to Documentation › Style guides (#2909 IA v2 phase 1, Q667 A, Q2909.23 A): the old
   *  Build style guides page, now the rail's Documentation area in its settings-only mode, opened from the rail as a
   *  designer opens it and given a small file, with its Options opened, so every option group draws. #3717: the start window it left
   *  is removed first, so the page is measured without it (`settleStart`). */
  const openStyleGuides = async (page, tag) => {
    ok(await settleStart(page, false), `#3717 ${tag} / Documentation › Style guides: the start window is removed before the page is measured`);
    await hooks.need(page, '[data-p3="frame"]');   // the app view (Color › Palettes draws the two panes from S2)
    await hooks.click(page.locator('[data-p3="rail-documentation"]'));
    await hooks.need(page, '[data-p3="docs-guides"]');
    // The file's Docs record, which the host posts as the panel opens: without it each row's choice waits, off.
    await post(page, { type: 'doc-settings', settings: { panels: false, cover: null, styleGuide: null, specs: { choice: 'none', list: [] } } });
    await page.evaluate((c) => window.postMessage({ pluginMessage: { type: 'style-guide-catalog', catalog: c } }, '*'), SG_CATALOG);
    // Every option group drawn, so each is measured.
    await hooks.click(page.locator('[data-p3="docs-guides-options"]'));
    await hooks.need(page, '[data-p3="sg-options"]');
    await page.evaluate(() => document.fonts.ready);
  };

  if (DEFAULT && MIN) {
    for (const scheme of ['light', 'dark']) {
      for (const theme of ['light', 'dark']) {
        const tag = `${scheme} scheme / Figma ${theme}`;
        // DEFAULT size: the start moment, then every rail destination THIS host offers — read from the
        // rendered rail, so the plugin-only Components page is in the set without being named here.
        const { context, page, errors } = await openThemed(DEFAULT, scheme, theme);
        await post(page, { type: 'restore-input-empty' });
        await waitStart(page, true);
        ok(await settleStart(page, true), `#3717 ${tag} / start screen: the start window reaches its open end state before it is measured`);
        // Q-FR2 A: the list's two folded parts are open, so what is in them is measured too.
        await post(page, { type: 'scan-scope', scope: { pages: 1, page: 'Page 1', frames: [{ id: 'f1', name: 'Home', width: 1440, height: 900 }], frameCount: 1, selection: { count: 0, frames: false, first: null, ids: [] } } });
        for (const k of ['start-scan-open', 'start-paste-open']) await hooks.click(page.locator(`[data-p3="${k}"]`));
        await measure(page, `${tag} / start screen`);
        {
          // X4 A's canary: beside Import, disabled while the paste box is empty, a copy that is NOT disabled but carries
          // every computed style of it and of its label (its class and hook too). The label must be measured and fail
          // its bar unexempted, so an exemption keyed on anything but `:disabled` / `aria-disabled` fails here (#2174).
          const p = await page.evaluate(PLANT_CANARY, '[data-p3="start-import"]:disabled');
          const cp = p.planted ? await page.evaluate(LEGIBILITY) : null;
          await page.evaluate(() => { for (const n of document.querySelectorAll('[data-ccanary]')) n.remove(); });
          const rows = cp?.text.filter((r) => r.canary) ?? [];
          const v = { ...p, measured: rows.length, under: rows.filter((r) => r.ratio < barOf(r)).length, exempted: rows.filter(isExemptText).length, ratio: rows.length ? Math.min(...rows.map((r) => r.ratio)) : null };
          ok(p.planted && p.live && p.differ.length === 0 && v.measured > 0 && v.under > 0 && v.exempted === 0,
            `${tag} / start screen: the button exemption canary, a button with every computed style of the disabled Import (its class and hook too) that is not disabled, is not exempted and fails its bar — ${JSON.stringify(v)}`);
        }
        await hooks.click(page.locator('[data-p3="start-example"]').first());
        await waitStart(page, false);
        await openStyleGuides(page, tag);
        pagesSeen.add('style-guides');
        await measure(page, `${tag} / Documentation › Style guides`);
        // Back to the Theme area, whose tab row the sweep walks (#2909: a full-width page draws no tab row).
        await hooks.click(page.locator('[data-p3="rail-theme"]'));
        // The tabs, each by its tab hook and its levers' hook (UI redesign S8.2): Components moved off the Pages menu to
        // its own tab, so the plugin-only build controls are measured there, and every other moved tab with it, since
        // the menu now holds the Style guide alone.
        for (const [tab, levers, label] of TAB_SWEEP) {
          await hooks.click(page.locator(tab));
          await hooks.need(page, levers);
          await page.evaluate(() => document.fonts.ready);
          tabsSeen.add(hooks.role(tab));
          await measure(page, `${tag} / ${label}`);
          if (label === 'Layout') {
            // F1 A's canary: beside the disabled field, a copy that is NOT disabled but keeps its class, hook and,
            // inline, its colors. It must be measured and fail its bar unexempted, so an exemption widened to a class
            // or a hook fails here by name.
            const p = await page.evaluate(PLANT_CANARY, '[data-p3="bp-row"] input:disabled');
            const cp = p.planted ? await page.evaluate(LEGIBILITY) : null;
            await page.evaluate(() => { for (const n of document.querySelectorAll('[data-ccanary]')) n.remove(); });
            const cf = cp?.fields.find((f) => f.canary);
            ok(p.planted && p.live && p.differ.length === 0 && !!cf && fieldFails(cf) && !isExemptField(cf),
              `${tag} / Layout: the exemption canary, a field with every computed style of the disabled field (its class and hook too) that is not disabled, is not exempted and fails its bar — ${JSON.stringify({ ...p, measured: !!cf, ratio: cf?.ratio ?? null, exempted: cf ? isExemptField(cf) : null })}`);
          }
        }
        await measureBrand(page, `${tag} / Brand`);
        await measureBrandMenu(page, `${tag} / brand menu`);
        ok(errors.length === 0, `${tag}: no console errors across the sweep (${errors.slice(0, 1).join('') || 'none'})`);
        await context.close();
        // MIN size: what renders at the floor is not a subset of the default (#1041) — the rail folds
        // away and the start column reflows — so the two surfaces a designer lands on are measured there.
        const small = await openThemed(MIN, scheme, theme);
        await post(small.page, { type: 'restore-input-empty' });
        await waitStart(small.page, true);
        ok(await settleStart(small.page, true), `#3717 ${tag} / start screen @ ${MIN.width}×${MIN.height}: the start window reaches its open end state before it is measured`);
        await measure(small.page, `${tag} / start screen @ ${MIN.width}×${MIN.height}`);
        await hooks.click(small.page.locator('[data-p3="start-example"]').first());
        await waitStart(small.page, false);
        ok(await settleStart(small.page, false), `#3717 ${tag} / editor @ ${MIN.width}×${MIN.height}: the start window is removed before the editor is measured`);
        await measure(small.page, `${tag} / editor @ ${MIN.width}×${MIN.height}`);
        await small.context.close();
      }
    }
  }
  // REPRESENTED, not counted: the build controls only this bundle has must be among those measured. Since S8.2 they are
  // the Components TAB's (its Build button and set choices); the plugin's one page outside the tabs, Build style guides,
  // must be measured too (the old Style guide page, the Pages menu's, until H12).
  ok(tabsSeen.has(hooks.role('[data-p3="rail-components"]')), `the Components area (#2909: a rail area of its own) was measured (saw ${[...tabsSeen].join(', ') || 'no tabs'})`);
  ok(pagesSeen.has('style-guides'), `Documentation › Style guides, the plugin's page outside the Theme tabs, was measured (saw ${[...pagesSeen].join(', ') || 'no pages'})`);
  ok(textTotal >= SWEEP_TEXT_FLOOR, `measured ${textTotal} text nodes across the panel sweep (floor ${SWEEP_TEXT_FLOOR})`);
  ok(fieldTotal >= SWEEP_FIELD_FLOOR, `measured ${fieldTotal} form controls across the panel sweep (floor ${SWEEP_FIELD_FLOOR})`);
  // F1 A, counted: Layout's first breakpoint field is disabled by design (D13), so every Layout tab measured must exempt it.
  const layoutTags = [];
  for (const scheme of ['light', 'dark']) for (const theme of ['light', 'dark']) layoutTags.push(`${scheme} scheme / Figma ${theme} / Layout`);
  const missed = layoutTags.filter((t) => !FIELD_EXEMPTIONS.some(([w, hk]) => w === t && hk === 'bp-input'));
  ok(missed.length === 0, `every Layout tab measured exempted its disabled first breakpoint field from the field bar (F1 A) — exempted ${FIELD_EXEMPTIONS.length}${missed.length ? `; none in ${missed.join(', ')}` : ''}`);
  console.log(`  Contrast exemption (inactive fields, WCAG 2.2 SC 1.4.3; F1 A): ${FIELD_EXEMPTIONS.length} field(s) exempted in ${new Set(FIELD_EXEMPTIONS.map(([w]) => w)).size} state(s).`);
  // X4 A, counted: the start moment draws Import disabled (the paste box is empty), so every start moment measured must
  // exempt its label.
  const startTags = [];
  for (const scheme of ['light', 'dark']) for (const theme of ['light', 'dark']) startTags.push(`${scheme} scheme / Figma ${theme} / start screen`);
  const noImport = startTags.filter((t) => !BUTTON_EXEMPTIONS.some(([w, hk]) => w === t && hk === 'start-import'));
  ok(noImport.length === 0, `every start moment measured exempted the disabled Import button's label (X4 A) — exempted ${BUTTON_EXEMPTIONS.length}${noImport.length ? `; none in ${noImport.join(', ')}` : ''}`);
  console.log(`  Contrast exemption (inactive buttons, WCAG 2.2 SC 1.4.3; X4 A): ${BUTTON_EXEMPTIONS.length} label(s) exempted in ${new Set(BUTTON_EXEMPTIONS.map(([w]) => w)).size} state(s): ${[...new Set(BUTTON_EXEMPTIONS.map(([w, h]) => `${w} (${h})`))].join(', ')}.`);
  console.log(`  ${pagesSeen.size} menu page(s) and ${tabsSeen.size} tabs × 2 schemes × 2 Figma themes, plus the start moment at both sizes: ${textTotal} text nodes, ${fieldTotal} form controls.`);
  console.log(`  Lowest chrome text: ${worst.ratio}:1 — ${worst.where}`);
  console.log(`  Unparsed colors: ${unparsedTotal} (every one fails by name).`);
}

// ── §8b — names a screen reader can tell apart: the file review's rows and the Tokens tables (#6336, #6337) ──────
//
// The review drew four buttons named "Confirm", and Tokens up to 15 tables with no name. EXPECTED is typed here (the picks'
// words) or read off the visible heading above each table; ACTUAL is Chromium's own accessibility tree, never the markup's
// attributes. One source draws Tokens on both hosts, so the panel answers for the web too.
//
// MUTATIONS, each failing here by name: the row's `role` and `aria-labelledby` dropped → `#6336 each row …`; the button's
// `aria-label` dropped → `#6336 every Confirm …`; the table's `aria-labelledby` dropped → `#6337 …`.
console.log('\n8b. the file review and the Tokens tables have names (#6336, #6337)');
{
  const made = spawnSync('npx', ['tsx', 'start-fixture.ts'], { cwd: resolve(HERE, '../studio'), encoding: 'utf8', maxBuffer: 1 << 26 });
  const tree = async (page) => {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    await cdp.detach();
    return nodes.filter((n) => !n.ignored).map((n) => ({ role: n.role?.value, name: n.name?.value ?? '' }));
  };
  {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input-empty' });
    await waitStart(page, true);
    await openScan(hooks, page);
    await hooks.click(page.locator('[data-p3="scan-scope-file"]'));
    await hooks.click(page.locator('[data-p3="review-from-file"]'));
    await post(page, { type: 'scan-result', report: JSON.parse(made.stdout || '{}'), fileName: 'Checkout' });
    await hooks.need(page, '[data-p3="review-confirm"]');
    const ax = await tree(page);
    const PICKS = ['Primary brand color', 'Accent color', 'Action palette', 'Density'];
    const groups = ax.filter((n) => n.role === 'group').map((n) => n.name);
    const confirms = ax.filter((n) => n.role === 'button' && /^Confirm/.test(n.name)).map((n) => n.name);
    ok(PICKS.every((k) => groups.filter((g) => g === k).length === 1), `#6336 each row to check is a group named by its heading — ${JSON.stringify(groups.filter(Boolean))}`);
    ok(JSON.stringify(confirms) === JSON.stringify(PICKS.map((k) => `Confirm, ${k}`)), `#6336 every Confirm says what it confirms — ${JSON.stringify(confirms)}`);
    ok(errors.length === 0, `#6336: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await hooks.click(page.locator('[data-p3="rail-tokens"]'));
    for (const tier of ['[data-p3="token-tier-primitive"]', '[data-p3="token-tier-semantic"]']) {
      await hooks.click(page.locator(tier));
      const titles = await page.evaluate(() => [...document.querySelectorAll('table.toktable')].map((t) => t.closest('.psec').querySelector('[data-p3="section-title"]').textContent));
      const names = (await tree(page)).filter((n) => n.role === 'table').map((n) => n.name);
      ok(titles.length >= 3 && new Set(titles).size === titles.length && JSON.stringify(names).toLowerCase() === JSON.stringify(titles).toLowerCase(),   // the stylesheet sets the titles in capitals
        `#6337 each Tokens table is named by the title above it (${tier.includes('primitive') ? 'Primitives' : 'Semantics'}) — ${JSON.stringify(names)}`);
    }
    await page.close();
  }
}

// ── §9 — a library file opens to the library home; one X on the start window (#2879) ─────────────────
// The owner's Q485 C and Q613 A. EXPECTED is what a designer sees, typed here: a home or the start window, the editor or
// none of it. Outgoing messages are read off the bus (the UI's `parent.postMessage` lands on this top-level window), so
// "the X loads no brand" is asserted twice: nothing a brand drives is drawn, and nothing a brand drives is posted.
console.log('\n9. a library file opens to the library home; the X opens the file without a brand (#2879)');
const LIB = { name: 'Product Library', versions: ['0.237.0'], instances: 12, bindings: 0, styles: 0 };
const readHome = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  return {
    layout: q('[data-p3="frame"]')?.dataset.layout ?? null,
    kind: q('[data-p3="home"]')?.dataset.kind ?? null,
    start: !!q('[data-p3="review-page"]'),
    editorTabs: [...document.querySelectorAll('[data-p3="tab-row"] [role="tab"]')].filter((t) => t.getClientRects().length > 0).length,
    brandSel: q('[data-p3="brand-switcher"]')?.isConnected ? q('[data-p3="brand-switcher"]').textContent : null,
    // #2909: the plugin's one write is Update file (it replaced Apply Theme on the bar).
    apply: !!q('[data-p3="update-file"]')?.isConnected,
    title: q('[data-p3="home-title"]')?.textContent ?? null,
  };
});
/** Every message type the UI posts from now on. */
const spy = (page) => page.evaluate(() => {
  window.__sent = [];
  window.addEventListener('message', (e) => { const t = e.data?.pluginMessage?.type; if (typeof t === 'string') window.__sent.push(t); });
});
const sent = (page) => page.evaluate(() => window.__sent ?? []);
/** What a brand drives: a write to the file, or the start of one. */
const BRAND_WRITES = ['apply-theme', 'build-components', 'prune', 'file-setup', 'style-guide'];
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input-reading' });
  await page.waitForFunction(() => document.querySelector('[data-p3="home"]')?.dataset.kind === 'reading', null, { timeout: 4000 }).catch(() => {});
  let r = await readHome(page);
  ok(r.layout === 'home' && r.kind === 'reading' && !r.start && r.editorTabs === 0, `while the host reads the file: "Reading this file", no start window, no editor — ${JSON.stringify(r)}`);
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => document.querySelector('[data-p3="home"]')?.dataset.kind === 'library', null, { timeout: 4000 }).catch(() => {});
  r = await readHome(page);
  ok(r.layout === 'home' && r.kind === 'library' && !r.start, `library file opens to the library home, no start window — ${JSON.stringify(r)}`);
  ok(r.editorTabs === 0 && r.brandSel === null && !r.apply && r.title === 'Product Library',
    `the library home shows no editor, no brand switcher and no Update file, and names the library — ${JSON.stringify(r)}`);
  ok(!(await waitStart(page, true)), 'and the start window does not open behind it');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  // A new file: reading, then Start. There is no dialog and no X (#5345 1b), and every other area is held.
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-reading' });
  await post(page, { type: 'restore-input-empty' });
  ok(await waitStart(page, true), 'reading, then restore-input-empty, opens Start');
  await spy(page);
  const held = await page.evaluate(() => ({
    dialog: !!document.querySelector('.p3-start, .p3-scrim-start'),
    held: ['rail-theme', 'rail-components', 'rail-remap', 'rail-export'].map((k) => document.querySelector(`[data-p3="${k}"]`)?.getAttribute('aria-disabled')),
    startLive: document.querySelector('[data-p3="rail-start"]')?.getAttribute('aria-disabled') ?? null,
  }));
  ok(!held.dialog && held.held.every((v) => v === 'true') && held.startLive === null, `the first run has no dialog, holds Theme, Components and Export, and keeps Start live — ${JSON.stringify(held)}`);
  await page.locator('[data-p3="rail-theme"]').dispatchEvent('click');   // held (aria-disabled), so a real click would wait
  const stay = await readStart(page);
  const writes = (await sent(page)).filter((t) => BRAND_WRITES.includes(t));
  ok(stay.start && writes.length === 0, `a held area does not open, and nothing is written — ${JSON.stringify({ start: stay.start, writes })}`);
  await page.close();
}
// #4882 PR 11 (Q-DX11 A), #7131: Docs in a file that only uses the library: Specs' part for what is selected, alone. The words and every
// state are typed here. Mutations: keep the watch on as the home goes → `using/leaving`; the file read as one with a list → `using/a placed copy`; leave
// the section its inherited color → `using/dark`.
{
  const { page, errors } = await openPanel({ width: 380, height: 760 });
  const read = () => page.evaluate(() => {
    const q = (k) => document.querySelector(`[data-p3="${k}"]`), said = (k) => (q(k)?.checkVisibility() ? q(k).textContent : null);
    return { docs: [...document.querySelectorAll('[data-p3="home"] button[data-p3^="docs-"]')].filter((n) => n.checkVisibility()).map((n) => n.dataset.p3), name: said('docs-pick-name'), line: said('docs-pick-line'), off: q('docs-pick-draw')?.getAttribute('aria-disabled') ?? null,
      rows: [...document.querySelectorAll('[data-p3="draw-dialog"] dl > div')].filter((n) => n.checkVisibility()).map((n) => n.textContent), status: said('draw-status'), done: !!q('draw-done'), focus: document.activeElement?.dataset?.p3 ?? null };
  });
  const until = async (f) => { for (let i = 0; i < 40; i++) { const r = await read(); if (f(r)) return r; await page.waitForTimeout(50); } return read(); };
  const pick = (x) => post(page, { type: 'sheet-pick', pick: x });
  await page.evaluate(() => { window.__said = []; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m && ['sheet-watch', 'draw-sheet', 'doc-settings-save'].includes(m.type)) window.__said.push(m); }); });
  const asked = (type) => page.evaluate((t) => window.__said.filter((m) => m.type === t), type);
  // #7011: `postMessage` is delivered as a later task, so the panel can be drawn before what it sent is read. Wait for the
  // message, then assert: one that never comes is read after the wait, and fails its arm by name.
  const sent = async (type, f) => { for (let i = 0; i < 40; i++) { const all = await asked(type); if (f(all)) return all; await page.waitForTimeout(50); } return asked(type); };
  await post(page, { type: 'doc-settings', settings: { panels: false, cover: null, styleGuide: null } });
  await post(page, { type: 'restore-input-library', library: LIB });
  await hooks.need(page, '[data-p3="library-docs"]');
  await pick({ picked: null, none: 'nothing' });
  let r = await until((x) => x.name === 'Nothing selected');
  ok(JSON.stringify(r.docs) === '["docs-pick-draw","docs-sheet-unwritten"]' && r.line === 'Select a component in Figma.' && r.off === 'true', `#7131 using/nothing selected: Docs is the second part and the notes alone, and it says what to do — ${JSON.stringify(r)}`);
  ok(JSON.stringify(await sent('sheet-watch', (all) => all.length > 0)) === '[{"type":"sheet-watch","on":true}]', '#7131 using/the selection is followed while the home shows');
  const size = () => page.evaluate(() => { const b = document.querySelector('[data-p3="library-docs-specs"]').getBoundingClientRect(), g = document.querySelector('[data-p3="docs-pick-draw"]').getBoundingClientRect(), home = document.querySelector('[data-p3="home"]'); return JSON.stringify([b.height, g.top - b.top, g.width, home.scrollWidth - home.clientWidth]); });
  const first = await size();
  const card = { layer: '3:1', id: '3:2', name: 'Button', ours: true, library: true, copy: true, drawn: false };
  await pick({ picked: card });
  r = await until((x) => x.name === 'Button');
  ok(r.line === 'Selected in Figma: a copy from a library. Nothing in this file redraws its sheet later.' && r.off === null, `#7131 using/a placed copy: its name, and that nothing here redraws its sheet — ${JSON.stringify(r)}`);
  const sizes = [await size()];
  for (const x of [{ picked: { ...card, library: false, ours: false, name: 'Marketing/Hero banner with image and two actions' } }, { picked: { ...card, library: false, lead: 'button', copy: undefined, page: 'Button' } }, { picked: null, none: 'detached' }]) { await pick(x); await page.waitForTimeout(80); sizes.push(await size()); }
  ok(sizes.every((x) => x === first) && JSON.parse(first)[3] <= 0, `#7131 using/still: at 380 nothing moves as the selection does, and nothing runs off the side — ${JSON.stringify([first, sizes])}`);
  await pick({ picked: card });
  await until((x) => x.name === 'Button');
  await hooks.click(page.locator('[data-p3="docs-pick-draw"]'));
  r = await until((x) => x.rows.length > 0);
  ok(JSON.stringify(r.rows) === JSON.stringify(['WhereOn this page, to the right of everything.', 'FirstSaves a version of this file.', 'AfterwardNothing in this file redraws it. Draw it again after a change.']), `#7131 using/the dialog has no list to ask about — ${JSON.stringify(r.rows)}`);
  await hooks.click(page.locator('[data-p3="draw-go"]'));
  await pick({ picked: { ...card, id: '4:2', layer: '4:1', name: 'Dialog' } });
  r = await until((x) => x.status?.startsWith('Drawing the sheet…'));
  ok(JSON.stringify(await sent('draw-sheet', (all) => all.length > 0)) === JSON.stringify([{ type: 'draw-sheet', of: { layer: '3:1', id: '3:2' } }]), `#7131 using/one press draws the one it opened for, once — ${JSON.stringify(await asked('draw-sheet'))}`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, sheet: '9:9', headline: '✓ drew 1 sheet', summary: 'Drew a sheet for the selected component.', lines: ['Drew a sheet for the selected component.'], causes: [] });
  r = await until((x) => x.done);
  ok(r.status === 'Drawn on this page, to the right of everything.' && r.focus === 'draw-done', `#7131 using/drawn: the dialog says where, and has the focus — ${JSON.stringify(r)}`);
  await hooks.click(page.locator('[data-p3="draw-done"]'));
  await hooks.click(page.locator('[data-p3="docs-sheet-unwritten"]'));
  const kept = (await sent('doc-settings-save', (all) => all.length > 0)).map((m) => m.settings.sheetLeaveOut);
  ok(JSON.stringify(kept) === '[true]', `#4882 using/the space for notes can be left off — ${JSON.stringify(kept)}`);
  await hooks.click(page.locator('[data-p3="home-start"]'));
  await waitStart(page, true);
  ok((await sent('sheet-watch', (all) => all.at(-1)?.on === false)).at(-1)?.on === false && !(await page.locator('[data-p3="library-docs"]').count()), '#4882 using/leaving the home stops following the selection');
  ok(errors.length === 0, `#7131 using/no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 380, height: 760 } });
  await page.goto(`${ORIGIN}/?figma=dark`);
  await page.waitForSelector('#app', { state: 'attached' });
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForSelector('[data-p3="docs-pick-name"]', { state: 'visible', timeout: 4000 }).catch(() => {});
  const inks = await page.evaluate(() => ['home-title', 'docs-pick-name'].map((k) => getComputedStyle(document.querySelector(`[data-p3="${k}"]`)).color));
  ok(inks[0] === inks[1], `#4882 using/dark: a name in Docs has the home's own ink — ${JSON.stringify(inks)}`);
  await page.close();
}
{
  // The library home's button goes to Start (Q5345.7 A).
  const { page } = await openPanel();
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => document.querySelector('[data-p3="home"]')?.dataset.kind === 'library', null, { timeout: 4000 }).catch(() => {});
  await hooks.click(page.locator('[data-p3="home-start"]'));
  const w = await waitStart(page, true); const rh = await readHome(page); ok(w && rh.layout !== 'home', `the library home's button leaves the home for Start — ${JSON.stringify({ w, rh })}`);
  // The file uses the library's theme and holds none, so Start offers its scan and claims no theme (Q-SR1 A).
  await post(page, { type: 'scan-scope', scope: { pages: 1, page: 'Page 1', frames: [{ id: 'f1', name: 'Home', width: 1440, height: 900 }], frameCount: 1, selection: { count: 0, frames: false, first: null, ids: [] } } });
  await page.waitForTimeout(100);
  const s = await page.evaluate(() => ({ scan: !!document.querySelector('[data-p3="start-scan-open"]')?.checkVisibility(), themed: document.querySelector('[data-p3="review-themed"]')?.textContent ?? null, focus: document.activeElement?.getAttribute('data-p3') ?? null }));
  ok(s.scan && s.themed === null, `from the library home, Start offers "From this Figma file" and does not say the file has a theme — ${JSON.stringify(s)}`);
  ok(s.focus === 'rail-start', `the home's button hands focus to Start's tile, not to the page body — ${JSON.stringify(s)}`);
  await page.close();
}
{
  // The #1197 guard: a library answer after the designer chose a brand changes nothing.
  const { page } = await openPanel();
  await openStartFromMenu(page);
  await hooks.click(page.locator('[data-p3="start-example"][data-example="aurora"]'));   // #5345 step 2: an example is Start's, not the menu's
  if (await waitStartGuard(page)) await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
  await post(page, { type: 'restore-input-reading' });
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForTimeout(200);
  await toTheme(hooks, page);
  const r = await readHome(page);
  ok(r.layout !== 'home' && r.editorTabs > 0 && (r.brandSel ?? '').toLowerCase().includes('aurora'),
    `a library answer after a choice keeps the chosen brand, no home — ${JSON.stringify(r)}`);
  await page.close();
}
{
  // What the page uses, in the home's words, per kind of evidence. Typed here.
  const { page } = await openPanel();
  for (const [use, want] of [
    [{ instances: 142, bindings: 318, styles: 6 }, 'This page uses 142 instances, 318 variable bindings and 6 styles from it. The file has no Prism3 variables of its own.'],
    [{ instances: 12, bindings: 0, styles: 1 }, 'This page uses 12 instances and 1 style from it. The file has no Prism3 variables of its own.'],
    [{ instances: 0, bindings: 0, styles: 2 }, 'This page uses 2 styles from it. The file has no Prism3 variables of its own.'],
  ]) {
    await post(page, { type: 'restore-input-library', library: { ...LIB, ...use } });
    const got = await page.waitForFunction((w) => document.querySelector('[data-p3="home-line"]')?.textContent === w, want, { timeout: 2000 }).then(() => want, () => page.locator('[data-p3="home-line"]').textContent());
    ok(got === want, `the library home says "${want}" — got "${got}"`);
    await page.reload(); await page.waitForSelector('[data-p3="frame"]');
  }
  await page.close();
}
{
  // A brand file never sees a home: the §2 guard, once more with the library message in play.
  const { page } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await page.waitForTimeout(200);
  const r = await readHome(page);
  ok(r.layout !== 'home' && r.editorTabs > 0 && (r.brandSel ?? '').includes('restored-brand'), `a file with a saved brand opens to the editor, no home — ${JSON.stringify(r)}`);
  await page.close();
}
{
  // #2879 (Q613 4 A): the library home's Rebind card. The wireframe's words, typed here; the prompt is DRAFT. An agent does
  // the rebind, so the button waits for the link, and only copies.
  const { page } = await openPanel();
  const link = (on) => ({ type: 'agent-link-state', state: { on, pollMs: 2000, transports: { mailbox: on, bridge: false }, lastCommand: null, inboxError: null } });
  await page.evaluate(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied.push(t); } } }); });
  await post(page, link(false));
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => !!document.querySelector('[data-p3="home-rebind-copy"]'), null, { timeout: 4000 }).catch(() => {});
  const read = () => page.evaluate(() => {
    const b = document.querySelector('[data-p3="home-rebind-copy"]'), at = (h) => document.querySelector(`[data-p3="${h}"]`);
    return { shown: !!at('home-rebind-card')?.checkVisibility(), text: at('home-rebind-text')?.textContent ?? null, button: b?.textContent ?? null, off: b?.disabled ?? null,
      says: at('home-rebind-says')?.textContent ?? null, described: document.getElementById(b?.getAttribute('aria-describedby') ?? '')?.textContent ?? null, copied: window.__copied };
  });
  let r = await read();
  const name = LIB.name;
  ok(r.shown && r.text === `Moves layers from another library onto ${name}, screen by screen, keeping every instance attached. An agent runs it through the agent link.` && r.button === 'Copy rebind prompt',
    `rebind: the library home offers it, in the wireframe's words with the library's name — ${JSON.stringify(r)}`);
  ok(r.off === true && r.says === 'Turn on the agent link to rebind.' && r.described === r.says, `rebind/off: with the link off the button is unavailable, and its description says why — ${JSON.stringify(r)}`);
  await post(page, link(true));
  r = await read();
  ok(r.off === false && r.says === '', `rebind/on: with the link on the button can be pressed — ${JSON.stringify(r)}`);
  await hooks.click(page.locator('[data-p3="home-rebind-copy"]'));
  await page.waitForFunction(() => document.querySelector('[data-p3="home-rebind-says"]')?.textContent !== '', null, { timeout: 2000 }).catch(() => {});
  r = await read();
  ok(JSON.stringify(r.copied) === JSON.stringify([`Use the prism3-rebind skill to move this Figma file's layers from another library onto ${name}, screen by screen, keeping every instance attached. Work through the Prism3 agent link.`])
    && r.says === 'Copied — paste it to your agent.', `rebind/copy: a press copies the prompt and says so — ${JSON.stringify(r)}`);
  await page.close();
}
{
  // The home's agent-link switch: the same request as the tile, the same published state, and the #2961 strip still works.
  const { page } = await openPanel();
  const link = (on) => ({ type: 'agent-link-state', state: { on, pollMs: 2000, transports: { mailbox: on, bridge: false }, lastCommand: null, inboxError: null } });
  await post(page, link(false));
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => document.querySelector('[data-p3="home"]')?.dataset.kind === 'library', null, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => {
    window.__links = [];
    window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m && (m.type === 'agent-link' || m.type === 'minimize-ui')) window.__links.push(m); });
  });
  await hooks.click(page.locator('[data-p3="home-agent-switch"]'));
  // A message on the bus arrives as a task, after the click returns.
  const settle = (n) => page.waitForFunction((k) => window.__links.length >= k, n, { timeout: 2000 }).catch(() => {});
  await settle(1);
  let links = await page.evaluate(() => window.__links);
  ok(links.length === 1 && links[0].type === 'agent-link' && links[0].on === true, `the home's switch asks the main thread to turn the link on, as the tile does — ${JSON.stringify(links)}`);
  const read = () => page.evaluate(() => ({ sw: document.querySelector('[data-p3="home-agent-switch"]')?.getAttribute('aria-checked'), tile: document.querySelector('[data-p3="agent-toggle"]')?.getAttribute('aria-checked'),
    min: !!document.querySelector('[data-p3="agent-minimize"]') && !document.querySelector('[data-p3="agent-minimize"]').hidden, strip: !document.querySelector('[data-p3="agent-strip"]')?.hidden }));
  let s = await read();
  ok(s.sw === 'false' && s.tile === 'false', `until the main thread answers, both still read off — ${JSON.stringify(s)}`);
  await post(page, link(true));
  s = await read();
  ok(s.sw === 'true' && s.tile === 'true' && s.min, `the published state turns both on, and Minimize shows beside the tile (#2961) — ${JSON.stringify(s)}`);
  await hooks.click(page.locator('[data-p3="agent-minimize"]'));
  await settle(2);
  await post(page, { type: 'ui-minimized', minimized: true });
  await page.waitForFunction(() => !document.querySelector('[data-p3="agent-strip"]')?.hidden, null, { timeout: 2000 }).catch(() => {});
  s = await read();
  links = await page.evaluate(() => window.__links);
  ok(links.some((m) => m.type === 'minimize-ui' && m.minimized === true) && s.strip, `Minimize still asks for the strip from the library home, and the strip draws (#2961) — ${JSON.stringify(s)}`);
  await post(page, { type: 'ui-minimized', minimized: false });
  await page.waitForFunction(() => !!document.querySelector('[data-p3="agent-strip"]')?.hidden, null, { timeout: 2000 }).catch(() => {});
  await hooks.click(page.locator('[data-p3="agent-toggle"]'));
  await settle(3);
  links = await page.evaluate(() => window.__links);
  ok(links.at(-1)?.type === 'agent-link' && links.at(-1)?.on === false, `the tile turns it off through the same request — ${JSON.stringify(links.at(-1))}`);
  await page.close();
}
{
  // #2368 (owner decision A), #5866: an agent's write is said by the Agent toggle's tooltip and description, from an agent-started
  // that carries busy until the link state that publishes that command's result; agent-finished alone does not end it.
  const { page } = await openPanel();
  const state = (last) => ({ type: 'agent-link-state', state: { on: true, pollMs: 2000, transports: { mailbox: true, bridge: false }, lastCommand: last, inboxError: null } });
  await post(page, state(null));
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => !!document.querySelector('[data-p3="rail-agent"] [data-p3="agent-toggle"]'), null, { timeout: 4000 }).catch(() => {});
  const read = () => page.evaluate(() => {
    const sw = document.querySelector('[data-p3="rail-agent"] [data-p3="agent-toggle"]'), d = sw?.getAttribute('aria-describedby');
    return { drawn: !!sw && sw.getClientRects().length > 0, tip: document.querySelector('[data-p3="agent-toggle-tip"]')?.textContent ?? null, desc: d ? document.getElementById(d)?.textContent ?? null : null };
  });
  const LINE = 'Agent running Style guides — closing Prism3 now stops it partway.';
  let s = await read();
  ok(s.drawn && s.tip === 'Agent on' && s.desc === null, `#2368 busy/idle: Agent is on the library home's rail, with nothing to add while nothing runs — ${JSON.stringify(s)}`);
  await post(page, { type: 'agent-started', id: 'sg-1', cmd: 'status' });
  s = await read();
  ok(s.desc === null, `#2368 busy/quiet: a command started without busy (a read) says nothing — ${JSON.stringify(s)}`);
  await post(page, { type: 'agent-started', id: 'sg-2', cmd: 'style-guide', busy: true });
  s = await read();
  ok(s.tip === LINE && s.desc === LINE, `#2368 busy/drawn: a write's start makes its line the toggle's tooltip and description — ${JSON.stringify(s)}`);
  await post(page, { type: 'agent-finished', id: 'sg-2', cmd: 'style-guide' });
  await post(page, state({ id: 'sg-1', cmd: 'status', ok: true, finishedAt: new Date().toISOString(), headline: '' }));
  s = await read();
  ok(s.desc === LINE, `#2368 busy/until-result: agent-finished, and another command's result, leave it — ${JSON.stringify(s)}`);
  await post(page, state({ id: 'sg-2', cmd: 'style-guide', ok: true, finishedAt: new Date().toISOString(), headline: '✓ 41 tables drawn' }));
  s = await read();
  ok(s.tip === 'Agent on' && s.desc === null, `#2368 busy/done: the link state publishing its result returns the toggle to idle — ${JSON.stringify(s)}`);
  await page.close();
}
{
  // #5866: a library home hides the rail's pages, so in the least window (380 × 420) its rail has room: nothing is folded and
  // Agent keeps its word. The rail's own box never changes there, only the pages', so it has to watch them.
  // MUTATION: `ro.observe(areas)` dropped from `rail.ts` → this check, by name.
  const { page } = await openPanel({ width: 380, height: 420 });
  await post(page, { type: 'restore-input-library', library: LIB });
  await page.waitForFunction(() => document.querySelector('[data-p3="home"]')?.dataset.kind === 'library' && !!document.querySelector('[data-p3="agent-toggle"]'), null, { timeout: 4000 }).catch(() => {});
  const fits = await page.waitForFunction(() => !document.querySelector('[data-p3="rail-more"]')?.getClientRects().length && !!document.querySelector('[data-p3="agent-toggle"] .p3-tile-label')?.getClientRects().length, null, { timeout: 2000 }).then(() => true, () => false);
  const rail = await page.evaluate(() => ({ kind: document.querySelector('[data-p3="home"]')?.dataset.kind ?? null, ...document.querySelector('[data-p3="rail"]')?.dataset }));
  ok(rail.kind === 'library' && fits, `#5866 a library home at 380 × 420 folds nothing in its rail, and Agent keeps its word — ${JSON.stringify(rail)}`);
  await page.close();
}

// ── §10 — the motion editor in the panel (#4571 PR 7, Q-ME4 A: the plugin on the same UI) ───────────────────────
// Two plugin-only facts about the motion editor that no web suite reaches. (1) A brand comes into the panel from the
// file (`restore-input`, the host's read of what Apply Theme stored), never from localStorage, so the motion edits a
// file holds (a preset slot, a brand curve, a track override) must come back on Theme › Motion. (2) The panel is
// smaller than a browser: 1280×900 by default, resizable to 380×420 (`MIN_SIZE`), and between those the levers pane is
// snug (under 480 wide) and below 560 the frame is narrow (Settings or Preview). At each size every motion control is
// measured where a designer would use it: no page scroll sideways, every preset and easing picker showing its token
// and value whole, every timeline row inside the stage, Compare's sides inside it, and the track panel's controls inside
// the panel with its "this element or everywhere" question asked.
//
// Independence (docs/34): EXPECTED is typed here: the edits the file holds, and what a designer reads for them
// ("duration.slow · 500ms" at standard tempo, the curve's four numbers, "pop · 100ms"). ACTUAL is the built bundle's
// DOM. Nothing reads the panel's state or calls the engine.
//
// MUTATIONS, each failing here by name: the snug rule for the preset and easing rows dropped (chrome.css) → `#4571 PR 7
// 760×900: every preset and easing picker shows its token and value whole`; the timeline's container rule dropped
// (styles.css) → `#4571 PR 7 380×640: every timeline row sits inside the stage`; Compare's column floor back at a bare
// 240px → `#4571 PR 7 380×640: with Compare on, both sides sit inside the stage`.
console.log('\n10. the motion editor: a file\'s motion edits come back, and every motion control holds at panel sizes (#4571)');
{
  const MOTION_BRAND = { ...REF_LEGACY_BRAND, motionPersonality: {
    presets: { surface: { duration: 'duration.slow' } },
    curves: { brisk: [0.3, 0, 0.1, 1] },
    patterns: { 'toast/enter': { 'toast.transform': { preset: 'preset.pop' } } },
  } };
  const pickerWhole = (page) => page.evaluate(() => [...document.querySelectorAll('[data-p3="preset-pick"], [data-p3="easing-pick"]')]
    .filter((b) => b.getClientRects().length > 0)
    .map((b) => { const l = b.querySelector('.p3-btn-label') ?? b; return { text: l.textContent, cut: l.scrollWidth > l.clientWidth + 1 }; }));
  /** Every element under `root` whose box runs past `box` (each a selector, the first match), or past the viewport. */
  const outside = (page, root, box) => page.evaluate(([r, b]) => {
    const B = document.querySelector(b)?.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    if (!B) return null;
    return [...document.querySelectorAll(r)].filter((e) => e.getClientRects().length > 0).flatMap((e) => {
      const x = e.getBoundingClientRect();
      return x.right > Math.min(B.right, vw) + 1 || x.left < Math.max(B.left, 0) - 1 ? [`${e.dataset.p3 ?? e.className} ${Math.round(x.left)}–${Math.round(x.right)} in ${Math.round(B.left)}–${Math.round(Math.min(B.right, vw))}`] : [];
    });
  }, [root, box]);
  const hOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const vp of [{ width: 1280, height: 900 }, { width: 760, height: 900 }, { width: 380, height: 640 }]) {
    const at = `#4571 PR 7 ${vp.width}×${vp.height}`;
    const { page, errors } = await openPanel(vp);
    await post(page, { type: 'restore-input', input: MOTION_BRAND });
    ok(await waitStart(page, false), `${at}: a file holding motion edits opens in the editor`);
    const narrow = await page.evaluate(() => document.querySelector('[data-p3="frame"]')?.dataset.w === 'narrow');
    ok(narrow === (vp.width < 560), `${at}: the frame is at the ${vp.width < 560 ? 'narrow' : 'wide'} tier`);
    if (narrow) await hooks.selectOption(page.locator('[data-p3="tab-select"]'), 'motion');
    else await hooks.click(page.locator('[data-p3="tab-motion"]'));
    await hooks.need(page, '[data-p3="motion-levers"]');
    // (1) the file's edits, as All details draws them (#5484, Q-MO7 A).
    await hooks.click(page.locator('[data-p3="motion-details"]'));
    await hooks.need(page, '[data-p3="motion-details-back"]');
    const levers = await page.evaluate(() => {
      const row = document.querySelector('[data-p3="preset-row"][data-preset="surface"]');
      const curve = document.querySelector('[data-p3="curve-row"]');
      return {
        duration: row?.querySelector('[data-p3="preset-pick"][data-half="own"][data-slot="duration"] .p3-btn-label')?.textContent ?? null,
        reset: !!row?.querySelector('[data-p3="preset-reset"]'),
        // The curve's name as a designer reads it: its token, `motion.easing.<name>`, in its heading.
        curve: curve ? [curve.querySelector('.p3-preset-head')?.textContent?.match(/motion\.easing\.([a-z0-9-]+)/)?.[1] ?? null,
          ...[...curve.querySelectorAll('[data-p3="curve-num"]')].map((i) => i.value)] : null,
      };
    });
    ok(levers.duration === 'duration.slow · 500ms' && levers.reset, `${at}: the file's surface duration is the preset's, with its Reset — ${JSON.stringify(levers)}`);
    ok(JSON.stringify(levers.curve) === '["brisk","0.3","0","0.1","1"]', `${at}: the file's brand curve, by name and its four numbers — ${JSON.stringify(levers.curve)}`);
    // The curve editor at this size: a real pointer drag of handle 1 to (0.5, 0) on its plot writes that point.
    await hooks.scrollIntoView(page.locator('[data-p3="curve-handle"][data-curve="brisk"][data-handle="1"]'));
    const h1 = await page.locator('[data-p3="curve-handle"][data-curve="brisk"][data-handle="1"]').boundingBox();
    const end = await page.evaluate(() => {
      const p = new DOMPoint(50, 100).matrixTransform(document.querySelector('[data-p3="curve-row"][data-curve="brisk"] svg.p3-curve-edit').getScreenCTM());
      return { x: p.x, y: p.y };
    });
    await page.mouse.move(h1.x + h1.width / 2, h1.y + h1.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => document.querySelector('[data-p3="curve-row"][data-curve="brisk"] [data-p3="curve-num"]')?.value === '0.5', null, { timeout: 5000 }).catch(() => {});
    const dragged = await page.evaluate(() => [...document.querySelectorAll('[data-p3="curve-row"][data-curve="brisk"] [data-p3="curve-num"]')].map((i) => i.value));
    ok(JSON.stringify(dragged) === '["0.5","0","0.1","1"]', `${at}: dragging the curve's first handle to (0.5, 0) writes it — ${JSON.stringify(dragged)}`);
    // (2) the levers at this size.
    const picks = await pickerWhole(page);
    ok(picks.length >= 40 && picks.every((p) => !p.cut), `${at}: every preset and easing picker shows its token and value whole (${picks.length} pickers; cut: ${JSON.stringify(picks.filter((p) => p.cut).map((p) => p.text))})`);
    ok((await hOverflow(page)) <= 0, `${at}: the levers scroll no page sideways (${await hOverflow(page)}px)`);
    // The preview, its own pane up to an 820px window (Q5484.7 A): the stage on toast enter, whose transform the file plays on pop.
    await hooks.click(page.locator('[data-p3="motion-details-back"]'));
    await hooks.click(page.locator('[data-p3="motion-tile"][data-preset="pop"]'));
    if (vp.width <= 820) await hooks.click(page.locator('[data-p3="pane-toggle-preview"]'));
    await hooks.need(page, '[data-p3="motion-stage-preset"][data-preset="pop"]');
    // The pane draws chips until its width is measured, then a menu where it is narrow, so wait for that before choosing.
    await hooks.need(page, '[data-p3="motion-preview"][data-fit]');
    if (await page.locator('[data-p3="motion-used-by-menu"]').count()) await hooks.selectOption(page.locator('[data-p3="motion-used-by-menu"]'), 'toast/enter');   // a narrow pane's menu (Q-MO10 A)
    else await hooks.click(page.locator('[data-p3="motion-used-by-chip"]', { hasText: 'Toast enter' }));
    await page.waitForFunction(() => !!document.querySelector('[data-p3="motion-timeline-row"][data-motion-track="toast.transform"]'), null, { timeout: 5000 }).catch(() => {});
    const said = await page.evaluate(() => document.querySelector('[data-p3="motion-timeline-row"][data-motion-track="toast.transform"] .mo-tl-ms')?.textContent ?? null);
    ok(said === 'pop · 100ms', `${at}: the file's track override plays: toast · transform on pop — read ${JSON.stringify(said)}`);
    const rows = await outside(page, '[data-p3="motion-timeline-row"], [data-p3="motion-timeline-row"] > *', '[data-p3="motion-stage-block"]');
    ok(Array.isArray(rows) && rows.length === 0, `${at}: every timeline row sits inside the stage (${JSON.stringify(rows)})`);
    await hooks.selectOption(page.locator('[data-p3="motion-stage-compare"]'), 'before');
    await hooks.need(page, '[data-p3="motion-compare"]');
    const sides = await outside(page, '[data-p3="motion-compare"] > *, [data-p3="motion-scene"], [data-p3="motion-timeline-row"]', '[data-p3="motion-stage-block"]');
    const nSides = await page.locator('[data-p3="motion-side-cap"]').count();
    ok(nSides === 2 && Array.isArray(sides) && sides.length === 0, `${at}: with Compare on, both sides sit inside the stage (${nSides} sides; ${JSON.stringify(sides)})`);
    await hooks.selectOption(page.locator('[data-p3="motion-stage-compare"]'), 'off');
    ok((await hOverflow(page)) <= 0, `${at}: the preview scrolls no page sideways (${await hOverflow(page)}px)`);
    // The track panels under All details, on the pattern the stage shows, and the question.
    if (vp.width <= 820) await hooks.click(page.locator('[data-p3="pane-toggle-settings"]'));
    await hooks.click(page.locator('[data-p3="motion-details"]'));
    await hooks.need(page, '[data-p3="motion-track-panel"][data-motion-track="toast.opacity"]');
    const op = page.locator('[data-p3="motion-track-panel"][data-motion-track="toast.opacity"]');
    await hooks.selectOption(op.locator('[data-p3="motion-track-preset"]'), 'pop');
    await hooks.need(page, '[data-p3="motion-track-everywhere"]');
    const ask = await page.evaluate(() => [...document.querySelectorAll('[data-p3="motion-track-only"], [data-p3="motion-track-everywhere"], [data-p3="motion-track-cancel"]')].map((b) => b.textContent));
    ok(JSON.stringify(ask) === '["toast · opacity only","fade everywhere · 8 patterns","Cancel"]', `${at}: the track panel asks this element or everywhere, in the approved words — ${JSON.stringify(ask)}`);
    const panel = await outside(page, '[data-p3="motion-track-panel"] :is(button, select, input, p)', '[data-p3="motion-track-panel"]');
    ok(Array.isArray(panel) && panel.length === 0, `${at}: every control and line of the track panel sits inside it, the question asked (${JSON.stringify(panel)})`);
    // The transform track's panel, which also holds a Distance (the file's track plays on pop).
    await hooks.click(page.locator('[data-p3="motion-track-cancel"]'));
    // Each of the panel's selects shows its choice whole, or, where the choice is longer than the panel is wide, takes the
    // panel's whole width (Q-ME7.3: the Distance select at the narrowest sizes). A select squeezed by its label fails.
    const selects = await page.evaluate(() => {
      const box = document.querySelector('[data-p3="motion-track-panel"][data-motion-track="toast.transform"]');
      const bs = getComputedStyle(box);
      const inner = box.clientWidth - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
      const ctx = document.createElement('canvas').getContext('2d');
      return [...box.querySelectorAll('select')].map((x) => {
        const cs = getComputedStyle(x);
        ctx.font = cs.font;
        const need = Math.ceil(ctx.measureText(x.options[x.selectedIndex]?.text ?? '').width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight));
        return { p3: x.dataset.p3, need, has: x.offsetWidth, inner: Math.floor(inner), ok: x.offsetWidth + 1 >= need || x.offsetWidth + 1 >= inner };
      });
    });
    ok(selects.length === 3 && selects.every((x) => x.ok), `${at}: each of the track panel's selects shows its choice whole, or takes the panel's width (${JSON.stringify(selects)})`);
    ok((await hOverflow(page)) <= 0, `${at}: All details scrolls no page sideways (${await hOverflow(page)}px)`);
    ok(errors.length === 0, `${at}: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
}

// ── §10a — Motion: a curve name that is refused marks its field, and the timeline holds no small target (#6335, #6334) ──
//
// EXPECTED is typed here: the field invalid and described by the message drawn under it, and no target on the timeline.
// ACTUAL is Chromium's accessibility tree for the field, and what the timeline's rows hold. The message's words
// aren't held: they are the owner's (#5484, Q-AX3).
//
// MUTATIONS, each failing here by name: `mark(true)` dropped (`domains/motion.ts`) → `#6335 a refused curve name …`; `mark`
// left on after a name is taken → `#6335 a name that is taken …`; a track's name a button again (`preview/sections/motion-stage.ts`) → `#6334 …`.
console.log('\n10a. Motion: the curve name field and the timeline (#6335, #6334)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  await hooks.click(page.locator('[data-p3="tab-motion"]'));
  await hooks.click(page.locator('[data-p3="motion-details"]'));   // the brand's curves are under All details (#5484, Q-MO7 A)
  await hooks.need(page, '[data-p3="curve-add"]');
  const field = async () => {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    await cdp.detach();
    const name = await page.locator('[data-p3="curve-add-name"]').getAttribute('aria-label');
    const n = nodes.find((x) => x.role?.value === 'textbox' && x.name?.value === name);
    return { invalid: n?.properties?.find((p) => p.name === 'invalid')?.value?.value ?? null, says: n?.description?.value ?? '',
      shown: await page.evaluate(() => { const e = document.querySelector('[data-p3="curve-refusal"][data-curve=""]'); return e && !e.hidden ? e.textContent.trim() : null; }) };
  };
  const before = await field();
  await hooks.click(page.locator('[data-p3="curve-add"]'));
  const refused = await field();
  ok(before.invalid !== 'true' && refused.invalid === 'true' && !!refused.shown && refused.says === refused.shown,
    `#6335 a refused curve name marks its field invalid and describes it with the message — ${JSON.stringify({ before, refused })}`);
  await hooks.fill(page.locator('[data-p3="curve-add-name"]'), 'zip');
  await hooks.click(page.locator('[data-p3="curve-add"]'));
  await hooks.need(page, '[data-p3="curve-remove"]');
  const taken = await field();
  ok(taken.invalid !== 'true' && taken.shown === null, `#6335 a name that is taken clears the mark — ${JSON.stringify(taken)}`);
  // #5484 (Q-MO7 A): the names are text, since All details holds the tracks' settings, so there is no target to be too small.
  const line = await page.evaluate(() => { const rows = [...document.querySelectorAll('[data-p3="motion-timeline-row"]')];
    return { rows: rows.length, targets: rows.flatMap((r) => [...r.querySelectorAll('button, a, [role="button"], [tabindex]')]).length }; });
  ok(line.rows >= 2 && line.targets === 0, `#6334 the timeline's names are text, with no target too small to press — ${JSON.stringify(line)}`);
  ok(errors.length === 0, `#6335: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §10b — the brand menu by keyboard: its question is heard, Cancel keeps focus, Tab closes it (#6325, #6326) ─────
//
// EXPECTED is typed here: the question's words, the item that asks it, and that nothing lies over the control with focus.
// ACTUAL is the built panel after real key presses: the polite regions that changed while drawn and not inert, and were in
// the page before; `document.activeElement`; and the element the browser paints at its center. One source draws the menu on
// both hosts (`shell/bar.ts`, no host branch), so the panel answers for the web too.
//
// MUTATIONS, each failing here by name:
//   · `asked` left empty → `#6325 New project… over edits …`.
//   · focus after a gone control only when the menu is closed, as before → `#6325 Cancel …`.
//   · the `focusin` listener dropped → `#6326 Tab past …`.
console.log('\n10b. the brand menu by keyboard (#6325, #6326)');
{
  const { page, errors } = await openPanel();
  await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
  await waitStart(page, false);
  const focusHook = () => page.evaluate(() => document.activeElement?.getAttribute('data-p3') ?? 'body');
  const press = async (hook) => { await page.locator(`[data-p3="${hook}"]`).first().focus({ timeout: 4000 }); await page.keyboard.press('Enter'); };
  const menuOpen = () => page.evaluate(() => document.querySelector('[data-p3="brand-switcher"]')?.getAttribute('aria-expanded'));

  await hooks.click(page.locator('[data-p3="tab-shape"]'));
  await press('density-choice-compact');   // an edit, so New project… has something to ask about
  await press('brand-switcher');
  await hooks.need(page, '[data-p3="brand-menu-new-project"]');
  await page.evaluate(() => {
    const known = new Set(document.querySelectorAll('[role="status"], [role="alert"], [aria-live]'));
    window.__heard = [];
    new MutationObserver((ms) => { for (const m of ms) {
      const r = (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('[role="status"], [role="alert"], [aria-live]');
      if (r && known.has(r) && r.isConnected && !r.closest('[inert]') && r.checkVisibility() && r.textContent.trim()) window.__heard.push(r.textContent.trim());
    } }).observe(document.body, { childList: true, characterData: true, subtree: true });
  });
  await press('brand-menu-new-project');
  await hooks.need(page, '[data-p3="overwrite-confirm"]');
  await page.waitForFunction(() => window.__heard.length > 0, null, { timeout: 3000 }).catch(() => {});
  const heard = await page.evaluate(() => window.__heard);
  ok(heard.length === 1 && /^Replace the current brand with a new brand\? Your edits to .+ are not saved anywhere else\.$/.test(heard[0]),
    `#6325 New project… over edits: the question it asks is announced, once — ${JSON.stringify(heard)}`);
  await press('overwrite-cancel');
  await page.waitForFunction(() => !document.querySelector('[data-p3="overwrite-confirm"]'), null, { timeout: 3000 }).catch(() => {});
  const back = await focusHook(), still = await menuOpen();
  ok(back === 'brand-menu-new-project' && still === 'true', `#6325 Cancel puts focus back on New project…, in the open menu — ${back}, open ${still}`);

  let past = 0;
  while (past < 12 && await page.evaluate(() => !!document.activeElement?.closest('[data-p3="brand-menu"]'))) { await page.keyboard.press('Tab'); past++; }
  await page.waitForFunction(() => !document.querySelector('[data-p3="brand-menu"]'), null, { timeout: 3000 }).catch(() => {});
  const seen = [];
  for (let i = 0; i < 6; i++) {
    seen.push(await page.evaluate(() => {
      const e = document.activeElement, r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return [e.getAttribute('data-p3'), !!t && e.contains(t)];
    }));
    await page.keyboard.press('Tab');
  }
  const closed = await menuOpen();
  ok(closed === 'false' && seen.some(([k]) => /^tab-/.test(k ?? '')) && seen.every(([, clear]) => clear),
    `#6326 Tab past the brand menu's last item closes it, and nothing covers the controls that then take focus — open ${closed}, ${JSON.stringify(seen)}`);
  ok(errors.length === 0, `#6325: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();
}

// ── §11 — the top bar names this file's brands (#5345 step 2) ─────────────────────────────────────
// The brand menu lists the brands in the file (the main brand, then each added brand), "Add a brand…" and "New project…".
// Examples left it (Start opens one as a new project). Mutations that fail here BY NAME: the "Add a brand…" item removed →
// `#5345 step 2 plugin: Add a brand… opens Start in its add mode`; an example listed in the menu → `#5345 step 2 plugin: the
// menu lists no examples`; the added brand left out of the list → `#5345 step 2 plugin: the menu lists this file's brands`.
console.log('\n11. the brand menu names this file\'s brands (#5345 step 2)');
{
  const HARBOR = { ...REF_LEGACY_BRAND, id: 'multi-main', modes: ['light', 'dark'],
    brandColors: [{ name: 'harbor-primary', oklch: { l: 0.5, c: 0.14, h: 200 } }],
    customModes: [{ name: 'harbor-light', base: 'light', brand: 'harbor' }, { name: 'harbor-dark', base: 'dark', brand: 'harbor' }],
    modePalettes: { 'harbor-light': { primary: 'harbor-primary' }, 'harbor-dark': { primary: 'harbor-primary' } } };
  const openMenu = async (page) => { await hooks.click(page.locator('[data-p3="brand-switcher"]').first()); await hooks.need(page, '[data-p3="brand-menu"]'); };
  const items = (page) => page.evaluate(() => [...document.querySelectorAll('[data-p3="brand-menu-brand"]')].map((b) => ({
    label: b.querySelector('.p3-menu-label')?.textContent?.trim(), desc: b.querySelector('[data-p3="brand-menu-brand-desc"]')?.textContent?.trim(), current: b.getAttribute('aria-current') === 'true' })));
  const rename = async (page) => {
    await hooks.click(page.locator('[data-p3="tab-brand"]'));
    await hooks.need(page, '[data-p3="brand-levers"] [data-p3="brand-name"]');
    await hooks.fill(page.locator('[data-p3="brand-name"]'), 'edited-brand');
    await page.press('[data-p3="brand-name"]', 'Tab');
    await page.waitForTimeout(80);
  };
  const switcherText = async (page) => ((await page.locator('[data-p3="brand-switcher"]').first().textContent()) ?? '').trim().toLowerCase();
  {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await openMenu(page);
    const one = await items(page);
    ok(one.length === 1 && /^Main brand · 1 mode$/.test(one[0].desc ?? '') && one[0].current,
      `#5345 step 2 plugin: the menu lists this file's brands — a one-brand file lists its main brand alone, current ${JSON.stringify(one)}`);
    const menuHooks = () => page.evaluate(() => [...document.querySelectorAll('[data-p3="brand-menu"] *')].map((n) => n.dataset.p3).filter(Boolean));
    ok(!(await menuHooks()).some((k) => /example|import/.test(k)) && (await menuHooks()).includes('brand-menu-new-project'),
      '#5345 step 2 plugin: the menu lists no examples, and no import box');
    await page.keyboard.press('Escape');
    await post(page, { type: 'restore-input', input: HARBOR });
    await page.waitForTimeout(200);
    await openMenu(page);
    const two = await items(page);
    ok(two.length === 2 && /^Main brand · 2 modes$/.test(two[0].desc ?? '') && two[1].desc === '2 modes' && two[1].label === 'Harbor' && two[0].current && !two[1].current,
      `#5345 step 2 plugin: the menu lists this file's brands — an added brand is listed second, "2 modes" ${JSON.stringify(two)}`);
    ok(!(await menuHooks()).some((k) => /example|import/.test(k)),
      '#5345 step 2 plugin: the menu lists no examples, with a second brand in the file too');
    await hooks.click(page.locator('[data-p3="brand-menu-brand"]').nth(1));
    await page.waitForTimeout(150);
    const checked = await page.evaluate(() => document.querySelector('[data-p3="mode-option"][aria-checked="true"]')?.dataset.mode ?? null);
    await openMenu(page);
    const after = await items(page);
    ok(checked === 'harbor-light' && after[1]?.current && !after[0]?.current,
      `#5345 step 2 plugin: picking a brand previews its first appearance — mode "${checked}", menu ${JSON.stringify(after)}`);
    ok(errors.length === 0, `#5345 step 2 plugin: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await openMenu(page);
    await hooks.click(page.locator('[data-p3="brand-menu-add"]'));
    await waitStart(page, true);
    const r = await page.evaluate(() => ({ title: document.querySelector('[data-p3="review-title"]')?.textContent ?? null, hint: !!document.querySelector('[data-p3="start-add-hint"]') }));
    ok(r.title === 'Add a brand to this file' && r.hint, `#5345 step 2 plugin: Add a brand… opens Start in its add mode — ${JSON.stringify(r)}`);
    // #5345 step 3: a design.md ends in the file. Expected text is typed here, from the owner's answers (Q5345.10-.12 A).
    const paste = page.locator('textarea[aria-label="Paste a design.md brief"]');
    const own = '---\nid: restored-brand\nprimary: { l: 0.55, c: 0.15, h: 262 }\nneutral: { hue: 262, chroma: 0.006 }\n---\n';
    await hooks.fill(paste, own);
    await hooks.click(page.locator('[data-p3="start-import"]'));
    await page.waitForTimeout(150);
    const refused = await page.evaluate(() => document.querySelector('[data-p3="start-import-error"]')?.textContent ?? null);
    // #5484 step 6: the engine's words are in Details.
    const refusedWhy = await page.evaluate(() => document.querySelector('[data-p3="why-text"]')?.textContent ?? null);
    ok(refused === 'This brand couldn’t be added. It’s already this file’s main brand.' && /^'restored-brand' is the file's own brand/.test(refusedWhy ?? ''), `#5345 step 3 plugin: the file's own brand is refused, with the engine's words in Details — ${JSON.stringify([refused, refusedWhy])}`);
    ok(!(await page.evaluate(() => !!document.querySelector('[data-p3="start-added"]'))), '#5345 step 3 plugin: a refusal adds nothing and shows no result');
    const brief = '---\nid: lakeside\nname: Lakeside\nprimary: { l: 0.55, c: 0.15, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\nradiusScale: 1.5\n---\n';
    await hooks.fill(paste, brief);
    await hooks.click(page.locator('[data-p3="start-import"]'));
    await hooks.need(page, '[data-p3="start-added"]');
    const done = await page.evaluate(() => ({
      line: document.querySelector('[data-p3="start-added"]')?.textContent ?? null,
      rows: [...document.querySelectorAll('[data-p3="start-dropped-row"]')].map((n) => n.textContent),
      title: document.querySelector('[data-p3="start-dropped"] h2')?.textContent ?? null,
      another: !!document.querySelector('[data-p3="start-add-another"]'),
      theme: document.querySelector('[data-p3="review-open-theme"]')?.textContent ?? null,
    }));
    ok(done.line === 'Added Lakeside to this file as 1 mode: lakeside-light.', `#5345 step 3 plugin: the result names the brand and its one mode (the file is light-only) — "${done.line}"`);
    ok(done.rows.includes("name · the file's default") && done.rows.includes("root · the file's value") && !done.rows.some((r) => r.startsWith('neutral')) && done.title === "A brand's modes can't hold these, so the file kept its own:",
      `#5345 step 3 plugin: each dropped field is listed with what the file kept, and its grays, which come in (#4472), are not — ${JSON.stringify(done.rows.slice(0, 3))} under "${done.title}"`);
    ok(done.another && done.theme === 'Open it in Theme', `#5345 step 3 plugin: the result offers Add another brand and Open it in Theme — ${JSON.stringify(done)}`);
    await openMenu(page);
    const listed = await page.evaluate(() => [...document.querySelectorAll('[data-p3="brand-menu-brand"]')].map((n) => n.textContent));
    ok(listed.length === 2 && /Lakeside/.test(listed[1] ?? ''), `#5345 step 3 plugin: the file's brand menu now lists the added brand second — ${JSON.stringify(listed)}`);
    await page.keyboard.press('Escape');
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await openMenu(page);
    await hooks.click(page.locator('[data-p3="brand-menu-add"]'));
    await waitStart(page, true);
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await page.waitForTimeout(100);
    const plain = await page.evaluate(() => document.querySelector('[data-p3="start-add-hint"]'));
    ok(!plain, '#5345 step 2 plugin: leaving Start ends the add mode');
    await page.close();
  }
  {
    // #5979: on "Add a brand to this file", a color, a blank and an example replace the open brand, so each asks first and
    // leaves Undo load. The words are typed here. Mutation: `replaceAsks` dropping `adding` and the file's own brand
    // (`provenance.ts`) → `#5979 plugin: … asks before it replaces the file's brand`.
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    const undo = '[data-p3="bar-main"] [data-p3="undo-load"]';
    const guard = () => page.evaluate(() => { const g = document.querySelector('[data-p3="start-guard"]'); return g && { title: g.querySelector('h2')?.textContent, body: g.querySelector('p')?.textContent, go: g.querySelector('[data-p3="start-guard-discard"]')?.textContent }; });
    const press = async (role, add) => {
      if (add) await openStartInAdd(page); else await hooks.click(page.locator('[data-p3="rail-start"]'));
      await hooks.need(page, `[data-p3="${role}"]`);
      await hooks.click(page.locator(`[data-p3="${role}"]`).first());
      await page.locator('[data-p3="start-guard"]').waitFor({ timeout: 1000 }).catch(() => {});
      return guard();
    };
    const openStartInAdd = async (pg) => { await openMenu(pg); await hooks.click(pg.locator('[data-p3="brand-menu-add"]')); await hooks.need(pg, '[data-p3="start-add-hint"]'); };
    for (const [role, what, choice, add] of [['start-go', 'Start from this color', 'a new brand', true], ['start-blank', 'Start blank', 'a new brand', true], ['start-example', 'an example', null, true], ['start-go', 'Start from this color, on plain Start', 'a new brand', false]]) {
      const g = await press(role, add);
      ok(g && /^Replace restored-brand with /.test(g.title) && (choice === null || g.title === `Replace restored-brand with ${choice}?`) && g.go === 'Replace brand'
        && g.body === 'It opens in place of restored-brand, not beside it. Undo load brings restored-brand back until your next edit. The next Update file would write it over restored-brand in this file.'
        && (await switcherText(page)).includes('restored-brand'), `#5979 plugin: ${what} asks before it replaces the file's brand, and says how to get it back — ${JSON.stringify(g)}`);
      if (!g) { await hooks.click(page.locator('[data-p3="rail-theme"]')); await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND }); await page.waitForTimeout(150); continue; }
      await hooks.click(page.locator('[data-p3="start-guard-cancel"]'));
      ok(!(await guard()) && (await switcherText(page)).includes('restored-brand'), `#5979 plugin: ${what}: Cancel keeps the file's brand`);
      await hooks.click(page.locator(`[data-p3="${role}"]`).first());
      await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
      await page.locator(undo).waitFor({ timeout: 2000 }).catch(() => {});
      const offered = await page.locator(undo).count();
      const gone = !(await switcherText(page)).includes('restored-brand');
      if (offered) await hooks.click(page.locator(undo));
      await page.waitForTimeout(100);
      ok(offered === 1 && gone && (await switcherText(page)).includes('restored-brand'), `#5979 plugin: ${what}: Undo load brings the file's brand back — offered ${offered}, back to "${await switcherText(page)}"`);
    }
    await openStartInAdd(page);
    const hint = await page.evaluate(() => document.querySelector('[data-p3="start-replaces-hint"]')?.textContent ?? null);
    ok(hint === 'Opens in a new project, in place of the open brand.', `#5979 plugin: the color card says it opens in place of the open brand — "${hint}"`);
    ok(errors.length === 0, `#5979 plugin: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  // #6160 (owner: A): the file's saved brand can't be read, so the demo is on screen under a banner. Each way of starting asks
  // first, says what Update file would do, and offers no Undo, since that brand was never on screen. DRAFT words, typed here.
  // MUTATION: `guardFor` without its `restoreFailure` arm (main.ts) → every `#6160 … asks first`.
  for (const [why, msg] of [['a brand this build refuses', { type: 'restore-input', input: { ...REF_LEGACY_BRAND, density: 'roomy' } }], ['a brand that is not readable', { type: 'restore-input-error', message: 'bad JSON' }]]) {
    for (const [role, choice] of [['start-go', 'a new brand'], ['start-blank', 'a new brand'], ['start-example', null], ['start-import', null]]) {
      const { page, errors } = await openPanel();
      await post(page, msg);
      await page.waitForTimeout(100);
      await hooks.click(page.locator('[data-p3="rail-start"]'));
      if (role === 'start-import') await openPaste(hooks, page);
      await hooks.need(page, `[data-p3="${role}"]`);
      const was = await switcherText(page);
      const banner = () => page.evaluate(() => !!document.querySelector('[data-message^="file-brand-"]'));   // the card (#5484 step 7)
      const press = async () => {
        if (role === 'start-import') await hooks.fill(page.locator('[data-p3="start-paste"]'), '---\nid: lakeside\nprimary: { l: 0.55, c: 0.15, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\n---\n');
        await hooks.click(page.locator(`[data-p3="${role}"]`).first());
        await page.locator('[data-p3="start-guard"]').waitFor({ timeout: 1000 }).catch(() => {});
        return page.evaluate(() => { const g = document.querySelector('[data-p3="start-guard"]'); return g && { title: g.querySelector('h2')?.textContent, body: g.querySelector('p')?.textContent, go: g.querySelector('[data-p3="start-guard-discard"]')?.textContent }; });
      };
      const g = await press();
      ok(g && g.title.startsWith("Replace this file's saved brand with ") && (choice === null || g.title === `Replace this file's saved brand with ${choice}?`) && g.go === 'Replace brand'
        && g.body === "This file's saved brand couldn't be read. The next Update file would write the new brand over it." && await switcherText(page) === was && await banner(),
        `#6160 ${why}: ${role} asks first and loads nothing (${JSON.stringify(g)})`);
      if (g) {
        await hooks.click(page.locator('[data-p3="start-guard-cancel"]'));
        ok(await switcherText(page) === was && await banner(), `#6160 ${why}: ${role}: Cancel leaves the file's brand unread and the banner up`);
        await press();
        await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
        await page.waitForTimeout(150);
        ok(!(await banner()) && (await page.locator('[data-p3="bar-main"] [data-p3="undo-load"]').count()) === 0, `#6160 ${why}: ${role}: Replace brand loads it, with no Undo to a brand that was never open`);
      }
      ok(errors.length === 0, `#6160 ${why}: ${role}: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
      await page.close();
    }
  }
  // #5979 (review of #6051): two replacements in a row, with no edit between, still go back to the brand somebody made.
  // The import is the case that matters, since Reset to last save can't return it. Mutations: the add page keeping the
  // untouched blank in its place, or `loadReplacing` dropping the standing offer → these arms, by name.
  for (const [where, open] of [['the add page', async (pg) => { await openMenu(pg); await hooks.click(pg.locator('[data-p3="brand-menu-add"]')); }], ['plain Start', (pg) => hooks.click(pg.locator('[data-p3="rail-start"]'))]]) {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input-empty' });
    await hooks.click(page.locator('[data-p3="start-paste-open"]'));
    await hooks.fill(page.locator('[data-p3="start-paste"]'), '---\nid: lakeside\nprimary: { l: 0.55, c: 0.15, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\n---\n');
    await hooks.click(page.locator('[data-p3="start-import"]'));
    await page.waitForFunction(() => /lakeside/.test(document.querySelector('[data-p3="brand-switcher"]')?.textContent ?? ''), null, { timeout: 3000 }).catch(() => {});
    const go = async (role) => {
      await open(page);
      await showWays(hooks, page);
      await hooks.need(page, `[data-p3="${role}"]`);
      await hooks.click(page.locator(`[data-p3="${role}"]`).first());
      const asked = await waitStartGuard(page);
      const body = asked ? await page.evaluate(() => document.querySelector('[data-p3="start-guard"] p')?.textContent ?? null) : null;
      if (asked) await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
      await page.waitForTimeout(150);
      return body;
    };
    await go('start-go');
    const second = await go('start-example');
    const left = await switcherText(page);
    const undo = page.locator('[data-p3="bar-main"] [data-p3="undo-load"]');
    const offered = await undo.count();
    if (offered) await hooks.click(undo);
    await page.waitForTimeout(100);
    const back = await switcherText(page);
    ok(!left.includes('lakeside') && !left.includes('untitled') && offered === 1 && back.includes('lakeside'), `#5979 plugin: a color, then an example, from ${where}: Undo load goes back to the import — ${JSON.stringify({ left, offered, back })}`);
    ok(where === 'plain Start' ? second === null : second === 'It opens in place of untitled, not beside it. Undo load brings lakeside back until your next edit.',
      `#5979 plugin: the second question from ${where} names the brand Undo load returns to, or isn't asked — ${JSON.stringify(second)}`);
    await page.close();
  }
  {
    // New project…: through the overwrite confirm when edits would be lost, and, since #5979, over a brand with none that is somebody's work.
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await rename(page);
    await openMenu(page);
    await hooks.click(page.locator('[data-p3="brand-menu-new-project"]'));
    await hooks.need(page, '[data-p3="brand-menu"] [data-p3="overwrite-confirm"]');
    const said = ((await page.textContent('[data-p3="overwrite-confirm"]')) ?? '').trim();
    ok(/^Replace the current brand with a new brand\?/.test(said), `#5345 step 2 plugin: New project… goes through the overwrite confirm — "${said}"`);
    await hooks.click(page.locator('[data-p3="overwrite-cancel"]'));
    const kept = await switcherText(page);
    ok(kept.includes('edited-brand'), `#5345 step 2 plugin: Cancel on the New project… confirm keeps the brand — "${kept}"`);
    await hooks.click(page.locator('[data-p3="brand-menu-new-project"]'));
    await hooks.click(page.locator('[data-p3="overwrite-replace"]'));
    await page.waitForTimeout(200);
    const blank = await switcherText(page);
    ok(!blank.includes('edited-brand') && !blank.includes('restored-brand'), `#5345 step 2 plugin: Replace on the New project… confirm loads a blank project — "${blank}"`);
    await page.close();
  }
  {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(page, false);
    await openMenu(page);
    await hooks.click(page.locator('[data-p3="brand-menu-new-project"]'));
    await page.waitForTimeout(200);
    // #5979: no edits, but the brand is the file's own, so it asks and Undo load brings it back.
    const said = ((await page.locator('[data-p3="overwrite-confirm"]').textContent({ timeout: 2000 }).catch(() => null)) ?? '').trim();
    ok(said === 'Replace the current brand with a new brand? Undo load brings restored-brand back until your next edit.' && (await switcherText(page)).includes('restored-brand'),
      `#5979 plugin: New project… over the file's own brand asks first, with no edits to lose — "${said}"`);
    await hooks.click(page.locator('[data-p3="overwrite-replace"]'));
    await hooks.need(page, '[data-p3="bar-main"] [data-p3="undo-load"]');
    await hooks.click(page.locator('[data-p3="bar-main"] [data-p3="undo-load"]'));
    await page.waitForTimeout(100);
    ok((await switcherText(page)).includes('restored-brand'), `#5979 plugin: Undo load after New project… puts the file's brand back — "${await switcherText(page)}"`);
    await page.close();
  }
}

// ── §12 — focus after the last row is removed, and after "Already in this file" closes (#6327, #6324) ──────────
//
// Both dropped keyboard focus on the page body, so the next Tab started again at the top. EXPECTED is the control a person
// would look for next, by its hook, typed here; ACTUAL is `document.activeElement` in the built panel, after real key presses.
// The pages are the web Studio's own (one source), so the panel answers for both.
//
// MUTATIONS, each failing here by name:
//   · `keepFocus` answering by hook and index alone again → `#6327 the last …` (three) and `#6327 a palette's last …`.
//   · `mountCollisions`' `close` only emptying its layer → the three `#6324 …` arms.
console.log('\n12. focus stays on the page after the last row goes and after the conflict list closes (#6327, #6324)');
{
  const at = (page) => page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return 'body';
    const all = [...document.querySelectorAll(`[data-p3="${e.getAttribute('data-p3')}"]`)];
    return `${e.getAttribute('data-p3')}#${all.indexOf(e)}`;
  });
  const press = async (page, hook, n = 0) => {
    const b = page.locator(`[data-p3="${hook}"]`).nth(n);
    await b.focus({ timeout: 4000 });
    await page.keyboard.press('Enter');
  };
  /** Focus as `want`, or what it is once the wait gives up. */
  const landed = async (page, want) => {
    await page.waitForFunction((w) => {
      const e = document.activeElement;
      const k = e?.getAttribute('data-p3');
      return !!k && `${k}#${[...document.querySelectorAll(`[data-p3="${k}"]`)].indexOf(e)}` === w;
    }, want, { timeout: 3000 }).catch(() => {});
    return at(page);
  };
  const themed = async () => {
    const o = await openPanel();
    await post(o.page, { type: 'restore-input', input: REF_LEGACY_BRAND });
    await waitStart(o.page, false);
    return o;
  };
  {
    const { page, errors } = await themed();
    await hooks.click(page.locator('[data-p3="tab-color"]'));
    await press(page, 'pin-add', 1);   // the neutrals' list, the page's second
    await hooks.need(page, '[data-p3="pin-remove"]');
    await press(page, 'pin-remove', 0);
    const neutral = await landed(page, 'pin-add#1');
    ok(neutral === 'pin-add#1', `#6327 the last color added to a palette removed: focus goes to that palette's Add a color — ${neutral}`);
    await press(page, 'pin-add', 0);
    await press(page, 'pin-add', 1);
    await page.waitForFunction(() => document.querySelectorAll('[data-p3="pin-remove"]').length === 2, null, { timeout: 3000 }).catch(() => {});
    const two = await page.locator('[data-p3="pin-remove"]').count();
    await press(page, 'pin-remove', 1);
    const own = await landed(page, 'pin-add#1');
    ok(two === 2 && own === 'pin-add#1' && await page.locator('[data-p3="pin-remove"]').count() === 1,
      `#6327 a palette's last color removed while another palette has one: focus stays in its own list, never on the other's Remove — ${own} (${two} before)`);
    await hooks.click(page.locator('[data-p3="tab-layout"]'));
    let left = await page.locator('[data-p3="bp-remove"]').count();
    const had = left;
    while (left > 0) {
      await press(page, 'bp-remove', left - 1);
      await page.waitForFunction((n) => document.querySelectorAll('[data-p3="bp-remove"]').length < n, left, { timeout: 3000 }).catch(() => {});
      const now = await page.locator('[data-p3="bp-remove"]').count();
      if (now >= left) break;
      left = now;
    }
    const bp = await landed(page, 'bp-add#0');
    ok(had > 0 && left === 0 && bp === 'bp-add#0', `#6327 the last breakpoint that can go is removed: focus goes to Add breakpoint — ${bp} (${had} could go)`);
    await hooks.click(page.locator('[data-p3="tab-type"]'));
    await hooks.fill(page.locator('[data-p3="face-add-input"]'), 'Lato');
    await press(page, 'face-add');
    await hooks.need(page, '[data-p3="face-remove"]');
    await press(page, 'face-remove');
    const face = await landed(page, 'face-add#0');
    ok(face === 'face-add#0', `#6327 the last unused font removed: focus goes to Add font family — ${face}`);
    ok(errors.length === 0, `#6327: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  {
    // #6372: Interactive's button sets, whose `column-add` hook is on the box around the button. A brand with two colors to
    // make sets of. MUTATION: `keepFocus` answering `list.add` itself → `#6372 the last button set …`.
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: { ...REF_LEGACY_BRAND, brandColors: [{ name: 'moss', oklch: { l: 0.5, c: 0.12, h: 145 } }, { name: 'plum', oklch: { l: 0.45, c: 0.14, h: 320 } }] } });
    await waitStart(page, false);
    await hooks.click(page.locator('[data-p3="tab-color"]'));
    await hooks.click(page.locator('[data-p3="color-sub-interactive"]'));
    await openFolds(page);
    for (let i = 0; i < 2; i++) { await press(page, 'column-add-open'); await hooks.need(page, '[data-p3="column-promote"]'); await press(page, 'column-promote'); }
    await page.waitForFunction(() => document.querySelectorAll('[data-p3="column-remove"]').length === 2, null, { timeout: 3000 }).catch(() => {});
    const sets = await page.locator('[data-p3="column-remove"]').count();
    await press(page, 'column-remove', 1);
    const next = await landed(page, 'column-remove#0');
    await press(page, 'column-remove', 0);
    const last = await landed(page, 'column-add-open#0');
    ok(sets === 2 && next === 'column-remove#0' && last === 'column-add-open#0', `#6372 the last button set removed: focus goes to Add button set, and before that to the other set's Remove — ${next}, then ${last} (${sets} sets)`);
    // #6422: the same with the form open. MUTATION: `keepFocus` back to the box's first button → `#6422 …`.
    await press(page, 'column-add-open');
    await hooks.need(page, '[data-p3="column-promote"]');
    await press(page, 'column-promote');
    await hooks.need(page, '[data-p3="column-remove"]');
    await press(page, 'column-add-open');
    await hooks.need(page, '[data-p3="column-promote"]');
    await press(page, 'column-remove', 0);
    const open = await landed(page, 'column-promote-select#0');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    const after = await page.locator('[data-p3="column-remove"]').count();
    ok(open === 'column-promote-select#0' && after === 0, `#6422 the last button set removed with the form open: focus goes to its color menu, and Enter adds nothing — ${open}, ${after} sets`);
    ok(errors.length === 0, `#6372: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
  const CLASH = { type: 'apply-result', ok: false, headline: '✗ 1 conflict', summary: 'Nothing was written.', lines: ['Nothing was written.'],
    collisions: [{ key: 'collection:color', kind: 'collection', name: 'color', detail: 'already in this file, not created by Prism3' }] };
  for (const [how, shut] of [['Escape', (page) => page.keyboard.press('Escape')], ['Cancel', (page) => press(page, 'collisions-cancel')], ['Close', (page) => press(page, 'collisions-x')]]) {
    const { page, errors } = await themed();
    await press(page, 'update-file');
    await hooks.need(page, '[data-p3="update-drawer"]');
    const before = await at(page);
    await post(page, CLASH);
    await hooks.need(page, '[data-p3="collisions-dialog"]');
    const inList = await page.evaluate(() => !!document.activeElement?.closest('[data-p3="collisions-dialog"]'));
    await shut(page);
    await page.waitForFunction(() => !document.querySelector('[data-p3="collisions-dialog"]'), null, { timeout: 3000 }).catch(() => {});
    const after = await landed(page, before);
    ok(before.startsWith('update-') && inList && after === before, `#6324 "Already in this file" closed with ${how}: focus goes back to where it was in the drawer — ${before} → ${after}`);
    ok(errors.length === 0, `#6324 ${how}: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }
}

// ── §13 — a component's details show its picture, in the brand's light mode (#5484 round two, PR B) ────────────
// Typed from the owner's decision (2026-12-24) and from `out/aurora.tokens.json`, never read from the drawing code: Aurora's
// page is white in light and #171719 in Dark, and its primary button is #007cbb. The tool is in its own dark theme here.
console.log('\n13. a component\'s details show its picture');
{
  const aurora = JSON.parse(readFileSync(resolve(REPO, 'packages/engine/schema/example-brands.json'), 'utf8')).aurora;
  const seen = (page) => page.evaluate(() => {
    const el = document.querySelector('[data-p3="component-picture"]');
    if (!el) return null;
    const pic = el.firstElementChild, a = el.getBoundingClientRect(), b = pic?.getBoundingClientRect();
    return { set: el.dataset.set, role: el.getAttribute('role'), label: el.getAttribute('aria-label'), page: getComputedStyle(el).backgroundColor, focusable: el.querySelectorAll('a,button,input,[tabindex]').length,
      inside: !!b && b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1, w: b?.width ?? 0, h: b?.height ?? 0,
      line: pic ? (parseFloat(getComputedStyle(pic).zoom) || 1) * parseFloat(getComputedStyle(pic).getPropertyValue('--pv-border-width-hairline')) : 0,
      fills: [...el.querySelectorAll('span')].map((x) => getComputedStyle(x).backgroundColor), tool: document.documentElement.dataset.theme };
  });
  for (const width of [1280, 760, 380]) {
    const { page, errors } = await openPanel({ width, height: 900 });
    await post(page, { type: 'restore-input', input: aurora });
    await post(page, { type: 'theme-pref', pref: 'dark' });
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    for (const [name, set] of [['Dialog', 'dialog'], ['Tabs', 'tabs'], ['Radio', 'radio-group'], ['Image', 'image']]) {
      await hooks.click(page.locator('[data-p3="cp-name"]').filter({ hasText: new RegExp(`^${name}`) }).first());
      await page.waitForFunction((x) => document.querySelector('[data-p3="component-picture"]')?.dataset.set === x, set, { timeout: 4000 }).catch(() => {});
      if (width < 820) await hooks.click(page.getByText('Preview', { exact: true }).first());
      // The stage is fitted a frame after it first has a width, so wait for the fit before reading it.
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-p3="component-picture"]'), b = el?.firstElementChild?.getBoundingClientRect();
        return !!b && b.width > 0 && b.right <= el.getBoundingClientRect().right + 1;
      }, null, { timeout: 4000 }).catch(() => {});
      const s = await seen(page);
      ok(s?.set === set && s.w > 20 && s.h > 20 && s.inside, `picture at ${width}: ${name} shows ${set}, whole, inside its box — ${s && [s.set, Math.round(s.w), Math.round(s.h), s.inside]}`);
      ok(s?.page === 'rgb(255, 255, 255)' && s.tool === 'dark', `picture at ${width}: ${name} stands on the brand's light page while the tool is dark — ${s && [s.page, s.tool]}`);
      ok((s?.line ?? 0) >= 0.99, `picture at ${width}: ${name} keeps a 1px line however far it is shrunk — ${s?.line}`);
      ok(s?.role === 'img' && !!s.label?.startsWith('Picture of ') && s.label.includes(name) && s.focusable === 0, `picture at ${width}: ${name} is one named image with nothing to tab to — ${s && [s.role, s.label, s.focusable]}`);
      if (name === 'Dialog') ok(s?.fills.includes('rgb(0, 124, 187)'), `picture at ${width}: Dialog's Save button is the brand's #007cbb`);
      if (width < 820) await hooks.click(page.getByText('Settings', { exact: true }).first());
    }
    ok(errors.length === 0, `picture at ${width}: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }

  // Every family's details, not four, every set the switch reaches, and every state beside it: each picture is named,
  // no two on a page alike, with something in it. A logo whose outline the build dropped has a path with no size, which is
  // how Wallet button came to be a black box.
  {
    const { page, errors } = await openPanel();
    await post(page, { type: 'restore-input', input: aurora });
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    const names = page.locator('[data-p3="cp-name"]');
    const done = new Set(), blank = [], unmet = [];
    let sets = 0, pictures = 0;
    // A box is fitted a frame after it is on the page, and Divider has no width until then.
    const read = async () => {
      await page.waitForFunction(() => [...document.querySelectorAll('[data-p3="component-preview"] [data-p3="component-picture"]')].every((el) => {
        const b = el.firstElementChild?.getBoundingClientRect();
        return !!b && b.width >= 1 && b.height >= 1;
      }), null, { timeout: 4000 }).catch(() => {});
      return page.evaluate(() => {
        const all = [...document.querySelectorAll('[data-p3="component-preview"] [data-p3="component-picture"]')];
        const labels = all.map((el) => el.getAttribute('aria-label')).filter(Boolean);
        const why = all.flatMap((el) => {
          const none = el.querySelector('[data-p3="component-picture-none"]');
          if (none) return [none.textContent];
          const b = el.firstElementChild?.getBoundingClientRect();
          if (el.getAttribute('role') !== 'img' || !el.getAttribute('aria-label')) return [`not a named image: ${el.dataset.set}`];
          if (!b || b.width < 1 || b.height < 1) return [`${el.getAttribute('aria-label')}: empty`];
          const hollow = [...el.querySelectorAll('svg path')].filter((p) => !p.getAttribute('d')).length;
          return hollow ? [`${el.getAttribute('aria-label')}: ${hollow} paths with no outline`] : [];
        });
        if (new Set(labels).size !== labels.length) why.push(`two pictures share a name: ${labels.join(' | ')}`);
        return { n: all.length, why, set: all[0]?.dataset.set };
      });
    };
    for (let i = 0; i < await names.count(); i++) {
      await hooks.click(names.nth(i));
      const title = await page.locator('[data-p3="components-detail-title"]').textContent();
      if (done.has(title)) continue;
      done.add(title);
      const listed = await page.locator('[data-p3="component-set"]').evaluateAll((els) => els.map((el) => el.dataset.set));
      const radios = page.locator('[data-p3="component-preview-set"] [role="radio"]');
      const n = await radios.count();
      const reached = new Set();
      for (let j = 0; j < Math.max(n, 1); j++) {
        if (n) await hooks.click(radios.nth(j));
        const got = await read();
        reached.add(got.set);
        pictures += got.n;
        if (!got.n) blank.push(`${title}: no picture`);
        blank.push(...got.why);
      }
      sets += reached.size;
      if (listed.some((id) => !reached.has(id))) unmet.push(`${title}: ${listed.filter((id) => !reached.has(id))}`);
    }
    // The floors are typed: a list that stopped short would pass with an empty `blank`.
    ok(done.has('Buttons') && done.size >= 45 && sets >= 71 && unmet.length === 0, `picture: every set in every family can be reached — ${done.size} families, ${sets} sets; ${unmet.join('; ') || 'all reached'}`);
    // The one state with no picture at the set's sample: a page number is never disabled (a previous or next arrow is).
    ok(pictures >= 200 && blank.join('; ') === 'Pagination item, Disabled has no picture here.', `picture: every set and state is a whole, named picture, or says it has none — ${pictures} read; ${blank.join('; ') || 'none blank'}`);
    ok(errors.length === 0, `picture: no console errors across every family (${errors.slice(0, 1).join('') || 'none'})`);
    await page.close();
  }

  // The brand's settings reach the picture. Control shape is Boxed `radius.none`, Pill `radius.capsule` (#3765).
  const corners = [];
  for (const controlShape of ['boxed', 'pill']) {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: { ...aurora, controlShape } });
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    await hooks.click(page.locator('[data-p3="cp-name"]').filter({ hasText: /^Toggle button/ }).first());
    corners.push(await page.evaluate(() => Math.max(...[...document.querySelector('[data-p3="component-picture"]').querySelectorAll('span')].map((x) => parseFloat(getComputedStyle(x).borderTopLeftRadius) || 0))));
    await page.close();
  }
  ok(corners[0] === 0 && corners[1] >= 20, `picture: Control shape reaches the picture, Boxed square and Pill round — ${corners}`);

  // A set that can't be drawn says so. The fault: the drawing of Dialog's title throws.
  {
    const { page } = await openPanel();
    await post(page, { type: 'restore-input', input: aurora });
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    await page.evaluate(() => {
      const real = String.prototype.replace;
      String.prototype.replace = function (...a) { if (String(this) === 'Dialog title') throw new Error('cannot draw'); return real.apply(this, a); };
    });
    await hooks.click(page.locator('[data-p3="cp-name"]').filter({ hasText: /^Dialog/ }).first());
    const said = await page.evaluate(() => {
      const el = document.querySelector('[data-p3="component-picture"]');
      return el && { role: el.getAttribute('role'), line: el.querySelector('[data-p3="component-picture-none"]')?.textContent, sets: document.querySelectorAll('[data-p3="component-set"]').length };
    });
    ok(said?.line === 'Dialog has no picture here.' && said.role === null && said.sets > 0, `picture: a set that can't be drawn says so, and the details still show — ${JSON.stringify(said)}`);
    await page.close();
  }
}

// ── §13b — a component's states, its family's sets and the brand's modes (#5484 round two, PR C; Q-CP10 A) ───────────
// The words, the order and which set leads are typed from the approved drawings; Icon button's lead and order are the
// Figma page's (Q-PIC4 A). The colors are typed from `out/aurora.tokens.json`: the checked box is #007cbb, hovered #006194
// in light and #006ea7 in Dark.
console.log('\n13b. a component\'s states, sets and modes');
{
  const brands = JSON.parse(readFileSync(resolve(REPO, 'packages/engine/schema/example-brands.json'), 'utf8'));
  const boot = async (brand, width = 1280) => {
    const opened = await openPanel({ width, height: 900 });
    await post(opened.page, { type: 'restore-input', input: brand });
    await hooks.click(opened.page.locator('[data-p3="rail-components"]'));
    return opened;
  };
  const open = async (page, name) => { await hooks.click(page.locator('[data-p3="cp-name"]').filter({ hasText: new RegExp(`^${name}`) }).first()); await page.waitForTimeout(50); };
  const seen = (page) => page.evaluate(() => {
    const el = document.querySelector('[data-p3="component-preview"]');
    if (!el) return null;
    const fills = (n) => [...n.querySelectorAll('span')].map((x) => getComputedStyle(x).backgroundColor);
    const mode = el.querySelector('[data-p3="component-preview-mode"]');
    const pics = [...el.querySelectorAll('[data-p3="component-picture"]')];
    return {
      name: el.getAttribute('aria-label'), set: pics[0]?.dataset.set, labels: pics.map((x) => x.getAttribute('aria-label')),
      sets: [...el.querySelectorAll('[data-p3="component-preview-set"] [role="radio"]')].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`),
      states: [...el.querySelectorAll('[data-p3="component-preview-states"] > li')].map((li) => ({ key: li.dataset.state, fills: fills(li) })),
      words: [...el.querySelectorAll('.p3-pv-word')].map((w) => w.textContent),
      modes: !mode ? [] : mode.tagName === 'SELECT' ? [...mode.options].map((o) => o.textContent) : [...mode.querySelectorAll('[role="radio"]')].map((b) => b.textContent), modeTag: mode?.tagName ?? null,
      page: getComputedStyle(pics[0]).backgroundColor, pages: new Set(pics.map((x) => getComputedStyle(x).backgroundColor)).size,
      focus: document.activeElement?.closest('[role="radiogroup"]')?.getAttribute('data-p3') ?? document.activeElement?.getAttribute('data-p3') ?? null,
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const radio = (page, group) => page.locator(`[data-p3="${group}"] [role="radio"][aria-checked="true"]`);
  const { page, errors } = await boot(brands.aurora);
  await open(page, 'Button');
  // Q-PIC3 B (#6749): Buttons has the pictures every family has, and its specimen under them.
  let s = await seen(page);
  const under = await page.evaluate(() => {
    const pv = document.querySelector('[data-p3="component-preview"]'), sp = document.querySelector('[data-p3="components-style-guide"] [data-sg-section="button-layout"]');
    return !!pv && !!sp && !!(pv.compareDocumentPosition(sp) & Node.DOCUMENT_POSITION_FOLLOWING) && sp.getBoundingClientRect().top >= pv.getBoundingClientRect().bottom;
  });
  ok(s?.name === 'Preview of Button' && s.words.join(', ') === 'Rest, Hover, Pressed, Focus, Disabled' && under, `details: Buttons shows its pictures, with its specimen under them (Q-PIC3 B) — ${s && [s.name, s.words.join(', ')]}, specimen under: ${under}`);
  const marked = await page.locator('[data-p3="component-preview"] [data-p3="component-picture"]').evaluateAll((els) => [els.length, els.filter((el) => el.hasAttribute('data-specimen')).length]);
  ok(marked[0] === 6 && marked[1] === 6, `details: each of Buttons' pictures is marked a specimen, so its words are read as the brand's — ${marked[1]} of ${marked[0]}`);
  await open(page, 'Checkbox');
  s = await seen(page);
  ok(s?.name === 'Preview of Checkbox group' && s.sets.join(', ') === 'Checkbox control, Checkbox group*, Checkbox row' && s.states.length === 0, `details: Checkbox opens on the group, with a switch for its three sets and no states — ${s && [s.name, s.sets.join(', '), s.states.length]}`);
  await radio(page, 'component-preview-set').focus();
  await page.keyboard.press('ArrowLeft');
  s = await seen(page);
  ok(s?.set === 'checkbox-control' && s.name === 'Preview of Checkbox control' && s.focus === 'component-preview-set', `details: the arrow key moves to the set before, and focus stays on the switch — ${s && [s.set, s.focus]}`);
  ok(s?.words.join(', ') === 'Rest, Hover, Pressed, Focus, Disabled', `details: Checkbox control's states stand side by side, in order — ${s?.words.join(', ')}`);
  ok(s?.labels.join(' | ') === ['', ', Rest', ', Hover', ', Pressed', ', Focus', ', Disabled'].map((x) => `Picture of Checkbox control${x}`).join(' | '), `details: each picture is named for its set and its state — ${s?.labels.join(' | ')}`);
  const hover = (x) => x?.states.find((y) => y.key === 'hover')?.fills ?? [];
  ok(hover(s).includes('rgb(0, 97, 148)'), 'details: the hover picture is Aurora\'s hover color, #006194');
  ok(s?.modes.join(', ') === 'Light, Dark, HC light, HC dark' && s.modeTag === 'SELECT', `details: a brand with four modes has a select of those four — ${s?.modes.join(', ')}`);
  await page.locator('[data-p3="component-preview-mode"]').focus();
  await page.keyboard.press('ArrowDown');
  s = await seen(page);
  ok(s?.page === 'rgb(23, 23, 25)' && s.pages === 1 && hover(s).includes('rgb(0, 110, 167)') && s.focus === 'component-preview-mode', `details: the arrow key on the select picks Dark: the brand's dark page and dark hover color, #006ea7 — ${s && [s.page, s.focus]}`);
  await hooks.selectOption(page.locator('[data-p3="component-preview-mode"]'), 'hc-light');
  s = await seen(page);
  ok(s?.page === 'rgb(255, 255, 255)' && s.pages === 1 && !hover(s).includes('rgb(0, 97, 148)') && !hover(s).includes('rgb(0, 110, 167)'), `details: HC light is its own values — ${s && [s.page, hover(s).join(' ')]}`);
  await hooks.selectOption(page.locator('[data-p3="component-preview-mode"]'), 'dark');
  await radio(page, 'component-preview-set').focus();
  await page.keyboard.press('ArrowRight');
  s = await seen(page);
  ok(s?.set === 'checkbox-group' && s.page === 'rgb(23, 23, 25)', `details: the mode stays when the set changes — ${s && [s.set, s.page]}`);
  // The brand loses the mode that was picked: what is shown goes back to light, and no switch is left.
  const restore = async (input) => {
    await post(page, { type: 'restore-input', input });
    await hooks.click(page.locator('[data-p3="rail-components"]'));
    await open(page, 'Checkbox');
  };
  await restore({ ...brands.aurora, modes: ['light'] });
  s = await seen(page);
  ok(s?.page === 'rgb(255, 255, 255)' && s.modes.length === 0, `details: a brand that drops Dark is shown in light, with no mode switch — ${s && [s.page, s.modes.join(', ')]}`);
  await restore(brands.aurora);
  await open(page, 'Tag');
  s = await seen(page);
  ok(s?.set === 'tag' && s.states.length === 5, `details: Tag opens on Tag, not the group that nests it — ${s && [s.set, s.states.length]}`);
  await open(page, 'Icon button');
  s = await seen(page);
  ok(s?.set === 'icon-button' && s.sets.join(', ') === 'Icon button*, Icon button destructive, Icon button neutral, Flush icon button', `details: Icon button opens on Icon button, its four sets in the Figma page's order (Q-PIC4) — ${s && [s.set, s.sets.join(', ')]}`);
  await open(page, 'Text field');
  s = await seen(page);
  ok(s?.sets.length === 0 && s.words.join(', ') === 'Rest, Hover, Focus, Disabled', `details: Text field, a set on its own, has no set switch and only the states it has — ${s?.words.join(', ')}`);
  ok(errors.length === 0, `details: no console errors (${errors.slice(0, 1).join('') || 'none'})`);
  await page.close();

  for (const [modes, want] of [[['light'], ''], [['light', 'dark'], 'Light, Dark']]) {
    const o = await boot({ ...brands.aurora, modes });
    await open(o.page, 'Tag');
    let t = await seen(o.page);
    ok(t?.modes.join(', ') === want && t.modeTag !== 'SELECT', `details: a brand with ${modes.join(' and ')} ${want ? 'has a switch of the two' : 'has no mode switch'} — ${t?.modes.join(', ') || 'none'}`);
    if (want) {
      await radio(o.page, 'component-preview-mode').focus();
      await o.page.keyboard.press('ArrowRight');
      t = await seen(o.page);
      ok(t?.page === 'rgb(23, 23, 25)' && t.focus === 'component-preview-mode', `details: the arrow key on the two-way switch picks Dark — ${t && [t.page, t.focus]}`);
    }
    await o.page.close();
  }
  const n = await boot(brands.aurora, 380);
  await open(n.page, 'Checkbox');
  await hooks.click(n.page.getByText('Preview', { exact: true }).first());
  await hooks.click(n.page.locator('[data-p3="component-preview-set"] [role="radio"]').first());
  const small = await seen(n.page);
  ok(small?.over <= 0 && small.words.length === 5, `details at 380: nothing runs off the side — ${small?.over}px`);
  await n.page.close();
}

// ── §14 — Start in a file that is set up is the file's summary (#5484, Q-FR4 A) ───────────────────────────
// EXPECTED, typed here from the approved drawing: the brand, the components counted, what waits, the last update and who made
// it, the three ways on, and one card the first time. The host's side is `test-first-seen.ts`; the words `test-start-summary.ts`.
// Mutations that fail here BY NAME: `summaryRead` answering null → `#5484 summary: a set-up file’s Start`; `message('file-set-up'`
// never put → `#5484 summary: the card`; the History check dropped (`theirs`) → `#5484 summary: somebody in the History`;
// `startSummaryMoved` not called → `#5484 summary: a component added`.
console.log('\n14. Start in a set-up file (#5484)');
{
  const run = (by, at) => ({ op: 'apply', kind: 'ok', verdict: '✓ applied', at, took: null, agent: false, by, summary: null });
  const openFile = async (you, by, first = true, viewport, input = REF_LEGACY_BRAND) => {
    const { page, errors } = await openPanel(viewport);
    // The host's answer to each recount: what waits, or, set to `unread`, that the file couldn't be compared.
    await page.evaluate(() => { window.__dueAs = 'silent'; window.addEventListener('message', (e) => { const m = e.data?.pluginMessage; if (m?.type !== 'due-request' || window.__dueAs === 'silent') return;
      window.postMessage({ pluginMessage: { type: 'file-due', seq: m.seq, present: ['button', 'text-field'], theme: false, due: {}, queued: [], ...(window.__dueAs === 'unread' ? { error: 'it threw' } : {}) } }, '*'); }); });
    await post(page, { type: 'history-kept', runs: [run(by, '2025-03-04T10:00:00Z')], you });
    await post(page, { type: 'restore-input', input });
    if (first) await post(page, { type: 'file-first-seen' });
    await waitStart(page, false);
    await post(page, { type: 'file-sets', present: ['button', 'text-field'], setUp: true, queued: [], due: {} });
    return { page, errors };
  };
  const look = (page) => page.evaluate(() => { const q = (k) => document.querySelector(`[data-p3="${k}"]`); const seen = (n) => !!n && n.getClientRects().length > 0;
    return { card: [...document.querySelectorAll('[data-p3="message-title"]')].filter(seen).map((n) => n.textContent), lead: q('start-lead')?.textContent ?? null,
      stats: [...document.querySelectorAll('[data-p3="start-stat"]')].map((n) => [...n.children].map((c) => c.textContent)), ways: seen(q('start-others')),
      summary: seen(q('start-summary')), brand: q('start-summary')?.querySelector('h2')?.textContent ?? null,
      out: [...document.querySelectorAll('[data-p3="review-page"] :is(h2, p, button)')].filter(seen).filter((n) => { const r = n.getBoundingClientRect(); return r.right > innerWidth + 0.5 || r.left < -0.5; }).map((n) => n.textContent) }; });
  {
    const { page, errors } = await openFile('Ada', 'Sam');
    await page.waitForFunction(() => document.querySelector('[data-p3="message-title"]'), null, { timeout: 5000 }).catch(() => {});
    const a = await look(page);
    ok(a.card.includes('This file is set up with restored-brand.') && !a.summary, `#5484 summary: the card points there, and the file still opens on Theme (${JSON.stringify([a.card, a.summary])})`);
    await hooks.click(page.locator('[data-p3="file-summary-open"]'));
    await hooks.need(page, '[data-p3="start-summary"]');
    const b = await look(page);
    ok(b.lead === 'This file is set up.' && b.brand === 'restored-brand' && b.stats[0]?.[0].startsWith('2 of ') && b.stats[0]?.[1] === 'components in this file' && JSON.stringify(b.stats.at(-1)) === '["Mar 4, 2025","last updated, by Sam"]' && !b.ways && b.card.length === 0,
      `#5484 summary: a set-up file’s Start is its summary, and the card is gone (${JSON.stringify(b)})`);
    await post(page, { type: 'file-sets', present: ['button', 'text-field', 'tag'], setUp: true, queued: [], due: {} });
    await page.waitForFunction(() => document.querySelector('[data-p3="start-stat"]')?.textContent.startsWith('3 of'), null, { timeout: 5000 }).catch(() => {});
    ok((await look(page)).stats[0]?.[0].startsWith('3 of '), `#5484 summary: a component added is counted where it stands (${JSON.stringify((await look(page)).stats[0])})`);
    await hooks.click(page.locator('[data-p3="start-another"]'));
    ok((await look(page)).ways, '#5484 summary: Start another brand opens the ways to start');
    await hooks.click(page.locator('[data-p3="start-components"]'));
    ok(!(await look(page)).summary && (await page.locator('[data-p3="frame"]').getAttribute('data-place')) === 'components', '#5484 summary: Components goes to Components');
    ok(errors.length === 0, `#5484 summary: no console errors (${errors[0] ?? 'none'})`);
    await page.close();
  }
  const figure = (page, i) => page.evaluate((n) => [...(document.querySelectorAll('[data-p3="start-stat"]')[n]?.children ?? [])].map((c) => c.textContent), i);
  const reads = (page, i, want) => page.waitForFunction(([n, w]) => document.querySelectorAll('[data-p3="start-stat"]')[n]?.textContent.startsWith(w), [i, want], { timeout: 6000 }).then(() => true, () => false);
  const toStart = async (page) => { await hooks.click(page.locator('[data-p3="rail-start"]')); await hooks.need(page, '[data-p3="start-summary"]'); };
  const rename = async (page, to) => { await hooks.click(page.locator('[data-p3="rail-theme"]')); await hooks.click(page.locator('[data-p3="tab-brand"]')); await hooks.need(page, '[data-p3="brand-name"]'); await hooks.fill(page.locator('[data-p3="brand-name"]'), to); await page.locator('[data-p3="brand-name"]').press('Tab'); };
  {
    // Q-FR13 A: every brand the file holds is named.
    const two = { ...REF_LEGACY_BRAND, modes: ['light', 'dark'], customModes: [{ name: 'second-light', base: 'light', brand: 'second' }, { name: 'second-dark', base: 'dark', brand: 'second' }] };
    const { page } = await openFile('Ada', 'Sam', true, undefined, two);
    await page.waitForFunction(() => document.querySelector('[data-p3="message-title"]'), null, { timeout: 5000 }).catch(() => {});
    const card = (await look(page)).card;
    await toStart(page);
    const a = await look(page), line = await page.locator('[data-p3="start-summary"] h2 + p').textContent();
    ok(card.includes('This file is set up with restored-brand and Second.') && a.brand === 'restored-brand and Second' && line === 'The brands in this file', `#5484 summary: a file with two brands names both (${JSON.stringify([card, a.brand, line])})`);
    await page.close();
  }
  {
    // Still comparing, compared, and a comparison that failed. Only the second may say "Up to date".
    const { page } = await openFile('Ada', 'Sam', false);
    await toStart(page);
    const before = await figure(page, 1);
    await page.evaluate(() => { window.__dueAs = 'ok'; });
    await rename(page, 'compared-brand');
    await toStart(page);
    const up = await reads(page, 1, 'Up to date') || await reads(page, 1, '1 to update');
    await page.evaluate(() => { window.__dueAs = 'unread'; });
    await rename(page, 'edited-brand');
    await toStart(page);
    const failedRead = await reads(page, 1, 'Not checked');
    ok(before[0] === 'Checking…' && up && failedRead, `#5484 summary: comparing, compared and failed read differently (${JSON.stringify([before, up, await figure(page, 1)])})`);
    await page.evaluate(() => { window.__dueAs = 'silent'; });
    await rename(page, 'still-comparing');
    await toStart(page);
    ok((await figure(page, 1))[0] === 'Checking…', `#5484 summary: an edit not yet compared is not up to date (${JSON.stringify(await figure(page, 1))})`);
    // The edits aren't in the file, so the summary still names what the file holds.
    ok((await look(page)).brand === 'restored-brand', `#5484 summary: an unsaved edit is not shown as the file's (${JSON.stringify((await look(page)).brand)})`);
    // A run History keeps that isn't Update file's: an agent's Theme write.
    await post(page, { type: 'agent-started', id: 's1', cmd: 'apply-theme', busy: true });
    await post(page, { type: 'apply-result', ok: true, headline: '✓ applied', summary: 'applied', lines: ['applied'] });
    await post(page, { type: 'agent-finished', id: 's1', cmd: 'apply-theme' });
    ok(await reads(page, 2, 'Today'), `#5484 summary: a run that isn't Update file's moves "last updated" (${JSON.stringify(await figure(page, 2))})`);
    await showWays(hooks, page);
    if (!(await page.locator('[data-p3="start-others"]').isVisible())) await hooks.click(page.locator('[data-p3="start-another"]'));
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    if (await page.locator('[data-p3="start-guard-discard"]').count()) await hooks.click(page.locator('[data-p3="start-guard-discard"]'));
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await hooks.need(page, '[data-p3="review-page"]');
    ok(!(await look(page)).summary, '#5484 summary: a brand loaded from elsewhere is not the file’s, so Start shows no summary');
    await page.close();
  }
  {
    // Dismissed is dismissed: neither a new name nor the file read again brings the card back.
    const { page } = await openFile('Ada', 'Sam');
    await page.waitForFunction(() => document.querySelector('[data-p3="message-title"]'), null, { timeout: 5000 }).catch(() => {});
    await hooks.click(page.locator('[data-p3="message-dismiss"]'));
    await rename(page, 'renamed-brand');
    await post(page, { type: 'restore-input', input: { ...REF_LEGACY_BRAND, id: 'other-name' } });
    await page.waitForTimeout(600);
    const a = await look(page);
    ok(!a.card.some((t) => /set up with/.test(t)), `#5484 summary: a dismissed card stays away (${JSON.stringify(a.card)})`);
    await page.close();
  }
  {
    // Start opened by the rail takes the card with it.
    const { page } = await openFile('Ada', 'Sam');
    await page.waitForFunction(() => document.querySelector('[data-p3="message-title"]'), null, { timeout: 5000 }).catch(() => {});
    await toStart(page);
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await page.waitForTimeout(500);
    const a = await look(page);
    ok(a.card.length === 0, `#5484 summary: once Start has been opened the card is gone (${JSON.stringify(a.card)})`);
    await page.close();
  }
  {
    const { page } = await openFile('Sam', 'Sam');
    await page.waitForTimeout(600);
    const a = await look(page);
    ok(a.card.length === 0, `#5484 summary: somebody in the History is shown no card (${JSON.stringify(a.card)})`);
    await page.close();
  }
  {
    const { page } = await openFile('Ada', 'Sam', false, { width: 380, height: 800 });
    await hooks.click(page.locator('[data-p3="rail-start"]'));
    await hooks.need(page, '[data-p3="start-summary"]');
    const a = await look(page);
    ok(a.card.length === 0 && a.summary && a.out.length === 0, `#5484 summary: at 380, with no first-time word, the summary fits (${JSON.stringify([a.card, a.out])})`);
    await page.close();
  }
}

await browser.close();
server.close();
await finish();

/** The run's report (#2229): the end of a whole run, and what `hooks.net` runs when a step stopped it. */
async function finish() {
hooks.report(ok);

console.log(failed ? `\n❌ ${failed} FAILED` : '\n✅ ALL PASS');
process.exit(failed ? 1 : 0);
}
