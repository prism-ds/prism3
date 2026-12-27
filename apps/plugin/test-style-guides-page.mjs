/**
 * Plugin panel — DOCUMENTATION › STYLE GUIDES (#2909 IA v2 phase 1), through the BUILT `dist/ui.html`.
 *
 *   npm run -w @prism3/plugin build && npm run -w @prism3/plugin test:verdict
 *
 * Run by `test:verdict` after `test-build-verdict.mjs`, with that suite's harness: the panel loaded top-level, the main
 * thread's replies injected with `window.postMessage`, and every message the panel posts caught on the same window. So
 * the page is driven through `write-adapter.ts`'s real validation and the host session's real reducer, and what is
 * asserted is the rendered DOM and the wire. No Figma and no main thread: `test-style-guide-page.ts` drives that side.
 *
 * WHAT MOVED (#2909, owner decisions Q667 A, Q668 A, Q2909.21 A, Q2909.23 A). The Build style guides page the Figma menu
 * opened (S11.2) is now the rail's Documentation area, tab Style guides, in a SETTINGS-ONLY mode: no Draw, no run list,
 * no Cancel, no Close, no cleanup offer. Its choices are kept in the file (`doc-settings-save` / `doc-settings`), and
 * Update file draws the tables with them. The retired-table offer (Q412 A) is Update file's Clean up tab.
 *
 * ONE ARM PER DECISION, each named by it:
 *   · Q667 A, Q2909.21 A: the rail opens Documentation, its four tabs, Style guides first; the page asks for the catalog.
 *   · P8 (re-hosted): before Set up file, a warning with no button: the first Update file sets the file up.
 *   · SG4: a catalog the host could not read says the approved words.
 *   · P2–P5, H4–H9: the tree, kinds, Mode and the options, and every change kept in the file by key.
 *   · Q2909.23 A: a saved record is restored on open; Update file draws the saved selection and options, by literal.
 *   · #4480 (Q1 A, Q2 A): a collection in view narrows what is drawn to its ticked tables, and Update file's Style guides
 *     row counts, before the run, the tables the run then draws.
 *   · Q668 A, Q412 A: Clean up lists the retired tables and removes them only on its confirm.
 *   · #4809, #2977: the Usage panels add and the Cover switch save the whole record, panels added or the switch flipped.
 *   · #2995: two switches flipped before the host answers the first both stick.
 *   · Q2909.21 A: at 380 the tabs are a select.
 * RETIRED with the run UI (#2909, Q2909.23 A): P1, P6, P7, P9, P11 (the page's run, Draw it again, Cancel, the pinned
 * Draw bar), Close, #2211's disabled Draw skin, #2313 (an agent's run beside the page's list) and #2508 (a quiet run's
 * finish heard once). The page shows no run any more; Activity's own suites hold the run's announcements.
 *
 * INDEPENDENCE (docs/34): every expected value is typed here, in the words a designer reads and the payload the wire
 * carries; the catalog is a literal, and nothing imports the page's model or reads its state.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { launchWithoutWebFonts } from '../studio/test-web-fonts-stub.mjs';
import { hookGuard } from '../studio/test-hooks.mjs';
import { watchMarks } from '../studio/panel-marks.mjs';
import { P, loadModes, resolve as resolveToken } from '../studio/chrome/tokens.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const UI = join(ROOT, 'dist/ui.html');
const hooks = hookGuard(import.meta.url);

let failed = 0;
let executed = 0;
const failures = [];
/** The label of the last check made, for a bounded call's failure (#4647). */
let lastCheck = '';
const ok = (cond, label) => {
  lastCheck = label;
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  failures.push(label);
  console.error(`  ✗ ${label}`);
};

if (!existsSync(UI)) {
  console.error(`✗ ${UI} is missing — run \`npm run -w @prism3/plugin build\` first.`);
  process.exit(1);
}
const server = createServer(async (_req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(await readFile(UI)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
// #3138: Google Fonts answers every request with nothing here (`test-web-fonts-stub.mjs`), so a run never reaches it.
const browser = await launchWithoutWebFonts(chromium);
/** #4647: every evaluate, raw input and CDP command on every page this suite opens is bounded (`boundEvaluates`,
 *  test-bounded.mjs, as in test-chrome), so a busy page fails the call by name, with its call site and the last check
 *  reached, in 60 s, not at the job timeout. Installed before any page; `lint-chrome-bounds` holds it there. */
const evalBounds = await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check') });
process.on('exit', () => console.log(`bounded calls (#4647): ${evalBounds.calls} settled; the slowest took ${(evalBounds.slowestMs / 1000).toFixed(1)}s of the 60s bound — ${evalBounds.slowestSite}`));
const post = (page, msg) => page.evaluate((m) => window.postMessage({ pluginMessage: m }, '*'), msg);

// ── the file, typed here ──────────────────────────────────────────────────────────────────────────
const CAT = {
  setUp: true,
  collections: [
    { id: 'C:core', name: 'core', modes: ['Default'], items: [
      { name: 'pds3/core/palette/white', table: 0, value: '#FFFFFF' },
      { name: 'pds3/core/palette/black', table: 0, value: '#000000' },
      { name: 'pds3/core/palette/primary/100', table: 1, value: '#E0E0FF' },
      { name: 'pds3/core/palette/primary/200', table: 1, value: '#C0C0FF' },
      { name: 'pds3/core/dimension/4', table: 2, value: '4px' },
      { name: 'pds3/core/dimension/8', table: 2, value: '8px' },
      { name: 'pds3/core/font/size/16', table: 5, value: '16px' },
      { name: 'pds3/core/font/style/display', table: -1, value: 'Bold' },
    ] },
    { id: 'C:color', name: 'color', modes: ['light', 'dark'], items: [
      { name: 'pds3/color/text/primary', table: 3, value: '#111111' },
      { name: 'pds3/color/text/secondary', table: 3, value: '#555555' },
      { name: 'pds3/color/interactive/primary/fill/rest', table: 4, value: '#1E1EFF' },
    ] },
    { id: 'C:border-width', name: 'border-width', modes: ['Default'], items: [{ name: 'pds3/border-width/hairline', table: -1, value: '1px' }] },
    { id: 'text-styles', name: 'Text styles', modes: [], textStyles: true, items: [{ name: 'body/md', table: 6, value: '' }] },
  ],
  tables: [
    { key: 'color|C:core|pds3/core/palette', title: 'Core — base', kind: 'color', page: 'Primitive tokens', rows: 2 },
    { key: 'color|C:core|pds3/core/palette/primary', title: 'Primary', kind: 'color', page: 'Primitive tokens', rows: 2 },
    { key: 'dimension|C:core|pds3/core/dimension', title: 'Dimension', kind: 'dimension', page: 'Primitive tokens', rows: 2 },
    { key: 'color|C:color|pds3/color/text', title: 'Text', kind: 'color', page: 'Semantic tokens', rows: 2 },
    { key: 'color|C:color|pds3/color/interactive', title: 'Interactive', kind: 'color', page: 'Semantic tokens', rows: 1 },
    { key: 'fontSize|C:core|pds3/core/font/size', title: 'Font size', kind: 'font', page: 'Primitive tokens', rows: 1 },
    { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', rows: 1 },
  ],
  notes: ['Not drawn until a later phase: 1 font style, 1 border width variable'],
};
const ALL_KEYS = CAT.tables.map((t) => t.key);


// ── reading the page ──────────────────────────────────────────────────────────────────────────────
const read = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const text = (s) => q(s)?.textContent ?? null;
  const box = (n) => n?.getAttribute('aria-checked') ?? null;
  return {
    heading: text('[data-p3="docs-heading"]'),
    docTabs: [...document.querySelectorAll('[data-p3="docs-tabs"] [role="tab"]')].map((t) => `${t.textContent}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`),
    warning: !!q('[data-p3="sg-setup-warning"]'),
    warningText: text('[data-p3="sg-setup-warning"]'),
    warningButton: !!q('[data-p3="sg-setup-warning"] button'),
    summary: text('[data-p3="sg-summary"]'),
    pageButtons: [...(q('[data-p3="style-guides"]')?.querySelectorAll('.p3-btn-primary') ?? [])].length,
    sgAdd: q('[data-p3="sg-add"]')?.textContent ?? null,
    kinds: { color: box(q('[data-p3="sg-kind-color"]')), dimension: box(q('[data-p3="sg-kind-dimension"]')), font: box(q('[data-p3="sg-kind-font"]')), text: box(q('[data-p3="sg-kind-text"]')) },
    mode: (() => { const s = q('[data-p3="sg-mode"]'); return s ? { disabled: s.disabled, options: [...s.options].map((o) => o.textContent) } : null; })(),
    collections: [...(q('[data-p3="sg-collection"]')?.options ?? [])].map((o) => o.textContent),
    groups: [...document.querySelectorAll('[data-p3="sg-group"]')].map((r) => ({
      id: r.dataset.id, name: r.querySelector('.p3-sg-name')?.textContent, box: box(r.querySelector('[data-p3="sg-box"]')),
      disabled: r.querySelector('[data-p3="sg-box"]')?.getAttribute('aria-disabled') === 'true', later: r.querySelector('[data-p3="sg-later"]')?.textContent ?? null,
    })),
    leaves: [...document.querySelectorAll('[data-p3="sg-leaf"]')].map((r) => ({ id: r.dataset.id, boxed: !!r.querySelector('[data-p3="sg-box"]') })),
    titleEntry: !!q('[data-p3="style-guides"] textarea'),
    groupsShown: Object.entries({ all: '[data-p3="sg-group-all"]', color: '[data-p3="sg-group-color"]', dimension: '[data-p3="sg-group-dimension"]', font: '[data-p3="sg-group-font"]', text: '[data-p3="sg-group-text"]' }).filter(([, sel]) => q(sel)).map(([g]) => g),
    rem: q('[data-p3="sg-opt-rem"]') ? q('[data-p3="sg-opt-rem"]').getAttribute('aria-checked') === 'true' : null,
    tokenNames: [...document.querySelectorAll('[data-p3="sg-opt-token-names"] [role="radio"]')].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`),
    nameCell: q('[data-p3="sg-opt-name-cell"]') ? q('[data-p3="sg-opt-name-cell"]').getAttribute('aria-checked') === 'true' : null,
    switchRoles: [...document.querySelectorAll('[data-p3="sg-opt-rem"], [data-p3="sg-opt-name-cell"], [data-p3="sg-opt-aliases"]')].map((n) => n.getAttribute('role')),
    valueFormat: (() => { const s = q('[data-p3="sg-opt-value-format"]'); return s ? { value: s.value, options: [...s.options].map((o) => o.textContent) } : null; })(),
    colorSample: (() => { const s = q('[data-p3="sg-opt-color-sample"]'); return s ? { value: s.value, options: [...s.options].map((o) => o.textContent) } : null; })(),
    fontSample: (() => { const s = q('[data-p3="sg-opt-font-sample"]'); return s ? { value: s.value, options: [...s.options].map((o) => o.textContent) } : null; })(),
    layout: q('[data-p3="frame"]')?.dataset.layout ?? null,
    sent: window.__sent,
  };
});
const sentOf = (st, type) => st.sent.filter((m) => m.type === type);
/** The last Documentation record the panel saved, or null. */
const lastSave = (st) => sentOf(st, 'doc-settings-save').at(-1)?.settings ?? null;
/** The style-guide settings the file holds after the panel's saves (`openPage`). */
const fileGuides = (page) => page.evaluate(() => window.__file.styleGuide);
/** Plain JSON with sorted keys, so a payload compares by content, not by its keys' order. */
const canon = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));

/** The file's Documentation record as the host answers it on open (`doc-settings`). Both switches on, nothing saved. */
const RECORD = { panels: true, cover: true, styleGuide: null };

/** A panel on Documentation › Style guides, from the rail, at the given width. The host's record is posted first, as the
 *  main thread posts it on `ui-ready`, so the page can restore from it and save from then on. */
/** The brand the file holds: the one the panel boots on, so what is drawn is what it was before the answer. */
const FILE_BRAND = JSON.parse(await readFile(new URL('../../packages/engine/schema/example-brands.json', import.meta.url), 'utf8')).prism3;
const openPage = async (width = 1280, height = 820, record = RECORD) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await watchMarks(page, (line) => ok(false, `#5827: the panel drew a warning, success or failure character, where Studio's icon belongs — ${line}`));
  await hooks.watch(page);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
  await hooks.need(page, '[data-p3="frame"]');
  // #6646: the file holds a brand, as the host says at boot. Until it answers, Updates lists nothing.
  await post(page, { type: 'restore-input', input: FILE_BRAND });
  await page.evaluate((file) => {
    window.__sent = [];
    // THE FILE (#5817): a save carries only what changed, so what the file then holds is its record with the save laid over
    // it, as `saveDocSettings` lays it. An arm that answers a save answers `window.__file`, never the save.
    window.__file = file;
    window.addEventListener('message', (e) => {
      const m = e.data && e.data.pluginMessage;
      if (m && /^(style-guide|file-setup|doc-settings-save|file-sets|apply-theme|build-components|draw-specs|panels-clean)/.test(m.type)) window.__sent.push(m);
      if (!m || m.type !== 'doc-settings-save') return;
      const { guidesDrawn, guidesOver, ...sent } = m.settings, was = window.__file, own = was.styleGuide, sg = sent.styleGuide;
      const styleGuide = guidesDrawn ? { ...sg, ...own, added: ((own ?? sg).added ?? []).filter((k) => !guidesDrawn.includes(k)) } : sg ? { ...own, ...sg, ...(own?.opt && sg.opt ? { opt: { ...own.opt, ...sg.opt } } : {}) } : own;
      window.__file = { ...was, ...sent, cover: sent.cover ?? was.cover, styleGuide };
    });
  }, record);
  await post(page, { type: 'doc-settings', settings: record });
  await hooks.click(page.locator('[data-p3="rail-documentation"]'));
  await hooks.need(page, '[data-p3="documentation"]');
  await hooks.need(page, '[data-p3="style-guides"]');
  return { page, errors };
};
/**
 * WAIT ON THE CONDITION, NEVER ON THE CLOCK (#2171's CI round). The page hears the main thread through `postMessage`,
 * which is asynchronous, and what it posts reaches this window the same way, so every assertion below first waits for
 * the state it reads to have arrived: the message handled, the DOM drawn, the post caught. A wait that runs out is a
 * named ✗ saying what it waited for and what the page showed, and the run goes on; it never throws. The fixed 120 ms
 * sleeps this replaces could read the page before a loaded runner had delivered the message.
 */
const WAIT_MS = 8000;
const until = async (page, label, fn, arg) => {
  try { await page.waitForFunction(fn, arg, { timeout: WAIT_MS }); return true; } catch {
    const saw = await read(page).then((st) => JSON.stringify({ draw: st.draw, warning: st.warning, runLine: st.runLine, tables: st.tables, focus: st.focus, drawerOpen: st.drawerOpen, layout: st.layout, sent: st.sent.map((m) => m.type) }).slice(0, 600), () => 'the page could not be read');
    ok(false, `wait: ${label} — not within ${WAIT_MS} ms; the page showed ${saw}`);
    return false;
  }
};
/** At least `n` messages of `type` posted by the panel (caught on this window). */
const posted = (page, type, n) => until(page, `${n} "${type}" posted`, ([t, k]) => window.__sent.filter((m) => m.type === t).length >= k, [type, n]);
/** #2211 (X4 A, F1 A): what a disabled control on the page draws, beside the Prism3 disabled roles it should draw,
 *  each resolved by the browser through a probe that holds only `var(--p3-…)`, so neither side reads the page's rule. */
const skinOf = (page, hook) => page.evaluate((k) => {
  const el = document.querySelector(`[data-p3="${k}"]`);
  if (!el) return null;
  const cs = getComputedStyle(el);
  const probe = document.createElement('span');
  el.parentElement.append(probe);
  const role = (v) => { probe.style.color = `var(--p3-${v})`; return getComputedStyle(probe).color; };
  const roles = { fill: role('disabled-fill'), edge: role('disabled-edge'), ink: role('disabled-ink') };
  probe.remove();
  const sides = ['top', 'right', 'bottom', 'left'];
  return { roles, bg: cs.backgroundColor, ink: cs.color, edges: sides.map((x) => cs.getPropertyValue(`border-${x}-color`)),
    dashed: sides.filter((x) => cs.getPropertyValue(`border-${x}-style`) === 'dashed') };
}, hook);
/** The page has drawn the catalog's tree. */
const treeDrawn = (page) => until(page, 'the catalog drawn as a tree', () => document.querySelectorAll('[data-p3="sg-group"]').length > 0);
const groupBox = (id) => `[data-p3="sg-group"][data-id="${id}"] [data-p3="sg-box"]`;
/** H4–H9's defaults, as the page saves them: typed here. */
const DEFAULT_OPT = { header: 'dark', aliases: true, description: true, nameCell: false, rem: false, valueFormat: 'hex', colorSample: 'auto',
  dimensionDisplay: 'filled', fontSample: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'full' };

// ── Q667 A, Q2909.21 A, P8 ───────────────────────────────────────────────────────────────────────
console.log('\nopening Documentation, and a file not set up (Q667 A, Q2909.21 A, P8)');
{
  const { page, errors } = await openPage();
  await posted(page, 'style-guide-catalog-request', 1);
  let st = await read(page);
  ok(st.heading === 'Docs' && st.layout === 'page' && JSON.stringify(st.docTabs) === JSON.stringify(['Style guides*', 'Usage', 'Cover', 'Specs']),
    `Q667 A, Q2909.21 A: the rail opens Documentation, full width, tabs Style guides · Usage · Cover · Specs, Style guides first (${JSON.stringify({ heading: st.heading, layout: st.layout, tabs: st.docTabs })})`);
  ok(sentOf(st, 'style-guide-catalog-request').length === 1, `the page asks the main thread for the file's catalog once, on open (${sentOf(st, 'style-guide-catalog-request').length})`);
  await post(page, { type: 'style-guide-catalog', catalog: { ...CAT, setUp: false } });
  await until(page, 'the not-set-up warning drawn', () => !!document.querySelector('[data-p3="sg-setup-warning"]'));
  st = await read(page);
  ok(st.warning && st.warningText === 'This file isn’t set up yet. The first Update file sets it up.' && !st.warningButton,
    `P8 (#2909): not set up: the warning says the first Update file sets the file up, and carries no button of its own (${JSON.stringify({ w: st.warningText, button: st.warningButton })})`);
  // #4762 (owner decision, 2026-12-02): its one filled action is the add, which queues for Update file; still no Draw.
  ok(st.pageButtons === 1 && st.sgAdd !== null, `Q2909.23 A, #4762: the page draws no Draw; its one filled action is the add (${st.pageButtons}, ${JSON.stringify(st.sgAdd)})`);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await until(page, 'the set-up catalog adopted: no warning', () => !document.querySelector('[data-p3="sg-setup-warning"]'));
  st = await read(page);
  ok(!st.warning && st.summary === '7 tables · 10 variables, 1 text style', `P12: once set up, the summary reads "7 tables · 10 variables, 1 text style" (${JSON.stringify(st.summary)})`);
  ok(sentOf(st, 'doc-settings-save').length === 0, `Q2909.23 A: opening and reading the file saves nothing (${sentOf(st, 'doc-settings-save').length} saves)`);
  const bar = await page.evaluate(() => ({ figma: [...document.querySelectorAll('[data-p3="top-bar"] button')].filter((b) => b.textContent.trim() === 'Figma').length, update: !!document.querySelector('[data-p3="top-bar"] [data-p3="update-file"]') }));
  ok(bar.figma === 0 && bar.update, `Q668 A: the top bar has no Figma menu, and Update file (${JSON.stringify(bar)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── SG4: a catalog the host could not read ───────────────────────────────────────────────────────
console.log('\na file the host could not read (SG4)');
{
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: 'in getLocalVariablesAsync: the document is closed' });
  await until(page, 'the read error drawn', () => !!document.querySelector('[data-p3="sg-read-error"]'));
  const said = await page.evaluate(() => document.querySelector('[data-p3="sg-read-error"]')?.textContent ?? null);
  ok(said === "Couldn't read this file's variables. Close the page and open it again.",
    `SG4: a catalog the host could not read says exactly the approved words, never the host's message (${JSON.stringify(said)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── P2, P3, P4, P5, H4–H9, and every change kept in the file (Q2909.23 A) ──────────────────────────
console.log('\nselection and options, saved in the file (P2–P5, H4–H9, Q2909.23 A)');
{
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  let st = await read(page);
  ok(st.mode?.disabled === true && JSON.stringify(st.mode.options) === JSON.stringify(['Every mode']), `P4: Mode is "Every mode", fixed (${JSON.stringify(st.mode)})`);
  const modeSkin = await skinOf(page, 'sg-mode');
  ok(modeSkin && modeSkin.dashed.length === 0 && modeSkin.bg === modeSkin.roles.fill && modeSkin.ink === modeSkin.roles.ink && modeSkin.edges.every((c) => c === modeSkin.roles.edge),
    `#2155 F1 A: the fixed Mode select draws the disabled field, no dashed edge (${JSON.stringify(modeSkin)})`);
  ok(JSON.stringify(st.collections) === JSON.stringify(['Every collection', 'core', 'color', 'border-width', 'Text styles']), `the Collection list: every collection, then each, the text styles as "Text styles" (${st.collections})`);
  const bw = st.groups.find((g) => g.name === 'border-width');
  ok(bw?.later === 'Later phase' && bw.disabled && bw.box === 'false', `P5: a later-phase group is tagged "Later phase", and its box is off and cannot be checked (${JSON.stringify(bw)})`);
  await hooks.click(page.locator(groupBox('C:border-width:border-width/pds3/border-width')), { force: true });
  st = await read(page);
  ok(st.groups.find((g) => g.name === 'border-width')?.box === 'false' && st.summary?.startsWith('7 tables') && sentOf(st, 'doc-settings-save').length === 0, 'P5: clicking it checks nothing, and saves nothing');
  ok(JSON.stringify(st.kinds) === JSON.stringify({ color: 'true', dimension: 'true', font: 'true', text: 'true' }), `P2: every kind box starts checked (${JSON.stringify(st.kinds)})`);
  ok(JSON.stringify(st.groupsShown) === JSON.stringify(['all', 'color', 'dimension', 'font', 'text']), `options: a group per kind in the selection (${st.groupsShown})`);
  ok(st.valueFormat?.value === 'hex' && JSON.stringify(st.valueFormat.options) === JSON.stringify(['Hex', 'RGB-A', 'HSL', 'HSB']), `H4: all four value formats, Hex by default (${JSON.stringify(st.valueFormat)})`);
  ok(st.colorSample?.value === 'auto' && JSON.stringify(st.colorSample.options) === JSON.stringify(['From each token’s role', 'Generic', 'Text', 'Border', 'Icon', 'Transparency']),
    `H5: "From each token’s role" and five overrides (${JSON.stringify(st.colorSample)})`);
  ok(st.rem === false, `H6: REM is a switch, off by default (${st.rem})`);
  ok(st.fontSample?.value === 'auto' && JSON.stringify(st.fontSample.options) === JSON.stringify(['From each variable’s kind', 'Generic', 'Family', 'Size', 'Weight', 'Letter spacing', 'Line height']),
    `H7: the font sample list (${JSON.stringify(st.fontSample)})`);
  ok(st.nameCell === false, `H9: the Name cell is off by default (${st.nameCell})`);
  ok(JSON.stringify(st.tokenNames) === JSON.stringify(['Full path*', 'Short']), `#2372: Token names offers Full path and Short, Full path by default (${JSON.stringify(st.tokenNames)})`);
  ok(JSON.stringify(st.switchRoles) === JSON.stringify(['switch', 'switch', 'switch']), `SG5 A: each option switch is a switch to assistive technology, role="switch" (${JSON.stringify(st.switchRoles)})`);

  // P2: the color kind box clears every color table; the tree follows; the file keeps the rest by key.
  await hooks.click(page.locator('[data-p3="sg-kind-color"]'));
  await posted(page, 'doc-settings-save', 1);
  st = await read(page);
  ok(st.kinds.color === 'false' && st.groups.find((g) => g.name === 'color')?.box === 'false' && st.groups.find((g) => g.name === 'core')?.box === 'mixed' && st.summary?.startsWith('3 tables'),
    `P2: the color kind box clears every color table: the color collection unchecks, core goes mixed, the summary counts 3 (${JSON.stringify({ kinds: st.kinds, summary: st.summary })})`);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: null, styleGuide: { tables: [ALL_KEYS[2], ALL_KEYS[5], ALL_KEYS[6]], view: null, opt: DEFAULT_OPT, added: [] } }),
    `Q2909.23 A: the first change in a file with nothing saved keeps the tables by key, the defaults and an empty queue (${JSON.stringify(lastSave(st))})`);
  ok(JSON.stringify(st.groupsShown) === JSON.stringify(['all', 'dimension', 'font', 'text']) && st.rem === false,
    `options: with no color selected, no Color group; REM shows for the lengths (${st.groupsShown})`);
  // #3553 Q-UI5 A: with every kind cleared, the summary says what will appear there and what produces it, in the owner's
  // words. The three kinds are then checked again, so the record below is the one the color case left.
  for (const sel of ['[data-p3="sg-kind-dimension"]', '[data-p3="sg-kind-font"]', '[data-p3="sg-kind-text"]']) await hooks.click(page.locator(sel));
  st = await read(page);
  ok(st.summary === 'Pick a collection or a kind to see the tables you can add to Update file.', `#3553 Q-UI5 A: an empty selection says what produces the tables (${JSON.stringify(st.summary)})`);
  for (const sel of ['[data-p3="sg-kind-dimension"]', '[data-p3="sg-kind-font"]', '[data-p3="sg-kind-text"]']) await hooks.click(page.locator(sel));
  st = await read(page);
  ok(st.summary?.startsWith('3 tables'), `#3553 Q-UI5 A: premise, checking the three kinds again restores the 3 tables (${JSON.stringify(st.summary)})`);
  await hooks.click(page.locator(groupBox('C:color:color/pds3/color')));
  await hooks.click(page.locator(groupBox('C:core:core/pds3/core')));
  await hooks.click(page.locator(groupBox('C:core:core/pds3/core')));
  st = await read(page);
  ok(st.kinds.color === 'mixed' && st.kinds.dimension === 'false' && st.summary?.startsWith('3 tables'),
    `P2: checking the color collection in the tree and clearing core leaves the color kind mixed (${JSON.stringify(st.kinds)}, ${st.summary})`);
  // #5404 (owner decision 2026-12-14): no field adds a table by its typed title. Text alone is picked in the tree.
  ok(st.titleEntry === false, `#5404: the page has no field for adding a table by typed title (${st.titleEntry})`);
  await hooks.click(page.locator('[data-p3="sg-select-all"]'));
  await hooks.click(page.locator('[data-p3="sg-group"][data-id="C:color:color/pds3/color"] [data-p3="sg-fold"]'));
  await hooks.click(page.locator(groupBox('C:color:color/pds3/color/text')));
  await hooks.click(page.locator('[data-p3="sg-group"][data-id="C:color:color/pds3/color"] [data-p3="sg-fold"]'));
  st = await read(page);
  ok(st.summary === '1 table · 2 variables' && st.kinds.color === 'mixed', `P2, P3: checking Text in the tree selects its one table (${JSON.stringify(st.summary)})`);
  ok(JSON.stringify(st.groupsShown) === JSON.stringify(['all', 'color']) && st.rem === null, `H1, H6: a color-only selection shows the Color options and no REM (${st.groupsShown}, rem ${st.rem})`);
  await hooks.click(page.locator(groupBox('C:core:core/pds3/core')));
  await hooks.click(page.locator('[data-p3="sg-group"][data-id="C:core:core/pds3/core"] [data-p3="sg-fold"]'));
  await hooks.click(page.locator('[data-p3="sg-group"][data-id="C:color:color/pds3/color"] [data-p3="sg-fold"]'));
  await hooks.click(page.locator('[data-p3="sg-group"][data-id="C:color:color/pds3/color/text"] [data-p3="sg-fold"]'));
  st = await read(page);
  const inText = st.leaves.filter((l) => l.id.startsWith('C:color:color/pds3/color/text/'));
  ok(inText.length === 2 && inText.every((l) => !l.boxed), `P3: whole tables: Text's variables show, with no box of their own (${JSON.stringify(inText)})`);
  const palette = st.leaves.filter((l) => /palette\/(white|black)$/.test(l.id));
  ok(palette.length === 2 && palette.every((l) => l.boxed), `P3: white and black sit in a group spanning two tables, so each carries its table's box (${JSON.stringify(palette)})`);
  const before = sentOf(st, 'doc-settings-save').length;
  await hooks.click(page.locator('[data-p3="sg-opt-token-names-short"]'));
  await posted(page, 'doc-settings-save', before + 1);
  st = await read(page);
  // (mutation: `changedOf` answering the whole record → `#5817 sent`)
  ok(canon(lastSave(st)?.styleGuide) === canon({ opt: { tokenNames: 'short' } }), `#5817 sent: an option's save carries that option alone (${JSON.stringify(lastSave(st)?.styleGuide)})`);
  const kept2 = await fileGuides(page);
  ok(JSON.stringify(kept2?.tables) === JSON.stringify([ALL_KEYS[0], ALL_KEYS[1], ALL_KEYS[2], ALL_KEYS[3], ALL_KEYS[5]]) && kept2?.opt?.tokenNames === 'short',
    `#2372, Q2909.23 A: a part selection is kept by key, and Token names set to Short with it (${JSON.stringify(kept2)})`);
  ok(sentOf(st, 'style-guide').length === 0, `Q2909.23 A: no change on the page draws anything (${sentOf(st, 'style-guide').length} style-guide posted)`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── Q2909.23 A: a saved record is restored, and Update file draws with it ─────────────────────────
// The record is typed here: Primary and Text by key, Token names Short, REM on. Update file's style guides post is
// asserted whole, by literal: the options a run takes, not the page's own spelling of them.
console.log('\na saved record restored, and Update file draws with it (Q2909.23 A)');
const SAVED = { tables: [ALL_KEYS[1], ALL_KEYS[3]], view: null, opt: { ...DEFAULT_OPT, tokenNames: 'short', rem: true } };
/** #4762 (owner decisions, 2026-12-02): SAVED with its two tables queued by Docs' add action, as the file keeps it. */
const QUEUED = { ...SAVED, added: [ALL_KEYS[1], ALL_KEYS[3]] };
/** Open Update file on a set-up file holding every set, and run its Style guides item alone. The file's tables are
 *  answered as the overlay opens, before the file's sets, so the checklist is drawn with them heard: `ticks.count` is
 *  the Style guides row's count as the checklist shows it before the run (#4480 Q2 A), null when the row shows none, and
 *  `ticks.asked` how many times opening Update file asked the main thread for the file's tables. */
/** #4762 (owner decisions): Update file lists Style guides, ticked, while a queued table is missing or a drawn one is
 *  stale. `catalog` is the file's tables as the host answers both the opening and the step, `drawn` typed per table. */
const drawnAs = (d) => ({ ...CAT, tables: CAT.tables.map((t, i) => (d[i] ? { ...t, drawn: d[i] } : { ...t })) });
const ALL_CHANGED = drawnAs(CAT.tables.map(() => 'changed'));
/** `readFails` (#6065): the step's own read answers with that error and an empty catalog, as `main.ts` posts one that threw. */
const runGuides = async (page, catalog = CAT, readFails = null) => {
  const before = (await read(page)).sent.filter((m) => m.type === 'style-guide-catalog-request').length;
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, { type: 'style-guide-catalog', catalog });
  await post(page, { type: 'file-sets', present: [], setUp: true });
  // #4992 S1: a row in the Queue reads as ticked ('true'), one under Not in this update as unticked ('false').
  await until(page, 'the checklist drawn', () => !!document.querySelector('[data-p3="update-row-guides"], [data-p3="update-left-row"][data-id="guides"]'));
  const ticks = await page.evaluate(() => ({ theme: document.querySelector('[data-p3="update-row-theme"]') ? 'true' : 'false', guides: document.querySelector('[data-p3="update-row-guides"]') ? 'true' : 'false',
    count: document.querySelector('[data-p3="update-row-guides"] [data-p3="update-guides-count"]')?.textContent ?? null }));
  // The checklist is drawn after the panel heard the answers to this opening's posts, so every post it made is caught.
  ticks.asked = (await read(page)).sent.filter((m) => m.type === 'style-guide-catalog-request').length - before;
  // #3023 Q701 B: unticking Theme checks the file again; it is answered as the first read was. Since #3422 (Q44 A) Theme
  // opens unticked on a file that matches the brand, so there may be nothing to untick.
  if (ticks.theme === 'true') {
    await hooks.click(page.locator('[data-key="remove-item=theme"]'));
    await posted(page, 'file-sets-request', 2);
    await post(page, { type: 'file-sets', present: [], setUp: true });
    await until(page, 'the checklist drawn again', () => !!document.querySelector('[data-p3="update-row-guides"], [data-p3="update-left-row"][data-id="guides"]'));
  }
  // #4762: Style guides open ticked while listed, so nothing is ticked by hand here. Re-review nit 1: the row is read as
  // ticked right before Update file's action, so a shell that lists it unticked fails here by name, not by a timeout on
  // a disabled button. (mutation: the shell's tick-follow line forcing `guides: false` → `#4762 ticked before the run`)
  const tick = await page.evaluate(() => (document.querySelector('[data-p3="update-row-guides"]') ? 'true' : document.querySelector('[data-p3="update-left-row"][data-id="guides"]') ? 'false' : null));
  ok(tick === 'true', `#4762 ticked before the run: Update file's Style guides row is ticked as Update file is chosen (${JSON.stringify(tick)})`);
  // The step asks for the file's tables afresh as it starts: one more request than before Update file's action.
  const asked = (await read(page)).sent.filter((m) => m.type === 'style-guide-catalog-request').length;
  // The badge's name as Update file is chosen: while the run goes the button names the run instead (#4992 S2).
  ticks.badge = await page.evaluate(() => document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? null);
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await posted(page, 'style-guide-catalog-request', asked + 1);
  if (readFails) { await post(page, { type: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: readFails }); return ticks; }
  await post(page, { type: 'style-guide-catalog', catalog });
  await posted(page, 'style-guide', 1);
  return ticks;
};
{
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: false, styleGuide: QUEUED });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  let st = await read(page);
  ok(st.summary?.startsWith('2 tables') && st.kinds.color === 'mixed' && st.kinds.dimension === 'false' && JSON.stringify(st.tokenNames) === JSON.stringify(['Full path', 'Short*']),
    `Q2909.23 A: on open the page restores the file's record: Primary and Text, color mixed, Token names Short (${JSON.stringify({ summary: st.summary, kinds: st.kinds, tokenNames: st.tokenNames })})`);
  ok(sentOf(st, 'doc-settings-save').length === 0, `Q2909.23 A: restoring saves nothing (${sentOf(st, 'doc-settings-save').length})`);
  const ticks = await runGuides(page);
  ok(ticks.theme === 'false' && ticks.guides === 'true', `#3422 Q44 A, #4762: on a set-up file that matches the brand the checklist opens with the theme unticked and the two queued style guides ticked (${JSON.stringify(ticks)})`);
  // #2366 (owner decision A; #4086 review): while the run holds Style guides' Options (`fieldset.p3-sg-plain` disabled),
  // every segmented choice in it draws Prism3's disabled skin by the `.p3-mode` mapping, as every other held control
  // does: the others the text skin (disabled text, no edge); the checked one, since #4803 (the owner, 2026-12-02 and
  // 2026-12-03), keeps the body ink with its edge dimmed to `held-edge` (`color.border.secondary`, #5205; the hairline `line-1` before) on a gray fill, `held-fill`, the one
  // chrome value made for it, visibly darker than the live page fill (never the live fill itself). Expected
  // colors come from the roles, resolved on a probe, never from the rule under test. On main's CSS these choices drew
  // their live skin while held.
  const held = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const role = (v) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
    const want = { text: role('--p3-disabled-text'), selFill: role('--p3-held-fill'), liveFill: role('--p3-bg-page'), selInk: role('--p3-text'), selEdge: role('--p3-held-edge') };
    probe.remove();
    const tabs = [...document.querySelectorAll('[data-p3^="sg-opt-"].p3-seg-tab')];
    const clear = (c) => c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);
    const on = (n) => ['aria-checked', 'aria-pressed', 'aria-selected'].some((a) => n.getAttribute(a) === 'true');
    const bad = tabs.flatMap((n) => {
      const c = getComputedStyle(n);
      const ok = n.matches(':disabled') && (on(n)
        ? c.color === want.selInk && c.backgroundColor === want.selFill && c.backgroundColor !== want.liveFill && c.borderTopColor === want.selEdge
        : c.color === want.text && clear(c.backgroundColor) && clear(c.borderTopColor));
      return ok ? [] : [`${n.getAttribute('data-p3')} (${on(n) ? 'checked' : 'unchecked'}): disabled ${n.matches(':disabled')}, ink ${c.color}, fill ${c.backgroundColor}, edge ${c.borderTopColor}`];
    });
    return { n: tabs.length, checked: tabs.filter(on).length, bad, want };
  });
  ok(held.n >= 4 && held.checked >= 1 && held.bad.length === 0,
    `#2366 held options: while the run holds Style guides' Options, each segmented choice draws the .p3-mode mapping: checked, a gray fill (not the live one), the live ink and a dimmed edge (#4803); the others, the text skin (${held.n} read, ${held.checked} checked) — ${held.bad.slice(0, 3).join('; ') || JSON.stringify(held.want)}`);
  st = await read(page);
  const drawn = sentOf(st, 'style-guide')[0]?.options;
  const WANT = { header: 'dark', aliases: true, description: true, titleCell: false, rem: true, valueFormat: 'hex', display: 'auto', dimensionDisplay: 'filled',
    fontDisplay: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'short', tables: [ALL_KEYS[1], ALL_KEYS[3]] };
  ok(canon(drawn) === canon(WANT), `Q2909.23 A, #4762: Update file draws the queued tables by key, with the saved options (${JSON.stringify(drawn)})`);
  ok(ticks.count === '2 tables', `#4480 Q2 A: with 2 tables queued, Update file's Style guides row says "2 tables" before the run (${JSON.stringify(ticks.count)})`);
  ok(sentOf(st, 'apply-theme').length === 0 && sentOf(st, 'build-components').length === 0, `an unticked item is not run: no theme, no sets (${sentOf(st, 'apply-theme').length}, ${sentOf(st, 'build-components').length})`);
  // The run's table list, as the main thread sends it before drawing (#2561 reads the verdict pill this run leaves).
  await post(page, { type: 'style-guide-tables', tables: [{ key: ALL_KEYS[1], title: 'Primary', page: '↳ Semantic tokens' }, { key: ALL_KEYS[3], title: 'Text', page: '↳ Semantic tokens' }] });
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 2 tables', summary: '2 tables updated in place' });
  await until(page, "Update file idle after the run's verdict", () => !/, updating, /.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? ''));
  const busy = await page.evaluate(() => /, updating, /.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? '') || null);
  ok(busy === null, `the run ends with the style guide's verdict: Update file is idle again (its name says a run: ${busy})`);
  // #4762: the run drew both queued tables, so they leave the queue; the settings stay as saved.
  st = await read(page);
  ok(JSON.stringify(lastSave(st)?.styleGuide?.added) === '[]' && JSON.stringify(lastSave(st)?.styleGuide?.tables) === JSON.stringify([ALL_KEYS[1], ALL_KEYS[3]]) && lastSave(st)?.styleGuide?.opt?.tokenNames === 'short',
    `#4762 drawn leaves the queue: after the run, the file's record keeps its settings and queues nothing (${JSON.stringify(lastSave(st)?.styleGuide)})`);
  // #2561 (owner decision A): the verdict pill is one step down the chrome's type scale (12px to 10px) with tighter sides
  // (12px to 8px), and stays a 24px target: it is a button. Expected px typed here, never read from the stylesheet.
  await until(page, 'the verdict pill drawn', () => !!document.querySelector('[data-p3="sg-verdict"]'));
  const pill = await page.evaluate(() => { const n = document.querySelector('[data-p3="sg-verdict"]'); const c = n && getComputedStyle(n);
    return c && { fs: c.fontSize, pl: c.paddingLeft, pr: c.paddingRight, h: n.getBoundingClientRect().height, tag: n.tagName.toLowerCase(), text: n.textContent.trim(), icon: n.querySelector('svg')?.dataset.glyph ?? null }; });
  ok(!!pill && pill.fs === '10px' && pill.pl === '8px' && pill.pr === '8px' && pill.h >= 24 && pill.tag === 'button' && pill.text === 'style guide: 2 tables' && pill.icon === 'check',
    `#2561: the verdict pill draws 10px type with 8px sides, still a 24px button (${JSON.stringify(pill)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #4480 (owner decisions Q1 A and Q2 A, 2026-11-23): the owner's path, as seen on the demo file. Nothing is saved when
  // the panel opens. On the page: Collection = core, Deselect all, then the Color kind, each save answered as the main
  // thread answers it (`doc-settings`, the record as kept). What the page shows is core's two color tables, and that is
  // what is drawn: the page's summary says 2 tables, Update file's Style guides row says "2 tables" before the run, and
  // the run posts those two keys and no other. Before Q1 A the other collections' tables, still selected out of view,
  // were drawn too (5 of 7 here; nearly every table of 45 on the demo file), and before Q2 A the row said no count.
  const { page, errors } = await openPage();
  await page.evaluate(() => window.addEventListener('message', (e) => {
    const m = e.data && e.data.pluginMessage;
    if (m && m.type === 'doc-settings-save') window.postMessage({ pluginMessage: { type: 'doc-settings', settings: window.__file } }, '*');
  }));
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  await hooks.selectOption(page.locator('[data-p3="sg-collection"]'), 'C:core');
  await until(page, 'core alone in view', () => document.querySelectorAll('[data-p3="sg-group"][data-id^="C:color:"]').length === 0);
  await hooks.click(page.locator('[data-p3="sg-select-all"]'));
  await hooks.click(page.locator('[data-p3="sg-kind-color"]'));
  await posted(page, 'doc-settings-save', 3);
  let st = await read(page);
  const inFile = await fileGuides(page);
  ok(st.summary?.startsWith('2 tables') && inFile?.view === 'C:core' && !inFile.added?.length,
    `#4480 Q1 A, #4762: with core in view, Deselect all then Color, the page says it draws 2 tables, keeps the core view in the file, and queues nothing yet (${JSON.stringify({ summary: st.summary, view: inFile?.view, added: inFile?.added })})`);
  // #4762 (owner decision, 2026-12-02): the add action queues what the page shows. (mutation: the add saving no queue →
  // `#4762 add queues`, and the run below drawing nothing)
  const addText = await page.locator('[data-p3="sg-add"]').textContent();
  await hooks.click(page.locator('[data-p3="sg-add"]'));
  await posted(page, 'doc-settings-save', 4);
  st = await read(page);
  ok(addText === 'Add 2 tables to file' && JSON.stringify(lastSave(st)?.styleGuide?.added) === JSON.stringify([ALL_KEYS[0], ALL_KEYS[1]]),
    `#4762 add queues: Docs' add action ("${addText}") queues core's two color tables by key (${JSON.stringify(lastSave(st)?.styleGuide?.added)})`);
  const ticks = await runGuides(page);
  st = await read(page);
  const drawn = sentOf(st, 'style-guide')[0]?.options;
  ok(canon(drawn?.tables) === canon([ALL_KEYS[0], ALL_KEYS[1]]), `#4480 Q1 A: Update file with Style guides ticked draws only the tables shown picked on the page, core's two color tables (${JSON.stringify(drawn?.tables ?? 'every table')})`);
  ok(ticks.count === '2 tables' && ticks.count === `${drawn?.tables?.length ?? ALL_KEYS.length} tables`,
    `#4480 Q2 A: before the run, Update file's Style guides row says "2 tables", the number of tables the run then draws (row ${JSON.stringify(ticks.count)}, drawn ${drawn?.tables?.length ?? 'every table'})`);
  ok(ticks.asked === 1, `#4480 Q2 A: opening Update file asks the main thread for the file's tables once, so the row counts the file as it is (${ticks.asked} asked)`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // CONTROL: nothing saved, every table drawn and stale (a file drawn before Docs kept a record, or by an agent): every
  // table is due, drawn with the defaults and no tables filter, so the run judges superseded tables.
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  const ticks = await runGuides(page, ALL_CHANGED);
  const st = await read(page);
  const drawn = sentOf(st, 'style-guide')[0]?.options;
  ok(ticks.count === '7 tables' && ticks.guides === 'true', `#4480 Q2 A, #4762, control: with nothing saved and every table stale, Update file's Style guides row says "7 tables", ticked (${JSON.stringify(ticks)})`);
  const WANT = { header: 'dark', aliases: true, description: true, titleCell: false, rem: false, valueFormat: 'hex', display: 'auto', dimensionDisplay: 'filled',
    fontDisplay: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'full' };
  ok(canon(drawn) === canon(WANT), `Q2909.23 A, control: with nothing saved and every table stale, Update file draws every table with the defaults and no tables filter (${JSON.stringify(drawn)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // Re-review finding 2 a (owner, 2026-12-02): THE ADD REPLACES THE QUEUE. Every table is selected on open, so the first
  // add queues all seven; then, with core in view, Deselect all and Color, the second add queues core's two color tables
  // and no other. Expected keys typed by index. (mutation: the shell's add appending to the queue → `#4762 add replaces`)
  const { page, errors } = await openPage();
  await page.evaluate(() => window.addEventListener('message', (e) => {
    const m = e.data && e.data.pluginMessage;
    if (m && m.type === 'doc-settings-save') window.postMessage({ pluginMessage: { type: 'doc-settings', settings: window.__file } }, '*');
  }));
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  const wide = await page.locator('[data-p3="sg-add"]').textContent();
  const n = (await read(page)).sent.filter((m) => m.type === 'doc-settings-save').length;
  await hooks.click(page.locator('[data-p3="sg-add"]'));
  await posted(page, 'doc-settings-save', n + 1);
  let st = await read(page);
  ok(wide === 'Add 7 tables to file' && canon(lastSave(st)?.styleGuide?.added) === canon(ALL_KEYS),
    `#4762 add queues: with every table selected, the add ("${wide}") queues all seven (${JSON.stringify(lastSave(st)?.styleGuide?.added)})`);
  await hooks.selectOption(page.locator('[data-p3="sg-collection"]'), 'C:core');
  await until(page, 'core alone in view', () => document.querySelectorAll('[data-p3="sg-group"][data-id^="C:color:"]').length === 0);
  await hooks.click(page.locator('[data-p3="sg-select-all"]'));
  await hooks.click(page.locator('[data-p3="sg-kind-color"]'));
  await until(page, 'the add counting 2 tables', () => document.querySelector('[data-p3="sg-add"]')?.textContent === 'Add 2 tables to file');
  st = await read(page);
  const fromAdd = sentOf(st, 'doc-settings-save').slice(n);
  ok(fromAdd.length > 1 && canon(fromAdd[0].settings?.styleGuide?.added) === canon(ALL_KEYS) && fromAdd.slice(1).every((m) => m.settings?.styleGuide && !['added', 'choice', 'list'].some((k) => k in m.settings.styleGuide)),
    `#4762 settings only, #5817: changing the view and the kinds says nothing of the queue or the choice, so the file keeps its own (${JSON.stringify(sentOf(st, 'doc-settings-save').map((m) => m.settings?.styleGuide?.added?.length))})`);
  // The view and kind changes each save the record (queue kept), and the last may still be on its way, so the add's own
  // save is waited for by what it holds, bounded, never by a count: a queue other than the seven, or none.
  await hooks.click(page.locator('[data-p3="sg-add"]'));
  try {
    await page.waitForFunction((k) => window.__sent.filter((m) => m.type === 'doc-settings-save').some((m) => m.settings?.styleGuide?.added && JSON.stringify(m.settings.styleGuide.added) !== k), JSON.stringify(ALL_KEYS), { timeout: 3000 });
  } catch { /* reported below, by name */ }
  st = await read(page);
  ok(JSON.stringify(lastSave(st)?.styleGuide?.added) === JSON.stringify([ALL_KEYS[0], ALL_KEYS[1]]),
    `#4762 add replaces: a second add with core's two color tables in view queues exactly those two, not the seven queued before (${JSON.stringify(lastSave(st)?.styleGuide?.added)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // Re-review finding 3 (owner, 2026-12-02): THE BADGE AFTER A RUN. Nothing saved, every table drawn and stale, so the
  // badge counts ", style guides" and the run redraws every table. Docs is closed first (Export open), as the page's own
  // re-request would otherwise mask the step's. When the step ends the panel asks for the file's tables again; answered
  // with every table current, the badge no longer counts style guides. (mutation: no re-request when the guides step
  // ends → `#4762 asked after the run` and `#4762 badge after the run`)
  const { page, errors } = await openPage();
  await page.evaluate(() => window.addEventListener('message', (e) => {
    const m = e.data && e.data.pluginMessage;
    if (m && m.type === 'doc-settings-save') window.postMessage({ pluginMessage: { type: 'doc-settings', settings: window.__file } }, '*');
  }));
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  await hooks.click(page.locator('[data-p3="rail-export"]'));
  await until(page, 'Docs closed', () => !document.querySelector('[data-p3="style-guides"]'));
  const badge = () => page.evaluate(() => document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? null);
  const ticks = await runGuides(page, ALL_CHANGED);
  const before = ticks.badge;
  ok(ticks.guides === 'true' && /, style guides$/.test(before ?? ''), `#4762 badge before the run: with every table stale the badge's name ends ", style guides" (${JSON.stringify(before)})`);
  const n = (await read(page)).sent.filter((m) => m.type === 'style-guide-catalog-request').length;
  await post(page, { type: 'style-guide-tables', tables: CAT.tables.map((t) => ({ key: t.key, title: t.title, page: `↳ ${t.page}` })) });
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 7 tables', summary: '7 tables updated in place' });
  await until(page, "Update file idle after the run's verdict", () => !/, updating, /.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? ''));
  let asked = false;
  try { await page.waitForFunction((k) => window.__sent.filter((m) => m.type === 'style-guide-catalog-request').length > k, n, { timeout: 3000 }); asked = true; } catch { /* reported below */ }
  ok(asked, `#4762 asked after the run: when the Style guides step ends the panel asks the main thread for the file's tables again (${(await read(page)).sent.filter((m) => m.type === 'style-guide-catalog-request').length - n} asked)`);
  if (asked) await post(page, { type: 'style-guide-catalog', catalog: drawnAs(CAT.tables.map(() => 'current')) });
  let after = null;
  try { await page.waitForFunction(() => !/style guides/.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? ''), null, { timeout: 3000 }); } catch { /* reported below */ }
  after = await badge();
  ok(!/style guides/.test(after ?? ''), `#4762 badge after the run: once the run redrew every stale table, the badge no longer counts style guides (${JSON.stringify(after)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #6065: a run whose Style guides step can't read the file ends as failed ──────────────────────────────────────
// The step reads the file's tables again as it starts. When that read fails it lists none, and the step went on to draw
// nothing and say so with a check mark. (mutation: the error not looked at, `main.ts` → `#6065 a failed read …`)
console.log('\na Style guides step that cannot read the file (#6065)');
{
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  await runGuides(page, ALL_CHANGED, 'the page could not be loaded');
  await page.waitForFunction(() => !!document.querySelector('[data-p3="update-receipt-verdict"]'), null, { timeout: 4000 }).catch(() => {});   // read below, by name
  const got = await page.evaluate(() => ({ verdict: document.querySelector('[data-p3="update-receipt-verdict"]')?.textContent ?? null, row: document.querySelector('[data-p3="update-receipt-word"]')?.textContent ?? null }));
  const sent = sentOf(await read(page), 'style-guide').length;
  if (got.verdict) await hooks.click(page.locator('[data-p3="update-receipt-history"]'));
  await page.waitForFunction(() => (document.querySelector('[data-p3="update-drawer"]')?.textContent ?? '').includes('Couldn’t read'), null, { timeout: 4000 }).catch(() => {});
  const why = await page.evaluate(() => (document.querySelector('[data-p3="update-drawer"]')?.textContent ?? '').includes('Couldn’t read the style guides: the page could not be loaded'));
  ok(sent === 0 && got.verdict === 'Stopped at Style guides' && got.row === 'Failed' && why, `#6065 a failed read ends the step as failed, draws nothing, and History says why (${sent} posted; ${JSON.stringify(got)}; the reason ${why ? 'said' : 'missing'})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #4762 (owner decisions, 2026-12-02): Style guides in Update file, as Components ─────────────────────────────────
// The file's tables and Docs' record are typed here. A fresh file with nothing added and nothing drawn lists no Style
// guides; nor does a saved setting with nothing added. Queued tables list the row, ticked, whether the file lacks them
// or holds them (re-review finding 1 a); with nothing added, every table current lists none; one drawn table stale lists
// it, ticked. (mutations: the shell listing the row whatever `guides`
// says → `#4762 first run` and `#4762 current`; a saved setting counted as queued → `#4762 settings only`; `guidesTickedOf`
// false → `#4762 queued` and `#4762 needs an update`.)
console.log('\nStyle guides in Update file: queued by the add, then when stale (#4762)');
{
  const openWith = async (page, catalog, setUp) => {
    const n = (await read(page)).sent.filter((m) => m.type === 'file-sets-request').length;
    await hooks.click(page.locator('[data-p3="update-file"]'));
    await posted(page, 'file-sets-request', n + 1);
    await post(page, { type: 'style-guide-catalog', catalog });
    await post(page, { type: 'file-sets', present: [], setUp });
    await until(page, 'the checklist drawn', () => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'));
    const row = await page.evaluate(() => ({ listed: !!document.querySelector('[data-p3="update-row-guides"], [data-p3="update-left-row"][data-id="guides"]'), tick: document.querySelector('[data-p3="update-row-guides"]') ? 'true' : document.querySelector('[data-p3="update-left-row"][data-id="guides"]') ? 'false' : null }));
    await page.keyboard.press('Escape');
    await until(page, 'the checklist closed', () => !document.querySelector('[data-p3="update-drawer"]'));
    return row;
  };
  const fresh = await openPage(1280, 820, { panels: true, cover: false, styleGuide: null });
  const first = await openWith(fresh.page, CAT, false);
  ok(!first.listed && first.tick === null, `#4762 first run: on a fresh file with nothing added and no style guide drawn, Update file lists no Style guides (${JSON.stringify(first)})`);
  ok(fresh.errors.length === 0, `no console errors (${fresh.errors.slice(0, 2).join(' · ')})`);
  await fresh.page.close();
  const settingsOnly = await openPage(1280, 820, { panels: true, cover: false, styleGuide: SAVED });
  const only = await openWith(settingsOnly.page, CAT, true);
  ok(!only.listed, `#4762 settings only: a saved Docs setting with nothing added lists no Style guides (${JSON.stringify(only)})`);
  const current = await openWith(settingsOnly.page, drawnAs(CAT.tables.map(() => 'current')), true);
  ok(!current.listed, `#4762 current: with nothing added, every table drawn and current lists no Style guides (${JSON.stringify(current)})`);
  ok(settingsOnly.errors.length === 0, `no console errors (${settingsOnly.errors.slice(0, 2).join(' · ')})`);
  await settingsOnly.page.close();
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: false, styleGuide: QUEUED });
  const queued = await openWith(page, CAT, true);
  ok(queued.listed && queued.tick === 'true', `#4762 queued: two tables added in Docs and not drawn list Style guides, ticked (${JSON.stringify(queued)})`);
  // Re-review finding 1 a (owner, 2026-12-02): the add means "draw these". Two tables added in Docs that the file
  // already holds, current, are listed, ticked, so a run redraws them with Docs' options as they are now.
  // (mutation: `guidesQueuedOf` skipping drawn tables → `#4762 draw these`)
  const redraw = await openWith(page, drawnAs(CAT.tables.map(() => 'current')), true);
  ok(redraw.listed && redraw.tick === 'true', `#4762 draw these: two tables added in Docs and already drawn, current, list Style guides, ticked (${JSON.stringify(redraw)})`);
  const stale = await openWith(page, drawnAs(CAT.tables.map((_, i) => (i === 5 ? 'changed' : 'current'))), true);
  ok(stale.listed && stale.tick === 'true', `#4762 needs an update: one drawn table stale lists Style guides, ticked, queued or not (${JSON.stringify(stale)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── Q668 A, Q412 A: the retired tables are offered in Clean up ───────────────────────────────────
console.log('\nthe retired tables, in Update file › Clean up (Q668 A, Q412 A)');
{
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 7 tables', summary: '7 tables updated in place',
    retired: [{ id: '12:34', name: 'Style guide — Inverse' }, { id: '12:99', name: 'Style guide — Legacy' }] });
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  // #5198 slice 4 (the q5-cleanup board): each table is its own row in the "Style guides" group, named, with the
  // board's second line. #6140: a run removes the ones nobody changed, so these start unchecked, marked Edited, and Remove
  // takes the ones a person checks.
  await until(page, 'the retired tables listed', () => !!document.querySelector('[data-p3="clean-group-tables"] .p3-upd-qrow'));
  const offer = await page.evaluate(() => ({ group: document.querySelector('[data-p3="clean-group-tables"]') ? 'listed' : null,
    names: [...document.querySelectorAll('[data-p3="clean-group-tables"] .p3-upd-qrow')].map((n) => [n.querySelector('.p3-upd-setname')?.textContent ?? null, n.querySelector('[data-p3="clean-row-why"]')?.textContent ?? null, n.querySelector('[role="checkbox"]')?.getAttribute('aria-checked') ?? null]),
    label: document.querySelector('[data-p3="clean-prune-confirm"]')?.textContent ?? null }));
  let st = await read(page);
  ok(offer.group === 'listed' && JSON.stringify(offer.names) === JSON.stringify([['Style guide — Inverse', 'Edited', 'false'], ['Style guide — Legacy', 'Edited', 'false']]) && sentOf(st, 'style-guide-cleanup').length === 0,
    `Q668 A, Q412 A, #5198 s4: Clean up lists each retired table as its own row, unchecked and marked Edited (#6140), and removes nothing (${JSON.stringify(offer)})`);
  for (const name of ['Style guide — Inverse', 'Style guide — Legacy']) await hooks.click(page.locator(`[data-p3="clean-pick"][aria-label="${name}"]`));
  const label = await page.evaluate(() => document.querySelector('[data-p3="clean-prune-confirm"]')?.textContent ?? null);
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await posted(page, 'style-guide-cleanup', 1);
  st = await read(page);
  ok(offer.label === 'Remove 0 items' && label === 'Remove 2 items' && JSON.stringify(sentOf(st, 'style-guide-cleanup')[0]?.ids) === JSON.stringify(['12:34', '12:99']),
    `Q412 A: "${label}" asks the main thread to remove exactly the tables checked, by id (${JSON.stringify(sentOf(st, 'style-guide-cleanup')[0])})`);
  await post(page, { type: 'style-guide-cleanup-result', ok: true, removed: ['12:34', '12:99'], summary: '2 tables removed: Style guide — Inverse, Style guide — Legacy' });
  await until(page, 'the retired tables gone from Clean up', () => !document.querySelector('[data-p3="clean-group-tables"]'));
  ok(await page.locator('[data-p3="clean-group-tables"]').count() === 0, 'Q412 A: once removed, Clean up no longer offers them');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #4809, #2977: the Usage panels add and the Cover switch ────────────────────────────────────────
// #4809 (owner decisions 2026-12-02, 2026-12-03): Usage panels has no switch. Not added, it offers "Add N panels to file"
// (DRAFT), N the sets the host counts (`addablePanels`); the add saves the whole record with panels added, and once the
// host says so the add is gone. EXPECTED typed here. MUTATIONS: the add saving the record unchanged (`saveWith({ panels:
// true })` dropped, `documentation.ts`) → `#4809 add saves`; the add drawn once added (`add.hidden = added` dropped) →
// `#4809 added hides the add`.
console.log('\nthe Usage panels add and the Cover switch (#4809, #2977)');
{
  const record = { panels: false, cover: true, styleGuide: SAVED };
  const { page, errors } = await openPage(1280, 820, record);
  await hooks.click(page.locator('[data-p3="docs-tab-panels"]'));
  await hooks.need(page, '[data-p3="docs-panels-add"]');
  await post(page, { type: 'file-sets', present: ['badge', 'tag', 'divider'], setUp: true, queued: [], due: {}, addablePanels: 3 });
  await until(page, 'the add counted', () => document.querySelector('[data-p3="docs-panels-add"]')?.textContent === 'Add 3 sheets to file');
  const first = await page.evaluate(() => ({ add: document.querySelector('[data-p3="docs-panels-add"]')?.textContent ?? null, shown: !!document.querySelector('[data-p3="docs-panels-add"]')?.checkVisibility(),
    sw: !!document.querySelector('[data-p3="docs-panels"] [role="switch"]') }));
  ok(first.add === 'Add 3 sheets to file' && first.shown && !first.sw, `#4809 not added: Usage panels offers "Add 3 sheets to file" (DRAFT), and no switch (${JSON.stringify(first)})`);
  await hooks.click(page.locator('[data-p3="docs-panels-add"]'));
  await posted(page, 'doc-settings-save', 1);
  let st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: null, styleGuide: null, usage: { choice: 'all', list: [] } }), `#4809 add saves, #5817: the add saves panels added, and says nothing of the cover or the style guides (${JSON.stringify(lastSave(st))})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: SAVED } });
  await until(page, 'the add gone', () => !document.querySelector('[data-p3="docs-panels-add"]')?.checkVisibility());
  const added = await page.evaluate(() => !!document.querySelector('[data-p3="docs-panels-add"]')?.checkVisibility());
  ok(!added, `#4809 added hides the add: once the file has panels added, there is nothing to add (${added})`);
  await hooks.click(page.locator('[data-p3="docs-tab-cover"]'));
  await hooks.need(page, '[data-p3="docs-cover-switch"]');
  await hooks.click(page.locator('[data-p3="docs-cover-switch"]'));
  await posted(page, 'doc-settings-save', 2);
  st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: false, styleGuide: null }), `#2977, #5817: the cover switch saves the cover off, panels as the file now has them, and says nothing of the style guides (${JSON.stringify(lastSave(st))})`);
  // #5414 (owner decision 2026-12-22): off, or never added, the tab offers the add in the switch's place, as Usage panels
  // does. EXPECTED typed here. MUTATIONS: the add saving nothing → `#5414 panel: the add`; the switch drawn before the add
  // → `#5414 panel: none`; a null answer drawn as off → `#5414 panel: not read yet`.
  const coverTab = () => page.evaluate(() => { const seen = (n) => !!n && n.checkVisibility(); const a = document.querySelector('[data-p3="docs-cover-add"]'); const s = document.querySelector('[data-p3="docs-cover-switch"]'); const o = document.querySelector('[data-p3="docs-cover-off"]');
    return { add: seen(a) ? a.textContent : null, off: !!a?.disabled, sw: seen(s) ? s.getAttribute('aria-checked') : null, line: seen(o) ? o.textContent : null }; });
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: false, styleGuide: SAVED } });
  await until(page, 'the cover add drawn', () => !!document.querySelector('[data-p3="docs-cover-add"]')?.checkVisibility());
  const none = await coverTab();
  ok(canon(none) === canon({ add: 'Add cover to file', off: false, sw: null, line: 'Update file draws no cover, and leaves the file thumbnail alone, until you add one.' }),
    `#5414 panel: none: with no cover added, the tab offers the add and no switch (${JSON.stringify(none)})`);
  await hooks.click(page.locator('[data-p3="docs-cover-add"]'));
  await posted(page, 'doc-settings-save', 3);
  st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: true, styleGuide: null }) && sentOf(st, 'doc-settings-save').at(-1)?.add === 'new',
    `#5414 panel: the add saves the cover added, with the add notice (${JSON.stringify(sentOf(st, 'doc-settings-save').at(-1))})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: SAVED } });
  await until(page, 'the cover switch back', () => !!document.querySelector('[data-p3="docs-cover-switch"]')?.checkVisibility());
  ok(canon(await coverTab()) === canon({ add: null, off: false, sw: 'true', line: null }), `#5414 panel: added, the switch is back, on, and the add is gone (${JSON.stringify(await coverTab())})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: null, styleGuide: SAVED } });
  await until(page, 'the undecided cover drawn', () => document.querySelector('[data-p3="docs-cover-add"]')?.disabled === true);
  ok((await coverTab()).off && (await coverTab()).line === null, `#5414 panel: not read yet: until the file has been read, the add waits (${JSON.stringify(await coverTab())})`);
  // #5415 (owner decision 2026-12-22): Update file lists a Cover row only once a cover is added.
  const openUpdates = async (cover) => {
    const n = sentOf(await read(page), 'file-sets-request').length;
    await hooks.click(page.locator('[data-p3="update-file"]'));
    await posted(page, 'file-sets-request', n + 1);
    await post(page, { type: 'file-sets', present: [], setUp: true, queued: [], due: {}, ...(cover ? { cover } : {}) });
    await until(page, 'the checklist drawn', () => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'));
    return page.evaluate(() => ({ row: document.querySelector('[data-p3="update-row-cover"]')?.querySelector('.p3-upd-setname')?.textContent ?? null, line: document.querySelector('[data-p3="update-cover-line"]')?.textContent ?? null, go: document.querySelector('[data-p3="update-go"]')?.disabled ?? null }));
  };
  const closeUpdates = async () => { await hooks.click(page.locator('[data-p3="update-collapse"]')); await until(page, 'the drawer closed', () => !document.querySelector('[data-p3="update-scrim"]')?.checkVisibility()); };
  ok((await openUpdates(null)).row === null, '#5415 panel: with no cover added, Update file lists no Cover row');
  await closeUpdates();
  const listed = await openUpdates('missing');
  ok(canon(listed) === canon({ row: 'Cover', line: 'Drawn on the Cover page, with the brand’s name and Prism3 version.', go: false }), `#5415 panel: once added and not drawn, the Cover row is listed, in this update (${JSON.stringify(listed)})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/cover-row.png` });
  await closeUpdates();
  await hooks.click(page.locator('[data-p3="docs-tab-specs"]'));
  const specs = await page.evaluate(() => document.querySelector('[data-p3="docs-specs"]')?.textContent ?? null);
  ok(specs === 'SpecsMeasured drawings of a component, beside its usage sheet. Update file draws them for the components you choose, or draw this page’s now.NoneAll componentsChosen componentsDraw specs… Drawing specs'
    // #4365 PR 3: and one sheet for any component, with whether it shows the sections nobody has written (Q4365.4 A). DRAFT.
    + 'Or select any component in Figma, even one Prism3 didn’t make, and draw one sheet with its status, properties and specs.'
    + 'Show sections that need an authorTurned off, the sheet says how many it leaves out. Anything somebody wrote stays.Draw sheet for selection… Drawing the sheet',
    `#2830 Q2830.3 A, #5417: the card reads Specs and offers Draw specs and Draw sheet, its words DRAFT placeholders (Q685 A) (${JSON.stringify(specs)})`);
  // #5415: a held Cover row is sent with the run, so a step that draws a cover leaves it. (mutation: the run started without
  // it → `#5415 panel: held`)
  const nSets = sentOf(await read(page), 'file-sets-request').length;
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', nSets + 1);
  await post(page, { type: 'file-sets', present: [], setUp: true, setupIncomplete: ['_Headings'], queued: [], due: {}, cover: 'missing' });
  await until(page, 'the Cover row drawn', () => !!document.querySelector('[data-p3="update-row-cover"]'));
  await hooks.click(page.locator('[data-key="remove-item=cover"]'));
  await hooks.click(page.locator('[data-key="add-item=setup"]'));
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await posted(page, 'file-setup', 1);
  const heldRun = sentOf(await read(page), 'file-setup')[0];
  ok(canon(heldRun) === canon({ type: 'file-setup', holdCover: true }), `#5415 panel: held: Set up file runs told to leave the cover (${JSON.stringify(heldRun)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #2995 (nit 6): two saves before the host answers the first ───────────────────────────────────
// Each save is built from the page's own unanswered save, not the host's last echo. EXPECTED is typed here: panels added
// and cover off, in the second save and on screen through both answers. MUTATION: `saveWith` built from `lend.read()`
// again (`documentation.ts`) → `#2995: the second save keeps the first change`.
console.log('\ntwo saves before the host answers (#2995)');
{
  const record = { panels: false, cover: true, styleGuide: SAVED };
  const { page, errors } = await openPage(1280, 820, record);
  await hooks.click(page.locator('[data-p3="docs-tab-panels"]'));
  await hooks.need(page, '[data-p3="docs-panels-add"]');
  await hooks.click(page.locator('[data-p3="docs-panels-add"]'));
  await posted(page, 'doc-settings-save', 1);
  await hooks.click(page.locator('[data-p3="docs-tab-cover"]'));
  await hooks.need(page, '[data-p3="docs-cover-switch"]');
  await hooks.click(page.locator('[data-p3="docs-cover-switch"]'));
  await posted(page, 'doc-settings-save', 2);
  const st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: false, styleGuide: null }),
    `#2995: the second save keeps the first change, panels added and cover off (${JSON.stringify(lastSave(st))})`);
  // The first answer lands: the cover switch the designer just turned off stays off.
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: SAVED } });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  // #5414: off, the add stands where the switch was.
  const mid = await page.evaluate(() => (document.querySelector('[data-p3="docs-cover-switch"]') ? 'on' : document.querySelector('[data-p3="docs-cover-add"]')?.checkVisibility() ? 'add' : 'neither'));
  ok(mid === 'add', `#2995: the first save's answer does not turn the cover back on (cover switch ${mid})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: false, styleGuide: SAVED } });
  await hooks.click(page.locator('[data-p3="docs-tab-panels"]'));
  await hooks.need(page, '[data-p3="docs-panels"]');
  const end = await page.evaluate(() => !!document.querySelector('[data-p3="docs-panels-add"]')?.checkVisibility());
  ok(!end, `#2995: once both are answered, panels stay added, with no add drawn (${end})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #5410, #5411, #5416, #5417: None, All components or Chosen components, for specs and usage panels ─────────────────
// The host's answers are planted as `main.ts` posts them (`test-docs-choices.ts` holds what it posts); every record, name and line
// expected is typed here. MUTATIONS: `withPicked` starting a new list on every pick (`output-choice.ts`) → `#5410 pick`; `save`
// leaving `panels` as it was on None (`documentation.ts`) → `#5410 usage none`; Draw specs' list not filtered by the choice
// (`main.ts` `specs.read`) → `#5416 page`; the Specs step not posted `due` (`startStep`) → `#4876 step`; `specsOff` always false →
// `#5411 clean`.
console.log('\nNone, All or Chosen, for specs and usage panels (#5410, #5411, #5416, #5417)');
{
  const record = { panels: true, cover: true, styleGuide: SAVED, specs: { choice: 'chosen', list: ['badge'] } };
  const { page, errors } = await openPage(1280, 820, record);
  const card = () => page.evaluate(() => {
    const at = (r) => document.querySelector(`[data-p3="${r}"]`), shown = (n) => !!n && n.checkVisibility();
    const picks = at('docs-specs-picks') ?? at('docs-panels-picks');
    return { title: document.querySelector('.p3-docs-cardtitle')?.textContent ?? null, choice: [...document.querySelectorAll('.p3-docs-card [role="radiogroup"] [role="radio"]')].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`),
      line: (at('docs-specs-choice-line') ?? at('docs-panels-choice-line'))?.textContent ?? null,
      picks: shown(picks) ? [...picks.children].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`) : null,
      off: at('docs-specs-draw')?.getAttribute('aria-disabled') ?? null, where: shown(at('docs-specs-where')) ? at('docs-specs-where').textContent : null };
  });
  let file = record;
  // The host answers each save with the record it kept, as `main.ts` does, and the card then draws from it.
  const saves = async (n) => { await posted(page, 'doc-settings-save', n); const kept = lastSave(await read(page)); file = { ...file, ...kept }; await post(page, { type: 'doc-settings', settings: file }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); return kept; };
  await hooks.click(page.locator('[data-p3="docs-tab-specs"]'));
  await post(page, { type: 'spec-page', defs: ['badge', 'avatar'], leads: ['badge', 'divider', 'avatar'] });
  await until(page, 'the components to choose drawn', () => document.querySelectorAll('[data-p3="docs-specs-pick"]').length === 3);
  let c = await card();
  ok(c.title === 'Specs' && JSON.stringify(c.choice) === '["None","All components","Chosen components*"]' && JSON.stringify(c.picks) === '["Badge*","Divider","Avatar"]' && c.line === 'Update file draws one for each component you choose here. Others already drawn stay, and are kept up to date.',
    `#5417, #5410 specs: the card reads Specs, with the file's choice and its components (${JSON.stringify(c)})`);
  ok(c.where === 'Draws specs for Badge.' && c.off === null, `#5416 page: Draw specs names only the chosen component of the two on the page (${JSON.stringify(c.where)})`);
  await hooks.click(page.locator('[data-p3="docs-specs-pick"][data-id="divider"]'));
  let s1 = await saves(1);
  ok(canon(s1) === canon({ ...record, cover: null, styleGuide: null, specs: { choice: 'chosen', list: ['badge', 'divider'] } }), `#5410 pick: choosing Divider saves the choice, Badge still chosen, and says nothing of the cover or the style guides (${JSON.stringify(s1)})`);
  await hooks.click(page.locator('[data-p3="docs-specs-choice-all"]'));
  s1 = await saves(2); c = await card();
  ok(canon(s1?.specs) === canon({ choice: 'all', list: ['badge', 'divider'] }) && c.picks === null && c.line === 'Update file draws one for every component in this file, and for each one you build later.' && c.where === 'Draws specs for Badge and Avatar.',
    `#5410 all: All components keeps the chosen list, hides it, and Draw specs takes the page's two (${JSON.stringify({ s: s1?.specs, c })})`);
  await hooks.click(page.locator('[data-p3="docs-specs-choice-none"]'));
  s1 = await saves(3); c = await card();
  ok(canon(s1?.specs) === canon({ choice: 'none', list: ['badge', 'divider'] }) && c.off === 'true' && c.where === 'The components on this page aren’t among the ones you chose above.' && c.line === 'Update file draws none. Any already drawn stay until you remove them in Updates › Clean up.',
    `#5410 none, #5416: with None, Draw specs is off and says why (${JSON.stringify({ s: s1?.specs, c })})`);
  await page.evaluate(() => { const n = document.querySelector('[data-p3="docs-specs-draw"]'); n?.removeAttribute('aria-disabled'); if (n) HTMLElement.prototype.click.call(n); });
  // The arrow keys move the choice, as every choice of one does: from None, left wraps to Chosen.
  await page.locator('[data-p3="docs-specs-choice-none"]').focus();
  await page.keyboard.press('ArrowLeft');
  s1 = await saves(4); c = await card();
  ok(canon(s1?.specs) === canon({ choice: 'chosen', list: ['badge', 'divider'] }) && JSON.stringify(c.picks) === '["Badge*","Divider*","Avatar"]', `#5410 back: Chosen again, by the keyboard, finds both (${JSON.stringify(s1?.specs)})`);
  ok(sentOf(await read(page), 'draw-specs').length === 0, '#5416: Draw specs posts nothing while the file keeps none, even from a control left available');
  await hooks.click(page.locator('[data-p3="docs-tab-panels"]'));
  await hooks.need(page, '[data-p3="docs-panels-choice"]');
  c = await card();
  ok(JSON.stringify(c.choice) === '["None","All components*","Chosen components"]' && c.picks === null, `#5410 usage: a file with panels added, from before the choice, reads as All components (${JSON.stringify(c.choice)})`);
  await hooks.click(page.locator('[data-p3="docs-panels-choice-none"]'));
  s1 = await saves(5);
  ok(s1?.panels === false && canon(s1?.usage) === canon({ choice: 'none', list: [] }) && !('specs' in s1), `#5410 usage none: None takes usage panels off, and says nothing of the specs, so a panel out of date can't undo them (${JSON.stringify(s1)})`);
  await hooks.click(page.locator('[data-p3="docs-panels-choice-chosen"]'));
  await hooks.click(page.locator('[data-p3="docs-panels-pick"][data-id="avatar"]'));
  s1 = await saves(7);
  ok(s1?.panels === true && canon(s1?.usage) === canon({ choice: 'chosen', list: ['avatar'] }), `#5410 usage chosen: Avatar alone (${JSON.stringify(s1?.usage)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
// Update file: the Specs row and its step, then Clean up with specs on None.
{
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: false, styleGuide: null, specs: { choice: 'chosen', list: ['badge', 'divider'] } });
  const file = { type: 'file-sets', present: ['badge', 'divider'], setUp: true, queued: [], due: {}, addablePanels: 2 };
  await post(page, { type: 'spec-page', defs: [], leads: ['badge', 'divider', 'avatar'] });
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, { ...file, specs: ['badge', 'divider'], docBlockLacks: ['tag', 'list-item'] });
  await until(page, 'the Specs row drawn', () => !!document.querySelector('[data-p3="update-row-specs"]'));
  const row = await page.evaluate(() => ({ text: document.querySelector('[data-p3="update-row-specs"] .p3-upd-setname')?.textContent ?? null, count: document.querySelector('[data-p3="update-specs-count"]')?.textContent ?? null, also: document.querySelector('[data-p3="update-specs-also"]')?.textContent ?? null }));
  ok(row.text === 'Specs' && row.count === '2 components' && row.also === 'Also adds: Tag, List Item, Focus ring, Icon.', `#4876 row: the Queue lists Specs, two components, and the sets built with them (${JSON.stringify(row)})`);
  await hooks.click(page.locator('[data-key="remove-item=specs"]'));
  await until(page, 'the Specs row held', () => !!document.querySelector('[data-p3="update-left-row"][data-id="specs"]'));
  ok(await page.locator('[data-p3="update-row-specs"]').count() === 0, '#4876 row: it can be left out of this update');
  await hooks.click(page.locator('[data-key="add-item=specs"]'));
  await until(page, 'the Specs row back', () => !!document.querySelector('[data-p3="update-row-specs"]'));
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await posted(page, 'draw-specs', 1);
  let st = await read(page);
  ok(canon(sentOf(st, 'draw-specs')) === canon([{ type: 'draw-specs', due: true }]) && !sentOf(st, 'build-components').length && !sentOf(st, 'apply-theme').length, `#4876 step: the run posts the Specs step alone (${JSON.stringify(st.sent.map((m) => m.type))})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ drew 2 specs sheets', summary: 'Drew 2 of 2.', lines: ['Drew 2 of 2.'] });
  await until(page, 'the run ended', () => document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-busy') !== 'true');
  // Specs on None: Clean up counts the drawn ones once, lists each, and removes what is checked, holding the rest.
  await post(page, { type: 'doc-settings', settings: { panels: false, cover: false, styleGuide: null, usage: { choice: 'none', list: [] }, specs: { choice: 'none', list: ['badge', 'divider'] } } });
  const n = sentOf(await read(page), 'file-sets-request').length;
  await until(page, 'Updates closed or open', () => !!document.querySelector('[data-p3="update-file"]'));
  if (await page.locator('[data-p3="update-tab-clean"]').count() === 0) await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await posted(page, 'panels-clean', 1);
  await post(page, { type: 'panels-clean-result', ok: true, applied: false, drawn: 0, removable: 0, removed: 0, kept: 0, sets: [] });
  await post(page, { type: 'panels-clean-result', of: 'specs', ok: true, applied: false, drawn: 3, removable: 2, removed: 0, kept: 0, sets: [{ set: '7:1', name: 'Badge', n: 1 }, { set: '7:2', name: 'Divider', n: 1 }] });
  await until(page, 'the specs listed in Clean up', () => document.querySelectorAll('[data-p3="clean-row-specs"]').length === 2);
  st = await read(page);
  ok(sentOf(st, 'panels-clean').filter((m) => m.of === 'specs').length === 1 && sentOf(st, 'panels-clean').every((m) => m.confirm !== true), `#5411 clean: opening Clean up asks for the specs' count once, and removes nothing (${JSON.stringify(sentOf(st, 'panels-clean'))}; ${n} reads)`);
  const list = await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-p3="clean-row-specs"]')].map((r) => [r.querySelector('.p3-upd-setname')?.textContent, r.querySelector('[data-p3="clean-row-line"]')?.textContent, r.querySelector('[data-p3="clean-row-word"]')?.textContent]), note: document.querySelector('[data-p3="clean-specs-keep"]')?.textContent ?? null }));
  ok(canon(list) === canon({ rows: [['Badge', 'Specs sheet · set to None in Docs', 'Set to None'], ['Divider', 'Specs sheet · set to None in Docs', 'Set to None']], note: 'Sheets edited by hand stay. Choosing components in Docs draws the rest back.' }), `#5411 clean: each unedited spec is a row, and the edited one is said to stay (${JSON.stringify(list)})`);
  await hooks.click(page.locator('[data-p3="clean-row-specs"] [data-p3="clean-pick"]').nth(1));
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await until(page, 'the removal posted', () => window.__sent.some((m) => m.type === 'panels-clean' && m.confirm === true));
  st = await read(page);
  ok(canon(sentOf(st, 'panels-clean').filter((m) => m.confirm === true)) === canon([{ type: 'panels-clean', confirm: true, hold: ['7:2'], of: 'specs' }]), `#5411 clean: Remove takes Badge's spec and holds Divider's (${JSON.stringify(sentOf(st, 'panels-clean').filter((m) => m.confirm === true))})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #5410, #5411, #5413: None, All tables, Chosen tables ─────────────────────────────────────────
// A file an older version set up: Primary and Text drawn, no choice in its record. The stand-in host keeps the record it
// is sent and answers the catalog with the drawn tables and, on None, the ones nobody changed (Text; Primary was edited).
// EXPECTED is typed here. MUTATIONS, each failing by name: the choice's press saving nothing → `#5410 panel: All`;
// `cleanItemsOf` dropping `offTables` → `#5411 panel: Clean up`; the tree left under All → `#5410 panel: All`;
// `keepGuides` not called at a run's end → `#5413 panel: older file`.
console.log('\nthe file\'s choice: None, All tables, Chosen tables (#5410, #5411, #5413)');
{
  const HOLDS = drawnAs([undefined, 'current', undefined, 'current']);
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: { ...SAVED, added: [] } });
  await page.evaluate(([cat, free]) => {
    window.__cat = cat;
    let none = false;
    window.addEventListener('message', (e) => {
      const m = e.data && e.data.pluginMessage;
      const say = (x) => window.postMessage({ pluginMessage: x }, '*');
      if (m && m.type === 'doc-settings-save') { none = window.__file.styleGuide?.choice === 'none'; say({ type: 'doc-settings', settings: window.__file }); }
      if (m && m.type === 'style-guide-catalog-request') say({ type: 'style-guide-catalog', catalog: none ? { ...window.__cat, removable: free } : window.__cat });
      if (m && m.type === 'style-guide-cleanup') { window.__cat = { ...window.__cat, tables: window.__cat.tables.map((t, i) => { if (i !== 3) return t; const { drawn, ...rest } = t; return rest; }) }; free.length = 0; say({ type: 'style-guide-cleanup-result', ok: true, removed: m.ids, summary: '1 table removed' }); }
    });
  }, [HOLDS, [{ id: '9:3', name: 'Style guide — Text' }]]);
  await post(page, { type: 'style-guide-catalog', catalog: HOLDS });
  await treeDrawn(page);
  const choice = () => page.evaluate(() => ({ on: document.querySelector('[data-p3="sg-choice"] [aria-checked="true"]')?.textContent ?? null, line: document.querySelector('[data-p3="sg-choice-line"]')?.textContent ?? null,
    tree: !!document.querySelector('[data-p3="sg-tree"]'), add: document.querySelector('[data-p3="sg-add"]')?.textContent ?? null }));
  const pressed = async (id) => { const n = sentOf(await read(page), 'doc-settings-save').length; await hooks.click(page.locator('[data-p3="sg-choice"] [role="radio"]').nth(['none', 'all', 'chosen'].indexOf(id))); await posted(page, 'doc-settings-save', n + 1);
    await until(page, `${id} shown`, (i) => document.querySelectorAll('[data-p3="sg-choice"] [role="radio"]')[i]?.getAttribute('aria-checked') === 'true', ['none', 'all', 'chosen'].indexOf(id)); };
  const kept = async () => { const g = await fileGuides(page); return { choice: g?.choice, list: g?.list, added: g?.added }; };
  const LIST = [ALL_KEYS[1], ALL_KEYS[3]];
  const old = await choice();
  ok(old.on === 'Chosen tables' && old.tree && old.line === 'Update file keeps the tables you add here. One deleted by hand is drawn again.' && sentOf(await read(page), 'doc-settings-save').length === 0,
    `#5410 panel: a file an older version set up reads as Chosen, and opening it saves nothing (${JSON.stringify(old)})`);
  await pressed('all');
  const all = await choice();
  ok(canon(await kept()) === canon({ choice: 'all', list: LIST, added: [] }) && !all.tree && all.add === 'Add 7 tables to file' && sentOf(await read(page), 'doc-settings-save').at(-1)?.add === 'new',
    `#5410 panel: All keeps every table, hides the tree, remembers the chosen list and shows the add notice (${JSON.stringify({ all, kept: await kept() })})`);
  // The five tables the file lacks are listed in the Queue, with nothing added by hand.
  const openUpdates = async () => {
    const n = sentOf(await read(page), 'file-sets-request').length;
    await hooks.click(page.locator('[data-p3="update-file"]'));
    await posted(page, 'file-sets-request', n + 1);
    await post(page, { type: 'file-sets', present: [], setUp: true });
    await until(page, 'the checklist drawn', () => !!document.querySelector('[data-p3="update-row-theme"], [data-p3="update-left-row"][data-id="theme"]'));
  };
  const closeUpdates = async () => { await hooks.click(page.locator('[data-p3="update-collapse"]')); await until(page, 'the drawer closed', () => !document.querySelector('[data-p3="update-scrim"]')?.checkVisibility()); };
  await openUpdates();
  await until(page, 'the Style guides row', () => !!document.querySelector('[data-p3="update-row-guides"]'));
  const row = () => page.evaluate(() => document.querySelector('[data-p3="update-row-guides"] [data-p3="update-guides-count"]')?.textContent ?? null);
  ok(await row() === '5 tables', `#5410 panel: under All, Update file lists the five tables the file lacks (${await row()})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/all.png` });
  await closeUpdates();
  await pressed('none');
  ok(canon(await kept()) === canon({ choice: 'none', list: LIST, added: [] }) && (await choice()).line === 'Update file draws no tables. Any already drawn stay until you remove them in Updates › Clean up.',
    `#5410 panel: None keeps the chosen list for later (${JSON.stringify({ kept: await kept(), now: await choice() })})`);
  await openUpdates();
  await until(page, 'no Style guides row', () => !document.querySelector('[data-p3="update-row-guides"]'));
  ok(await row() === null, '#5410 panel: under None, Update file lists no style guides');
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await until(page, 'the tables listed', () => !!document.querySelector('[data-p3="clean-row-tables"]'));
  const offer = await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-p3="clean-row-tables"]')].map((n) => ['.p3-upd-setname', '[data-p3="clean-row-line"]', '[data-p3="clean-row-word"]'].map((q) => n.querySelector(q)?.textContent ?? null)),
    keep: document.querySelector('[data-p3="clean-tables-keep"]')?.textContent ?? null, go: document.querySelector('[data-p3="clean-prune-confirm"]')?.textContent ?? null }));
  ok(canon(offer) === canon({ rows: [['Style guide — Text', 'Style guide · set to None in Docs', 'Set to None']], keep: 'Style guides edited by hand stay, and aren’t listed here.', go: 'Remove 1 item' }),
    `#5411 panel: Clean up offers the table nobody changed, and says the others stay (${JSON.stringify(offer)})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/none.png` });
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await posted(page, 'style-guide-cleanup', 1);
  await until(page, 'the row gone', () => !document.querySelector('[data-p3="clean-row-tables"]'));
  ok(canon(sentOf(await read(page), 'style-guide-cleanup').map((m) => m.ids)) === canon([['9:3']]), '#5411 panel: Remove asks for that table alone, and its row goes');
  // Back to Chosen: the list is as it was, so Text, just removed, is drawn again, and Primary was never touched.
  await hooks.click(page.locator('[data-p3="update-tab-queue"]'));
  await closeUpdates();
  await pressed('chosen');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/chosen.png` });
  await openUpdates();
  await until(page, 'the Style guides row back', () => !!document.querySelector('[data-p3="update-row-guides"]'));
  ok(canon(await kept()) === canon({ choice: 'chosen', list: LIST, added: [] }) && await row() === '1 table' && (await choice()).tree,
    `#5413 panel: back on Chosen, the table that is gone is listed to be drawn again (${await row()}, ${JSON.stringify(await kept())})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #5948: this panel opened knowing Primary chosen; another panel has added Text since. The add says what this one knew, the
  // answer brings Text, and Text is ticked here, so the next add keeps it. The answer is typed, as `saveDocSettings` lays it.
  // (mutations: `guidesOver` not sent → `#5948 panel: an add`; the news not ticked → `#5948 panel: the next add`)
  const KNEW = { ...SAVED, tables: [ALL_KEYS[1]], choice: 'chosen', list: [ALL_KEYS[1]], added: [] };
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: KNEW });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  const add = async (n) => { await hooks.click(page.locator('[data-p3="sg-add"]')); await posted(page, 'doc-settings-save', n); return lastSave(await read(page)); };
  const first = await add(1);
  ok(canon(first?.guidesOver) === canon({ added: [], list: [ALL_KEYS[1]] }) && canon(first?.styleGuide) === canon({ choice: 'chosen', added: [ALL_KEYS[1]], list: [ALL_KEYS[1]] }),
    `#5948 panel: an add sends its tables, and the queue and list this panel knew (${JSON.stringify(first)})`);
  const both = [ALL_KEYS[3], ALL_KEYS[1]];
  const answer = { ...KNEW, tables: both, added: both, list: both };
  await page.evaluate((g) => { window.__file = { ...window.__file, styleGuide: g }; }, answer);
  await post(page, { type: 'doc-settings', settings: await page.evaluate(() => window.__file) });
  await until(page, 'both tables counted', () => (document.querySelector('[data-p3="sg-add"]')?.textContent ?? '').startsWith('Add 2 tables'));
  const second = await add(2);
  ok(canon(second?.styleGuide?.added?.slice().sort()) === canon(both.slice().sort()) && canon(second?.styleGuide?.list?.slice().sort()) === canon(both.slice().sort()) && sentOf(await read(page), 'doc-settings-save').length === 2,
    `#5948 panel: the next add keeps the table another panel added, and hearing of it saves nothing (${JSON.stringify(second?.styleGuide)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #5413: the older file's record gets its choice as its next Style guides step ends, so a table deleted later is missed.
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: { ...SAVED, added: [] } });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  await runGuides(page, drawnAs([undefined, 'changed', undefined, 'current']));
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 1 table', summary: '1 table updated in place' });
  await posted(page, 'doc-settings-save', 1);
  const g = lastSave(await read(page))?.styleGuide;
  ok(canon(lastSave(await read(page))?.guidesDrawn) === canon([ALL_KEYS[1]]), `#5817 panel: a run's save names the table it drew, so the file takes only that off its queue (${JSON.stringify(lastSave(await read(page))?.guidesDrawn)})`);
  ok(g?.choice === 'chosen' && canon(g.list) === canon([ALL_KEYS[1], ALL_KEYS[3]]) && canon(g.tables) === canon(SAVED.tables) && canon(g.opt) === canon(SAVED.opt),
    `#5413 panel: older file: its next run records the two tables it holds, its settings untouched (${JSON.stringify({ choice: g?.choice, list: g?.list })})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── 380 (Q2909.21 A) ─────────────────────────────────────────────────────────────────────────────
console.log('\nat 380 (Q2909.21 A)');
{
  const { page, errors } = await openPage(380, 620);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  const narrow = await page.evaluate(() => {
    const shown = (s) => { const n = document.querySelector(s); return !!n && n.getClientRects().length > 0; };
    return { tabs: shown('[data-p3="docs-tabs"]'), select: shown('[data-p3="docs-select"]') };
  });
  ok(!narrow.tabs && narrow.select, `Q2909.21 A: at 380 Documentation's tabs are a select (${JSON.stringify(narrow)})`);
  await hooks.selectOption(page.locator('[data-p3="docs-select"]'), 'cover');
  await hooks.need(page, '[data-p3="docs-cover"]');
  ok(await page.locator('[data-p3="docs-cover"]').count() === 1, 'Q2909.21 A: choosing Cover in the select shows the Cover tab');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #6330: at 380 the add bar never covers the control that has focus ─────────────────────────────────────────────
//
// The bar is pinned over the choices in one column, and Tab left a control wholly under it. EXPECTED: no overlap at all,
// both ways through the page. ACTUAL: the boxes of the focused control and of the bar, after real Tab presses. A premise
// arm holds that the bar does lie over the page, so a bar that stopped being pinned can't pass this by being elsewhere.
// MUTATION: the `scroll-padding-bottom` rule removed (`chrome.css`) → `#6330 at 380 × 700 …` and `… 380 × 520 …`.
console.log('\nthe add bar and focus (#6330)');
for (const height of [700, 520]) {
  const { page } = await openPage(380, height);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await treeDrawn(page);
  const pinned = await page.evaluate(() => {
    const bar = document.querySelector('[data-p3="sg-add"]').closest('.p3-sg-actbar').getBoundingClientRect();
    return bar.bottom <= innerHeight && document.querySelector('[data-p3="style-guides"]').getBoundingClientRect().bottom > innerHeight;
  });
  const covered = [];
  let read = 0;
  for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 40; i++) {
    await page.keyboard.press(key);
    const r = await page.evaluate(() => {
      const e = document.activeElement, bar = document.querySelector('[data-p3="sg-add"]')?.closest('.p3-sg-actbar');
      if (!e?.closest('[data-p3="style-guides"]') || !bar || bar.contains(e)) return null;
      const a = bar.getBoundingClientRect(), b = e.getBoundingClientRect();
      const over = Math.min(a.right, b.right) > Math.max(a.left, b.left) ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : 0;
      return { hook: e.getAttribute('data-p3'), over: Math.round(over) };
    });
    if (r) { read++; if (r.over > 0) covered.push(`${key} ${r.hook} by ${r.over}px`); }
  }
  ok(pinned && read >= 20 && covered.length === 0, `#6330 at 380 × ${height}: Tab, both ways, leaves no control under the add bar (${read} read, bar over the page: ${pinned}; covered: ${covered.join(', ') || 'none'})`);
  await page.close();
}

await browser.close();
server.close();
hooks.report(ok);
console.log(`\n${failed === 0 ? '✅' : '❌'} ${executed - failed} of ${executed} Documentation › Style guides assertions pass`);
if (failed) { console.error(`\n${failed} failing:`); for (const f of failures) console.error(`  · ${f}`); }
process.exit(failed === 0 ? 0 : 1);
