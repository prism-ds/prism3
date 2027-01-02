/**
 * Plugin panel — DOCS, one page with a row for each output (#4882, Q-DX1 A; #2909), through the BUILT `dist/ui.html`.
 *
 *   npm run -w @prism3/plugin build && npm run -w @prism3/plugin test:verdict
 *
 * Run by `test:verdict` after `test-build-verdict.mjs`, with that suite's harness: the panel loaded top-level, the main
 * thread's replies injected with `window.postMessage`, and every message the panel posts caught on the same window. So
 * the page is driven through `write-adapter.ts`'s real validation and the host session's real reducer, and what is
 * asserted is the rendered DOM and the wire. No Figma and no main thread: `test-docs-choices.ts` drives that side.
 *
 * ONE ARM PER DECISION, each named by it:
 *   · Q-DX1 A: four rows, each its name, its state and its choice; no tabs; and the state in every form it takes.
 *   · one list: Chosen's list and its search, the same for sheets and for components, by the keyboard too.
 *   · P8, SG4: a file not set up, and one whose variables could not be read.
 *   · H4–H9: the options, behind Options, each saved alone, and the drawn sheets asked for again.
 *   · Q2909.23 A: a saved record is restored on open; Update file draws what the file keeps, by literal.
 *   · #5410, #5411, #5413, #5416: None, All and Chosen for each output, from an older file too.
 *   · #5414: the cover's add and its switch. #2995: two saves before the host answers both stick.
 *   · Q-DX2 A: the button at the foot, and #6330: a focused control is never under it.
 *   · #4365: Draw specs for the selected component, in the strip at the top: its state and result, and that it and Update file hold each other.
 *   · 380 and forced colors.
 * RETIRED with the tabs (#4882): the tree, its kinds, Collection and Mode (P2 to P5, #4480), the "Add ... to file" buttons
 * (#4762's add, #4809's) and the narrow select (Q2909.21 A).
 *
 * MUTATIONS, each failing by name: a row's lines not painted from the state → `Q-DX1 A: each row says`; `bySheet` left out →
 * `sheets, not tables`; an option saved without asking for the drawn sheets → `an option asks for`; the search left out of
 * `paint` → `one list: the search`; the state asked for only once → `asked again`; a busy answer clearing the rows → `a held file`.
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
    { key: 'color|C:core|pds3/core/palette', title: 'Core — base', kind: 'color', page: 'Primitive tokens', group: 'palettes', rows: 2 },
    { key: 'color|C:core|pds3/core/palette/primary', title: 'Primary', kind: 'color', page: 'Primitive tokens', group: 'palettes', rows: 2 },
    { key: 'dimension|C:core|pds3/core/dimension', title: 'Dimension', kind: 'dimension', page: 'Primitive tokens', group: 'dimensions', rows: 2 },
    { key: 'color|C:color|pds3/color/text', title: 'Text', kind: 'color', page: 'Semantic tokens', group: 'semantic-colors', rows: 2 },
    { key: 'color|C:color|pds3/color/interactive', title: 'Interactive', kind: 'color', page: 'Semantic tokens', group: 'interactive-colors', rows: 1 },
    { key: 'fontSize|C:core|pds3/core/font/size', title: 'Font size', kind: 'font', page: 'Primitive tokens', group: 'primitive-fonts', rows: 1 },
    { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', group: 'semantic-fonts', rows: 1 },
  ],
  notes: ['Not drawn until a later phase: 1 font style, 1 border width variable'],
};
const ALL_KEYS = CAT.tables.map((t) => t.key);


/** One tone and its words, for each line of a row. */
const N = { choice: 'none', drawn: [], toDraw: [], stale: [] };

// ── reading the page ───────────────────────────────────────────────────────────────────────
const read = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s), seen = (n) => !!n && n.checkVisibility(), text = (s) => (seen(q(s)) ? q(s).textContent : null);
  // By role, where the role is built from the row's: the guard reads only roles spelled whole.
  const at = (r) => [...document.querySelectorAll('.p3-docs *')].find((n) => n.dataset.p3 === r) ?? null, words = (r) => (seen(at(r)) ? at(r).textContent : null);
  const radios = (r) => [...(at(r)?.querySelectorAll('[role="radio"]') ?? [])].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`);
  const list = (s) => { const n = q(s); return n ? { value: n.value, options: [...n.options].map((o) => o.textContent) } : null; };
  const on = (s) => (q(s) ? q(s).getAttribute('aria-checked') === 'true' : null);
  return {
    heading: text('[data-p3="docs-heading"]'), tabs: document.querySelectorAll('[data-p3="documentation"] [role="tab"]').length,
    setup: text('[data-p3="docs-setup"]'), error: text('[data-p3="docs-error"]'),
    rows: Object.fromEntries([...document.querySelectorAll('[data-p3="documentation"] > section')].map((c) => {
      const id = c.dataset.p3.replace('docs-', '');
      const picks = at(`docs-${id}-picks`);
      return [id, { name: document.getElementById(c.getAttribute('aria-labelledby') ?? '')?.textContent ?? c.querySelector('h2')?.textContent,
        state: [...c.querySelectorAll('.p3-docs-line')].map((l) => `${l.dataset.tone}: ${l.textContent}`), choice: radios(`docs-${id}-choice`), line: words(`docs-${id}-choice-line`), picked: words(`docs-${id}-picked`),
        picks: seen(picks) ? [...picks.children].filter(seen).map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}`) : null }];
    })),
    groupsShown: ['all', 'color', 'dimension', 'font', 'text'].filter((g) => at(`sg-group-${g}`)),
    rem: on('[data-p3="sg-opt-rem"]'), options: [...document.querySelectorAll('[data-p3="sg-options"] .p3-sg-lever-name')].map((n) => n.textContent),
    switchRoles: [...document.querySelectorAll('[data-p3="sg-opt-rem"], [data-p3="sg-opt-aliases"]')].map((n) => n.getAttribute('role')),
    valueFormat: list('[data-p3="sg-opt-value-format"]'), colorSample: list('[data-p3="sg-opt-color-sample"]'), fontSample: list('[data-p3="sg-opt-font-sample"]'),
    layout: q('[data-p3="frame"]')?.dataset.layout ?? null, sent: window.__sent,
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
      if (m && /^(style-guide|docs-state|file-setup|doc-settings-save|file-sets|apply-theme|build-components|draw-specs|draw-sheet|sheet-watch|panels-clean|update-check|update-sets|update-run|add-queue|select-layers)/.test(m.type)) window.__sent.push(m);
      if (!m || m.type !== 'doc-settings-save') return;
      const { guidesDrawn, guidesOver, ...sent } = m.settings, was = window.__file, own = was.styleGuide, sg = sent.styleGuide;
      const styleGuide = guidesDrawn ? { ...sg, ...own, added: ((own ?? sg).added ?? []).filter((k) => !guidesDrawn.includes(k)) } : sg ? { ...own, ...sg, ...(own?.opt && sg.opt ? { opt: { ...own.opt, ...sg.opt } } : {}) } : own;
      window.__file = { ...was, ...sent, cover: sent.cover ?? was.cover, styleGuide };
    });
  }, record);
  await post(page, { type: 'doc-settings', settings: record });
  await hooks.click(page.locator('[data-p3="rail-documentation"]'));
  await hooks.need(page, '[data-p3="documentation"]');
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
/** The page has the file's tables: the style guides' choice can be made. */
const ready = (page) => until(page, "the style guides' choice drawn", () => document.querySelector('[data-p3="docs-guides-choice-all"]')?.disabled === false);
/** The panel's own two frames, for a repaint to land. */
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
/** Answer the last ask for the file's Docs state. */
const answer = async (page, state, more = {}) => { const st = await read(page); await post(page, { type: 'docs-state', seq: sentOf(st, 'docs-state-request').at(-1)?.seq ?? 0, state, ...more }); await settle(page); };
/** The stand-in host answers each save with the file as it then holds it. */
const answering = (page) => page.evaluate(() => window.addEventListener('message', (e) => {
  const m = e.data && e.data.pluginMessage;
  if (m && m.type === 'doc-settings-save') window.postMessage({ pluginMessage: { type: 'doc-settings', settings: window.__file } }, '*');
}));
const press = (page, hook) => hooks.click(page.locator(`[data-p3="${hook}"]`));
/** H4–H9's defaults, as the page saves them: typed here. */
const DEFAULT_OPT = { aliases: true, rem: false, valueFormat: 'hex', colorSample: 'auto', fontSample: 'auto' };

// ── Q-DX1 A: the page, and what each row says ─────────────────────────────────────────────────────
console.log('\none page, a row for each output (#4882, Q-DX1 A)');
{
  const { page, errors } = await openPage(1280, 900, { panels: false, cover: null, styleGuide: null, specs: { choice: 'none', list: [] } });
  await posted(page, 'style-guide-catalog-request', 1);
  await posted(page, 'docs-state-request', 1);
  let st = await read(page);
  ok(st.heading === 'Docs' && st.layout === 'page' && st.tabs === 0 && canon(Object.keys(st.rows)) === canon(['guides', 'usage', 'specs', 'cover', 'manifest']) && canon(Object.values(st.rows).slice(0, 4).map((r) => r.name)) === canon(['Style guides', 'Usage', 'Specs', 'Cover']),
    `Q-DX1 A: one page, full width, with no tabs: Style guides, Usage, Specs and Cover (${JSON.stringify({ tabs: st.tabs, rows: Object.values(st.rows).map((r) => r.name) })})`);
  ok(sentOf(st, 'style-guide-catalog-request').length === 1 && sentOf(st, 'docs-state-request').length === 1, 'opening asks once for the tables and once for the state');
  ok(st.rows.usage.state[0] === 'none: Reading this file…', `before the first answer, a row says it is reading (${JSON.stringify(st.rows.usage.state)})`);
  await answer(page, null, { busy: true });
  st = await read(page);
  ok(['guides', 'usage', 'specs', 'cover'].every((k) => canon(st.rows[k].state) === canon(['none: Reading this file…'])), `a held file, with no answer yet: every row goes on reading, and none says it couldn't be read (${JSON.stringify(st.rows.usage.state)})`);
  await post(page, { type: 'style-guide-catalog', catalog: { ...CAT, setUp: false } });
  await until(page, 'the not-set-up warning drawn', () => !!document.querySelector('[data-p3="docs-setup"]')?.checkVisibility());
  st = await read(page);
  ok(st.setup === 'This file isn’t set up yet. The first Update file sets it up.' && await page.locator('[data-p3="docs-setup"] button').count() === 0, `P8 (#2909): not set up: the page says the first Update file sets it up, with no button (${JSON.stringify(st.setup)})`);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await until(page, 'the set-up file: no warning', () => !document.querySelector('[data-p3="docs-setup"]')?.checkVisibility());
  await answer(page, { guides: N, usage: N, specs: N, cover: N });
  st = await read(page);
  ok(['guides', 'usage', 'cover'].every((k) => canon(st.rows[k].state) === canon(['none: Not drawn'])) && canon(st.rows.specs.state) === canon(['none: No sheets yet.']) && canon(st.rows.guides.choice) === canon(['None*', 'All', 'Chosen']) && canon(st.rows.specs.choice) === canon(['None, and drawn sheets stay*', 'All, and Prism3 ones added later', 'Only some']) && canon(st.rows.usage.choice) === canon(['None*', 'All', 'Chosen']),
    `Q-DX1 A: a new file: every row says Not drawn, on None (${JSON.stringify(st.rows)})`);
  // A later read that fails keeps what the rows said, and says why under it.
  await answer(page, null, { error: 'Prism3 could not read the file' });
  st = await read(page);
  ok(canon(st.rows.usage.state) === canon(['none: Not drawn', 'bad: Prism3 could not read the file']), `a later read that fails is said under the state it keeps (${JSON.stringify(st.rows.usage.state)})`);
  // Every form of the state line. Four tables on two sheets are two sheets.
  await answer(page, {
    guides: { choice: 'all', drawn: [ALL_KEYS[0], ALL_KEYS[2], ALL_KEYS[3], ALL_KEYS[4]], toDraw: [ALL_KEYS[5]], stale: [{ id: ALL_KEYS[1], why: ['values'] }] },
    usage: { choice: 'all', drawn: ['badge', 'tag'], toDraw: ['divider'], stale: [{ id: 'avatar', why: ['words'] }], unknown: ['link'], off: ['icon'] },
    specs: { choice: 'none', drawn: ['badge'], toDraw: [], stale: [] },
    cover: { choice: 'all', drawn: [], toDraw: [], stale: [{ id: 'cover', why: ['version', 'nonsense'] }] },
  });
  st = await read(page);
  ok(canon(st.rows.guides.state) === canon(['due: 1 sheet out of date: token values changed', 'due: 1 sheet to draw', 'ok: 3 sheets up to date']), `Q-DX1 A: sheets, not tables: Palettes' two tables are one sheet, out of date (${JSON.stringify(st.rows.guides.state)})`);
  ok(canon(st.rows.usage.state) === canon(['due: 1 component out of date: their text changed', 'due: 1 component to draw', 'ok: 2 components up to date', 'none: 1 component not checked yet. Check them in Updates.', 'none: 1 component left as it is: updates are off'])
    && canon(st.rows.specs.state) === canon(['none: 1 sheet drawn', 'none: None keeps what is drawn until you remove it in Updates › Clean up.']) && canon(st.rows.cover.state) === canon(['due: Out of date: it shows an earlier Prism3 version']),
    `Q-DX1 A: each row says what is due and why, then what stands (${JSON.stringify([st.rows.usage.state, st.rows.specs.state, st.rows.cover.state])})`);
  // A run holds the file: the host reads nothing, and the last answer stays.
  await answer(page, null, { busy: true });
  ok((await read(page)).rows.usage.state.length === 5, 'a held file: while a run writes, the rows keep the last answer');
  await answer(page, { guides: N, usage: { ...N, choice: 'all', toDraw: ['tag'], failed: [{ id: 'tag', reason: '"Notes" is in the way' }] }, specs: N, cover: N });
  ok(canon((await read(page)).rows.usage.state) === canon(['bad: Couldn’t draw 1 component: "Notes" is in the way.Try again']), `Q-DX1 A: a failed draw is said once, with its reason (${JSON.stringify((await read(page)).rows.usage.state)})`);
  // The state is asked for again when the file's settings change, and not once Docs has closed.
  const n = sentOf(await read(page), 'docs-state-request').length;
  await answer(page, null, { error: 'A newer release of Prism3 wrote this file.' });
  ok(sentOf(await read(page), 'doc-settings-save').length === 0 && n >= 1, 'opening and reading the file saves nothing');
  // The marks are for the eye; the words carry the tone.
  ok(await page.evaluate(() => [...document.querySelectorAll('.p3-docs-line svg')].every((s) => s.getAttribute('aria-hidden') === 'true')), 'a line\'s mark is hidden from a screen reader');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── PR 9: people's own work on a row, and the way to each drawing ────────────────────────────────────
// The host's answers are typed here; `test-docs-choices.ts` and `test-component-sheet.ts` hold what it sends. MUTATIONS: the ask without
// `edits` → `PR 9: asked`; the first answer dropping the edits held → `PR 9: a recount`; `layersGone` not read → `PR 9: deleted`; the
// buttons not held → `PR 9: held`; focus left on the button that goes → `PR 9: deleted`.
console.log("\npeople's own work, and Show on canvas (#4882, PR 9)");
for (const width of [1280, 380]) {
  const { page, errors } = await openPage(width, 900, { panels: true, cover: true, styleGuide: { choice: 'all', list: [], added: [] }, usage: { choice: 'all', list: [] }, specs: { choice: 'chosen', list: ['badge'] } });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await posted(page, 'docs-state-request', 1);
  const edits = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-p3="documentation"] > section')].map((c) => {
    const id = c.dataset.p3.replace('docs-', ''), ul = [...c.querySelectorAll('ul')].find((n) => n.dataset.p3 === `docs-${id}-edits`);
    return [id, ul?.checkVisibility() ? [...ul.children].map((n) => n.textContent) : []];
  })));
  const all = (more) => ({ choice: 'all', drawn: ['a', 'b', 'c'], toDraw: [], stale: [], ...more }), first = { guides: all({ drawn: ALL_KEYS }), usage: all(), specs: all({ drawn: ['badge'] }), cover: all({ drawn: ['cover'] }) };
  await answer(page, first);
  ok(sentOf(await read(page), 'docs-state-request').every((m) => m.edits === true), `PR 9: asked: the page asks for the hand edits with the state (${width})`);
  ok(Object.values(await edits()).every((x) => !x.length), `PR 9: before they are read, nothing is said of them (${width})`);
  const second = { guides: { ...first.guides, edited: [{ layer: '1:1', name: 'Color / Text (edited)', id: 'k', aside: true }] },
    usage: { ...first.usage, edited: [{ layer: '2:1', name: 'Button usage', id: 'button' }, { layer: '2:2', name: 'Text field usage', id: 'text-field' }, { layer: '2:3', name: 'Dialog usage', id: 'dialog' }] },
    specs: { ...first.specs, edited: [{ layer: '3:1', name: 'Badge specs', id: 'badge', written: true }] }, cover: { ...first.cover, edited: [{ layer: '4:1', name: 'Cover', id: 'cover' }] } };
  await answer(page, second);
  let st = await edits();
  ok(canon(st.guides) === canon(['1 edited by hand, kept in Earlier docs: Color / Text (edited)Show on canvas']) && canon(st.usage) === canon(['3 edited by handShow list'])
    && canon(st.specs) === canon(['1 with notes written in: Badge specs. A redraw never touches them.Show on canvas']) && canon(st.cover) === canon(['Edited by handShow on canvas']), `PR 9: each row says what is somebody's own, by name where there is one (${width}: ${JSON.stringify(st)})`);
  // The list, by the keyboard.
  await page.locator('[data-p3="docs-usage-edits-list"]').focus();
  await page.keyboard.press('Enter');
  await settle(page);
  const list = await page.evaluate(() => { const b = document.querySelector('[data-p3="docs-usage-edits-list"]'); return { open: b.getAttribute('aria-expanded'), focus: document.activeElement === b, name: b.getAttribute('aria-label'), items: [...document.querySelectorAll('li.p3-docs-edit')].map((n) => n.textContent), names: [...document.querySelectorAll('li.p3-docs-edit button')].map((n) => n.getAttribute('aria-label')), wide: document.documentElement.scrollWidth > innerWidth }; });
  ok(canon(list) === canon({ open: 'true', focus: true, name: 'List for Usage: 3 edited by hand', items: ['Button usageShow on canvas', 'Text field usageShow on canvas', 'Dialog usageShow on canvas'], names: ['Show on canvas: Button usage', 'Show on canvas: Text field usage', 'Show on canvas: Dialog usage'], wide: false }), `PR 9: more than one open as a list, each with its own way there, and focus stays (${width}: ${JSON.stringify(list)})`);
  if (process.env.SHOTS) for (const theme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: theme }); await settle(page); await page.screenshot({ path: `${process.env.SHOTS}/edits-${width}-${theme}.png` }); }
  await hooks.click(page.locator('[data-show="2:2"]'));
  await posted(page, 'select-layers', 1);
  ok(canon(sentOf(await read(page), 'select-layers').map((m) => m.ids)) === canon([['2:2']]) && sentOf(await read(page), 'doc-settings-save').length === 0, `PR 9: Show on canvas asks for that drawing alone, and saves nothing (${width})`);
  // Deleted since: said in its place, with focus, and the others stay.
  await post(page, { type: 'layers-gone', ids: ['2:2'] });
  await settle(page);
  const gone = await page.evaluate(() => ({ items: [...document.querySelectorAll('li.p3-docs-edit')].map((n) => n.textContent), focus: document.activeElement?.textContent }));
  ok(canon(gone) === canon({ items: ['Button usageShow on canvas', 'Text field usageNo longer in this file', 'Dialog usageShow on canvas'], focus: 'No longer in this file' }), `PR 9: deleted since: it says so where its button was (${width}: ${JSON.stringify(gone)})`);
  // A recount's first answer has no edits: the lines stay until the second.
  await answer(page, first);
  ok(canon((await edits()).usage[0]?.slice(0, 16)) === canon('3 edited by hand'), `PR 9: a recount keeps the lines until the edits are read again (${width})`);
  await answer(page, { ...second, usage: { ...first.usage, edited: [second.usage.edited[0]] } });
  ok(canon((await edits()).usage) === canon(['1 edited by hand: Button usageShow on canvas']), `PR 9: then says what is there now (${width}: ${JSON.stringify((await edits()).usage)})`);
  await post(page, { type: 'agent-started', id: 's1', cmd: 'style-guide', busy: true });
  await settle(page);
  ok(await page.locator('[data-show="2:1"]').isDisabled(), `PR 9: held: while a write holds the file, the view can't be moved (${width})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── SG4: a catalog the host could not read ───────────────────────────────────────────────────────
console.log('\na file the host could not read (SG4)');
{
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: 'in getLocalVariablesAsync: the document is closed' });
  await until(page, 'the read error drawn', () => !!document.querySelector('[data-p3="docs-error"]')?.checkVisibility());
  await post(page, { type: 'docs-state', seq: 99, state: null, error: 'Prism3 could not read the file' });
  await settle(page);
  const st = await read(page);
  ok(st.error === "Couldn’t read this file’s variables. Close the page and open it again.", `SG4: it says exactly the approved words, never the host's message (${JSON.stringify(st.error)})`);
  ok(canon(st.rows.usage.state) === canon(['bad: Prism3 could not read the file']) && await page.locator('[data-p3="docs-guides-choice-all"]').isDisabled(), `a state that could not be read says why, and the style guides wait (${JSON.stringify(st.rows.usage.state)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── one list for Chosen, and the options ──────────────────────────────────────────────────────────
console.log('\nChosen\'s one list, and the options, saved in the file (Q-DX1 A, H4–H9, Q2909.23 A)');
{
  const { page, errors } = await openPage();
  await answering(page);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  await press(page, 'docs-guides-choice-chosen');
  await posted(page, 'doc-settings-save', 1);
  let st = await read(page);
  ok(canon(st.rows.guides.picks) === canon(['Palettes', 'Dimensions', 'Color', 'Interactive color', 'Fonts', 'Type']) && st.rows.guides.picked === 'None chosen yet',
    `one list: pressing Chosen opens it, a sheet each, by its title (${JSON.stringify(st.rows.guides)})`);
  await hooks.click(page.locator('[data-p3="docs-guides-pick"][data-id="palettes"]'));
  await posted(page, 'doc-settings-save', 2);
  st = await read(page);
  let g = await fileGuides(page);
  ok(g.choice === 'chosen' && canon(g.list) === canon([ALL_KEYS[0], ALL_KEYS[1]]) && st.rows.guides.picked === '1 chosen: Palettes' && sentOf(st, 'doc-settings-save').at(-1).add === 'new' && lastSave(st).cover === null,
    `one list: a sheet picked keeps both its tables, with the add notice, and says nothing of the cover (${JSON.stringify(g)})`);
  // The search, by the keyboard: words narrow the list, the pick stays, and nothing found is said.
  await page.locator('[data-p3="docs-guides-find"]').focus();
  await page.keyboard.type('font');
  await settle(page);
  ok(canon((await read(page)).rows.guides.picks) === canon(['Fonts']), `one list: the search narrows it (${JSON.stringify((await read(page)).rows.guides.picks)})`);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await posted(page, 'doc-settings-save', 3);
  g = await fileGuides(page);
  const focus = await page.evaluate(() => ({ id: document.activeElement?.dataset.id ?? null, find: document.querySelector('[data-p3="docs-guides-find"]').value }));
  ok(canon(g.list) === canon([ALL_KEYS[0], ALL_KEYS[1], ALL_KEYS[5]]) && canon(focus) === canon({ id: 'primitive-fonts', find: 'font' }), `one list: Tab and Space pick the first one found, and focus and the search stay (${JSON.stringify({ list: g.list, focus })})`);
  await hooks.fill(page.locator('[data-p3="docs-guides-find"]'), 'zzz');
  await settle(page);
  ok(await page.locator('[data-p3="docs-guides-nomatch"]').textContent() === 'No sheet matches “zzz”.', 'one list: nothing found is said');
  await press(page, 'docs-guides-change');
  const shut = await page.evaluate(() => ({ list: document.querySelector('[data-p3="docs-guides-picks"]').checkVisibility(), open: document.querySelector('[data-p3="docs-guides-change"]').getAttribute('aria-expanded'), name: document.querySelector('[data-p3="docs-guides-change"]').getAttribute('aria-label') }));
  ok(canon(shut) === canon({ list: false, open: 'false', name: 'Change which style guides this file keeps' }), `one list: Done closes it, and its button says what it is (${JSON.stringify(shut)})`);

  // The options, for the kinds the file keeps: Palettes and a font sheet, so no lengths and no REM. (mutation: `offers` always true →
  // `options: the ones`)
  await press(page, 'docs-guides-options');
  st = await read(page);
  ok(canon(st.groupsShown) === canon(['all', 'color', 'font']), `options: a group for each kind the file keeps (${st.groupsShown})`);
  ok(canon(st.options) === canon(['Aliases', 'Color value', 'Color sample', 'Font sample']), `options: the ones these sheets read, and no other (Q-DX6 A): ${st.options.join(', ')}`);
  ok(st.valueFormat?.value === 'hex' && canon(st.valueFormat.options) === canon(['Hex', 'RGB-A', 'HSL', 'HSB']), `H4: all four value formats, Hex by default (${JSON.stringify(st.valueFormat)})`);
  ok(st.colorSample?.value === 'auto' && canon(st.colorSample.options) === canon(['From each token’s role', 'Generic', 'Text', 'Border', 'Icon', 'Transparency']), `H5: "From each token’s role" and five overrides (${JSON.stringify(st.colorSample)})`);
  ok(st.fontSample?.value === 'auto' && canon(st.fontSample.options) === canon(['From each variable’s kind', 'Generic', 'Family', 'Size', 'Weight', 'Letter spacing', 'Line height']), `H7: the font sample list (${JSON.stringify(st.fontSample)})`);
  ok(canon(st.switchRoles) === canon(['switch']), `SG5 A: an on or off option is a switch (${JSON.stringify(st.switchRoles)})`);
  // Palettes drawn: an option asks for its sheets again. (mutation: `withOption` queuing nothing → this)
  await post(page, { type: 'style-guide-catalog', catalog: { ...CAT, tables: CAT.tables.map((t, i) => (i < 2 ? { ...t, drawn: 'current' } : { ...t })) } });
  await settle(page);
  const before = sentOf(await read(page), 'doc-settings-save').length;
  await press(page, 'sg-opt-aliases');
  await posted(page, 'doc-settings-save', before + 1);
  st = await read(page);
  ok(canon(lastSave(st)?.styleGuide) === canon({ opt: { aliases: false }, added: [ALL_KEYS[0], ALL_KEYS[1]] }), `#5817, an option asks for the drawn sheets again: its save carries that option and those two tables alone (${JSON.stringify(lastSave(st)?.styleGuide)})`);
  ok(await page.evaluate(() => document.activeElement?.dataset.key) === 'aliases', 'the option keeps focus through its save');
  ok(sentOf(st, 'style-guide').length === 0, 'Q2909.23 A: no change on the page draws anything');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── Q2909.23 A: a saved record is restored, and Update file draws with it ─────────────────────────
// The record is typed here: Primary and Text by key, Color value HSL, REM on. Update file's style guides post is
// asserted whole, by literal: the options a run takes, not the page's own spelling of them.
console.log('\na saved record restored, and Update file draws with it (Q2909.23 A)');
const SAVED = { tables: [ALL_KEYS[1], ALL_KEYS[3]], view: null, opt: { ...DEFAULT_OPT, valueFormat: 'hsl', rem: true } };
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
  await ready(page);
  await press(page, 'docs-guides-options');
  let st = await read(page);
  ok(canon(st.rows.guides.choice) === canon(['None', 'All', 'Chosen*']) && st.rows.guides.picked === '2 chosen: Palettes, Color' && st.valueFormat?.value === 'hsl',
    `Q2909.23 A: on open the page restores the file's record: Primary and Text's sheets, Color value HSL (${JSON.stringify({ row: st.rows.guides, valueFormat: st.valueFormat })})`);
  ok(sentOf(st, 'doc-settings-save').length === 0, `Q2909.23 A: restoring saves nothing (${sentOf(st, 'doc-settings-save').length})`);
  const ticks = await runGuides(page);
  ok(ticks.theme === 'false' && ticks.guides === 'true', `#3422 Q44 A, #4762: on a set-up file that matches the brand the checklist opens with the theme unticked and the two queued style guides ticked (${JSON.stringify(ticks)})`);
  // #2366 (owner decision A; #4086 review): while the run holds Style guides' row,
  // its segmented choice draws Prism3's disabled skin by the `.p3-mode` mapping, as every other held control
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
    const tabs = [...document.querySelectorAll('[data-p3="docs-guides"] .p3-seg-tab')];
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
  ok(held.n === 3 && held.checked >= 1 && held.bad.length === 0,
    `#2366 held: while the run holds Style guides' row, its choice draws the .p3-mode mapping: checked, a gray fill (not the live one), the live ink and a dimmed edge (#4803); the others, the text skin (${held.n} read, ${held.checked} checked) — ${held.bad.slice(0, 3).join('; ') || JSON.stringify(held.want)}`);
  st = await read(page);
  const drawn = sentOf(st, 'style-guide')[0]?.options;
  const WANT = { aliases: true, rem: true, valueFormat: 'hsl', display: 'auto', fontDisplay: 'auto', tables: [ALL_KEYS[1], ALL_KEYS[3]] };
  ok(canon(drawn) === canon(WANT), `Q2909.23 A, #4762: Update file draws the queued tables by key, with the saved options (${JSON.stringify(drawn)})`);
  ok(ticks.count === '2 tables', `#4480 Q2 A: with 2 tables queued, Update file's Style guides row says "2 tables" before the run (${JSON.stringify(ticks.count)})`);
  ok(sentOf(st, 'apply-theme').length === 0 && sentOf(st, 'build-components').length === 0, `an unticked item is not run: no theme, no sets (${sentOf(st, 'apply-theme').length}, ${sentOf(st, 'build-components').length})`);
  // The run's table list, as the main thread sends it before drawing.
  await post(page, { type: 'style-guide-tables', tables: [{ key: ALL_KEYS[1], title: 'Primary', page: '↳ Semantic tokens' }, { key: ALL_KEYS[3], title: 'Text', page: '↳ Semantic tokens' }] });
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 2 tables', summary: '2 tables updated in place' });
  await until(page, "Update file idle after the run's verdict", () => !/, updating, /.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? ''));
  const busy = await page.evaluate(() => /, updating, /.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? '') || null);
  ok(busy === null, `the run ends with the style guide's verdict: Update file is idle again (its name says a run: ${busy})`);
  // #4762: the run drew both queued tables, so they leave the queue; the settings stay as saved.
  st = await read(page);
  ok(JSON.stringify(lastSave(st)?.styleGuide?.added) === '[]' && JSON.stringify(lastSave(st)?.styleGuide?.tables) === JSON.stringify([ALL_KEYS[1], ALL_KEYS[3]]) && lastSave(st)?.styleGuide?.opt?.valueFormat === 'hsl',
    `#4762 drawn leaves the queue: after the run, the file's record keeps its settings and queues nothing (${JSON.stringify(lastSave(st)?.styleGuide)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // What is picked is what is drawn: Palettes and Dimensions, picked in a new file, are three tables. Update file counts them before the
  // run, and the run posts those keys and no other (#4480 Q1 A, Q2 A). (mutation: a pick saving one table of its sheet → this)
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: null, styleGuide: null });
  await answering(page);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  await press(page, 'docs-guides-choice-chosen');
  await hooks.click(page.locator('[data-p3="docs-guides-pick"][data-id="palettes"]'));
  await hooks.click(page.locator('[data-p3="docs-guides-pick"][data-id="dimensions"]'));
  await posted(page, 'doc-settings-save', 3);
  const ticks = await runGuides(page);
  const drawn = sentOf(await read(page), 'style-guide')[0]?.options;
  ok(ticks.count === '3 tables' && ticks.guides === 'true' && canon(drawn?.tables) === canon([ALL_KEYS[0], ALL_KEYS[1], ALL_KEYS[2]]), `#4480: Update file counts and draws the picked sheets' tables alone (${ticks.count}, ${JSON.stringify(drawn?.tables)})`);
  ok(ticks.asked === 1, `#4480 Q2 A: opening Update file asks the main thread for the file's tables once (${ticks.asked} asked)`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // CONTROL: nothing saved, every table drawn and stale (a file drawn before Docs kept a record, or by an agent): every
  // table is due, drawn with the defaults and no tables filter, so the run judges superseded tables.
  const { page, errors } = await openPage();
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  const ticks = await runGuides(page, ALL_CHANGED);
  const st = await read(page);
  const drawn = sentOf(st, 'style-guide')[0]?.options;
  ok(ticks.count === '7 tables' && ticks.guides === 'true', `#4480 Q2 A, #4762, control: with nothing saved and every table stale, Update file's Style guides row says "7 tables", ticked (${JSON.stringify(ticks)})`);
  const WANT = { aliases: true, rem: false, valueFormat: 'hex', display: 'auto', fontDisplay: 'auto' };
  ok(canon(drawn) === canon(WANT), `Q2909.23 A, control: with nothing saved and every table stale, Update file draws every table with the defaults and no tables filter (${JSON.stringify(drawn)})`);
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
  await ready(page);
  await hooks.click(page.locator('[data-p3="rail-export"]'));
  await until(page, 'Docs closed', () => !document.querySelector('[data-p3="documentation"]'));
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
  await ready(page);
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
  ok(offer.label === 'Remove 0 items' && label === 'Remove 2 items' && JSON.stringify(sentOf(st, 'style-guide-cleanup')[0]?.ids) === JSON.stringify(['12:34', '12:99']) && JSON.stringify(sentOf(st, 'style-guide-cleanup')[0]?.untouched) === '[]',
    `Q412 A: "${label}" asks the main thread to remove exactly the tables checked, by id (${JSON.stringify(sentOf(st, 'style-guide-cleanup')[0])})`);
  await post(page, { type: 'style-guide-cleanup-result', ok: true, removed: ['12:34', '12:99'], summary: '2 tables removed: Style guide — Inverse, Style guide — Legacy' });
  await until(page, 'the retired tables gone from Clean up', () => !document.querySelector('[data-p3="clean-group-tables"]'));
  ok(await page.locator('[data-p3="clean-group-tables"]').count() === 0, 'Q412 A: once removed, Clean up no longer offers them');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #4882 (Q-DX9 A), #5414, #2977: Cover is None or Cover ────────────────────────────────────────────
// The same choice as the other rows, of one thing. EXPECTED typed here. MUTATIONS: the choice saving nothing → `Q-DX9 panel:
// Cover`; a null answer drawn as None → `#5414 panel: Q-DX9 not read yet`; `coverNone` never shown → `Q-DX9 panel: None`.
console.log('\nCover is None or Cover (#4882, #2977, #5414)');
{
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: SAVED });
  const coverRow = () => page.evaluate(() => ({ choice: [...document.querySelectorAll('[data-p3="docs-cover-choice"] [role="radio"]')].map((b) => `${b.textContent}${b.getAttribute('aria-checked') === 'true' ? '*' : ''}${b.disabled ? ' off' : ''}`),
    desc: document.querySelector('[data-p3="docs-cover"] .p3-lsec-desc')?.textContent ?? null, others: document.querySelectorAll('[data-p3="docs-cover"] button, [data-p3="docs-cover"] [role="switch"]').length }));
  const KEEPS = 'The brand’s name and Prism3 version, on the Cover page. Update file keeps it current, and makes it the thumbnail unless you set your own.';
  const NONE = 'Update file draws no cover, and leaves the file thumbnail alone. It still draws “About this library” on the Cover page.';
  ok(canon(await coverRow()) === canon({ choice: ['None', 'Cover*'], desc: KEEPS, others: 2 }), `Q-DX9 panel: kept: the row is the choice alone, on Cover (${JSON.stringify(await coverRow())})`);
  await press(page, 'docs-cover-choice-none');
  await posted(page, 'doc-settings-save', 1);
  let st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: false, styleGuide: null }), `#2977, #5817: None saves the cover off, panels as the file now has them, and says nothing of the style guides (${JSON.stringify(lastSave(st))})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: false, styleGuide: SAVED } });
  await settle(page);
  ok(canon(await coverRow()) === canon({ choice: ['None*', 'Cover'], desc: NONE, others: 2 }), `Q-DX9 panel: None: the row says what Update file does and leaves (${JSON.stringify(await coverRow())})`);
  const onCover = () => page.evaluate(() => document.activeElement?.dataset?.p3 ?? null);
  // #6678: the switch this replaces dropped focus to the page as it turned off. Arrows move the choice and keep focus.
  await page.locator('[data-p3="docs-cover-choice-none"]').focus();
  await page.keyboard.press('ArrowRight');
  await posted(page, 'doc-settings-save', 2);
  st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: true, styleGuide: null }) && sentOf(st, 'doc-settings-save').at(-1)?.add === 'new', `#5414 panel: Q-DX9 Cover: it saves the cover added, with the add notice (${JSON.stringify(sentOf(st, 'doc-settings-save').at(-1))})`);
  ok(await onCover() === 'docs-cover-choice-all', `#6678: from the keyboard, focus stays on the choice (${await onCover()})`);
  await page.keyboard.press('ArrowLeft');
  await posted(page, 'doc-settings-save', 3);
  ok(await onCover() === 'docs-cover-choice-none', `#6678: and as the cover is turned off (${await onCover()})`);
  for (const cover of [false, true]) await post(page, { type: 'doc-settings', settings: { panels: true, cover, styleGuide: SAVED } });
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: null, styleGuide: SAVED } });
  await settle(page);
  ok(canon((await coverRow()).choice) === canon(['None off', 'Cover off']), `#5414 panel: Q-DX9 not read yet: until the file has been read, neither is chosen and both wait (${JSON.stringify(await coverRow())})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: SAVED } });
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
// Each save is built from the page's own unanswered save, not the host's last echo. EXPECTED is typed here: usage on All
// and cover off, in the second save and on screen through both answers. MUTATION: `saveWith` built from `lend.read()`
// again (`documentation.ts`) → `#2995: the second save keeps the first change`.
console.log('\ntwo saves before the host answers (#2995)');
{
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: true, styleGuide: SAVED });
  await press(page, 'docs-usage-choice-all');
  await posted(page, 'doc-settings-save', 1);
  await press(page, 'docs-cover-choice-none');
  await posted(page, 'doc-settings-save', 2);
  const st = await read(page);
  ok(canon(lastSave(st)) === canon({ panels: true, cover: false, styleGuide: null }), `#2995: the second save keeps the first change, usage on and cover off (${JSON.stringify(lastSave(st))})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: SAVED } });
  await settle(page);
  ok(canon((await read(page)).rows.cover.choice) === canon(['None*', 'Cover']), "#2995: the first save's answer does not turn the cover back on");
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: false, styleGuide: SAVED } });
  await settle(page);
  ok(canon((await read(page)).rows.usage.choice) === canon(['None', 'All*', 'Chosen']), '#2995: once both are answered, usage is still on All');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #5410, #5411, #5416: None, All or Chosen, for specs and usage ────────────────────────────────────
// The host's answers are planted as `main.ts` posts them (`test-docs-choices.ts` holds what it posts); every record, name and line
// expected is typed here. MUTATIONS: `withPicked` starting a new list on every pick (`output-choice.ts`) → `#5410 pick`; `save`
// leaving `panels` as it was on None (`documentation.ts`) → `#5410 usage none`; the Specs step posting nothing (`startStep`) → `#4876 step`; `specsOff` always false →
// `#5411 clean`.
console.log('\nNone, All or Chosen, for specs and usage (#5410, #5411, #5416)');
{
  const record = { panels: true, cover: true, styleGuide: SAVED, specs: { choice: 'chosen', list: ['badge'] } };
  const { page, errors } = await openPage(1280, 820, record);
  await answering(page);
  const saves = async (n) => { await posted(page, 'doc-settings-save', n); await settle(page); return lastSave(await read(page)); };
  await post(page, { type: 'docs-leads', leads: ['badge', 'divider', 'avatar'] });
  await until(page, 'the components to choose drawn', () => document.querySelectorAll('[data-p3="docs-specs-pick"]').length === 3);
  let c = (await read(page)).rows.specs;
  ok(canon(c.choice) === canon(['None, and drawn sheets stay', 'All, and Prism3 ones added later', 'Only some: Badge*']) && c.picks === null, `#5410 specs: the row has the file's choice, its list closed (${JSON.stringify(c)})`);
  // #7131: the one option is a line of its own, under both parts, and Specs has no Options. (mutation: the line left out of the card → this)
  const unwritten = await page.evaluate(() => { const b = document.querySelector('[data-p3="docs-sheet-unwritten"]'); return { seen: b.checkVisibility(), on: b.getAttribute('aria-checked'), name: b.getAttribute('aria-label'), about: document.getElementById(b.getAttribute('aria-describedby'))?.textContent, more: [...document.querySelectorAll('[aria-label="Options for Specs"]')].length }; });
  ok(canon(unwritten) === canon({ seen: true, on: 'true', name: 'Space for your notes on every sheet', about: 'Purpose, when to use it, accessibility and wording. Turned off, anything you wrote stays.', more: 0 }), `#7131 notes: the one option stands in view, on by default, and says what off keeps (${JSON.stringify(unwritten)})`);
  await press(page, 'docs-specs-change');
  await hooks.click(page.locator('[data-p3="docs-specs-pick"][data-id="divider"]'));
  let s1 = await saves(1);
  ok(canon(s1) === canon({ panels: true, cover: null, styleGuide: null, specs: { choice: 'chosen', list: ['badge', 'divider'] } }), `#5410 pick: choosing Divider saves the choice, Badge still chosen, and says nothing of the cover or the style guides (${JSON.stringify(s1)})`);
  await press(page, 'docs-specs-choice-all');
  s1 = await saves(2); c = (await read(page)).rows.specs;
  ok(canon(s1?.specs) === canon({ choice: 'all', list: ['badge', 'divider'] }) && canon(c.choice) === canon(['None, and drawn sheets stay', 'All, and Prism3 ones added later*', 'Only some']) && c.picks === null && !await page.locator('[data-p3="docs-specs-change"]').isVisible(),
    `#5410 all: All keeps the chosen list, and hides it (${JSON.stringify({ s: s1?.specs, c })})`);
  await press(page, 'docs-specs-choice-none');
  s1 = await saves(3);
  ok(canon(s1?.specs) === canon({ choice: 'none', list: ['badge', 'divider'] }), `#5410 none: None keeps the chosen list for later (${JSON.stringify(s1?.specs)})`);
  // The arrow keys move the choice, as every choice of one does: from None, left wraps to Chosen.
  await page.locator('[data-p3="docs-specs-choice-none"]').focus();
  await page.keyboard.press('ArrowLeft');
  s1 = await saves(4); c = (await read(page)).rows.specs;
  ok(canon(s1?.specs) === canon({ choice: 'chosen', list: ['badge', 'divider'] }) && c.choice[2] === 'Only some: Badge, Divider*', `#5410 back: Chosen again, by the keyboard, finds both (${JSON.stringify(s1?.specs)})`);
  ok(canon((await read(page)).rows.usage.choice) === canon(['None', 'All*', 'Chosen']), '#5410 usage: a file with usage added, from before the choice, reads as All');
  await press(page, 'docs-usage-choice-none');
  s1 = await saves(5);
  ok(s1?.panels === false && canon(s1?.usage) === canon({ choice: 'none', list: [] }) && !('specs' in s1), `#5410 usage none: None takes usage off, and says nothing of the specs, so a panel out of date can't undo them (${JSON.stringify(s1)})`);
  await press(page, 'docs-usage-choice-chosen');
  await hooks.click(page.locator('[data-p3="docs-usage-pick"][data-id="avatar"]'));
  s1 = await saves(7);
  ok(s1?.panels === true && canon(s1?.usage) === canon({ choice: 'chosen', list: ['avatar'] }), `#5410 usage chosen: Avatar alone (${JSON.stringify(s1?.usage)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
// #6891: SPECS IS ONE ROW FOR EVERY SHEET, so a run of nothing else counts the sheets, open or closed. Read off a real run, it said
// "0 of 1 done" for 14 minutes. Beside other rows the count is the rows', and the bar moves through this one. MUTATIONS: the rows always counted (`runRowsOf`), or by the minimized strip (`stripRun`) → `#6891 count`; `part` left at 0 → `#6891 beside`.
console.log('\nhow far a run of Specs has got (#6891)');
{
  const record = { panels: false, cover: false, styleGuide: null, specs: { choice: 'all', list: [] } };
  let { page, errors } = await openPage(1280, 820, record);
  const now = () => page.evaluate(() => { const q = (s) => document.querySelector(s), b = q('[data-p3="update-run-bar"]'), ring = q('[data-p3="update-rail-ring"]');
    return { head: q('[data-p3="update-run-done"]')?.textContent.replace(/ · \d+:\d\d/, '') ?? null, bar: b && b.value / b.max, rows: [...document.querySelectorAll('[data-p3="update-run-row"]')].map((r) => `${r.querySelector('.p3-upd-setname').textContent}: ${r.querySelector('[data-p3="update-run-state"]').textContent}`),
      button: q('[data-p3="update-file"]')?.getAttribute('aria-label').split(',').slice(0, 3).join() ?? null, ring: ring && [ring.getAttribute('aria-label'), ring.querySelector('.p3-upd-ringfill').getAttribute('stroke-dasharray')] }; });
  const at = async (done, item) => { await post(page, { type: 'run-progress', run: 'specs', phase: 'work', item, done, total: 50 }); await settle(page); return now(); };
  const start = async (setUp, n) => {
    await hooks.click(page.locator('[data-p3="update-file"]'));
    await posted(page, 'file-sets-request', n);
    await post(page, { type: 'file-sets', present: ['badge', 'divider'], setUp, queued: [], due: {}, specs: ['badge', 'divider'] });
    await until(page, 'Update file ready', () => !!document.querySelector('[data-p3="update-row-specs"]') && document.querySelector('[data-p3="update-go"]')?.disabled === false);
    await hooks.click(page.locator('[data-p3="update-go"]'));
  };
  await start(true, 1);
  await posted(page, 'draw-specs', 1);
  const said = [await at(0, 'badge'), await at(49, 'divider')];
  ok(canon(said) === canon([
    { head: '0 of 50 done · Drawing specs for Badge', bar: 0, rows: ['Specs: Drawing 1 of 50'], button: 'Updates, updating, 0 of 50 done', ring: null },
    { head: '49 of 50 done · Drawing specs for Divider', bar: 0.98, rows: ['Specs: Drawing 50 of 50'], button: 'Updates, updating, 49 of 50 done', ring: null }]), `#6891 count: a run of Specs alone counts its sheets as it reaches them (${JSON.stringify(said)})`);
  await hooks.click(page.locator('[data-p3="update-collapse"]'));
  await until(page, 'the closed drawer', () => !!document.querySelector('[data-p3="update-rail-ring"]'));
  let r = await now();
  ok(canon(r.ring) === canon(['49 of 50 done', '98 100']), `#6891 count: so does the closed drawer (${JSON.stringify(r)})`);
  await post(page, { type: 'ui-minimized', minimized: true });
  await until(page, 'the minimized strip', () => document.querySelector('[data-p3="agent-strip"]')?.hidden === false);
  const strip = await page.evaluate(() => document.querySelector('[data-p3="agent-strip-text"]')?.textContent ?? null);
  ok(strip === 'Updating · 49 of 50 · Specs', `#6891 count: and the minimized strip (${JSON.stringify(strip)})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ drew 50 specs sheets', summary: 'Drew 50 of 50.', lines: ['Drew 50 of 50.'] });
  await until(page, 'the run ended', () => !/updating/.test(document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-label') ?? ''));
  await page.close();
  ({ page, errors } = await openPage(1280, 820, record));
  await start(false, 1);
  await posted(page, 'file-setup', 1);
  await post(page, { type: 'file-setup-result', ok: true, headline: '✓ file set up', summary: 'Set up.' });
  await posted(page, 'apply-theme', 1);
  await post(page, { type: 'apply-result', ok: true, headline: '✓ Applied 412 variables', summary: '412 variables written.' });
  await posted(page, 'draw-specs', 1);
  r = await at(25, 'badge');
  ok(canon(r) === canon({ head: '2 of 3 done · Drawing specs for Badge', bar: 2.5 / 3, rows: ['Set up file: Done', 'Variables and styles: Done', 'Specs: Drawing 26 of 50'], button: 'Updates, updating, 2 of 3 done', ring: null }), `#6891 beside: with another row the count is the rows', and the bar moves through Specs (${JSON.stringify(r)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
// Update file: the Specs row and its step, then Clean up with specs on None.
{
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: false, styleGuide: null, specs: { choice: 'chosen', list: ['badge', 'divider'] } });
  const file = { type: 'file-sets', present: ['badge', 'divider'], setUp: true, queued: [], due: {}, addablePanels: 2 };
  await post(page, { type: 'docs-leads', leads: ['badge', 'divider', 'avatar'] });
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, { ...file, specs: ['badge', 'divider'] });
  await until(page, 'the Specs row drawn', () => !!document.querySelector('[data-p3="update-row-specs"]'));
  const row = await page.evaluate(() => ({ text: document.querySelector('[data-p3="update-row-specs"] .p3-upd-setname')?.textContent ?? null, count: document.querySelector('[data-p3="update-specs-count"]')?.textContent ?? null }));
  ok(row.text === 'Specs' && row.count === '2 components', `#4876 row: the Queue lists Specs, two components (${JSON.stringify(row)})`);
  await hooks.click(page.locator('[data-key="remove-item=specs"]'));
  await until(page, 'the Specs row held', () => !!document.querySelector('[data-p3="update-left-row"][data-id="specs"]'));
  ok(await page.locator('[data-p3="update-row-specs"]').count() === 0, '#4876 row: it can be left out of this update');
  await hooks.click(page.locator('[data-key="add-item=specs"]'));
  await until(page, 'the Specs row back', () => !!document.querySelector('[data-p3="update-row-specs"]'));
  // #4488: Earlier docs listed in Clean up before the run, which can set more aside, so it is counted again when the run ends.
  // (mutation: not asked for again → `#4488 clean: a run`)
  const earlierAsks = async () => sentOf(await read(page), 'panels-clean').filter((m) => m.of === 'earlier').length;
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await posted(page, 'panels-clean', 1);
  await post(page, { type: 'panels-clean-result', of: 'earlier', ok: true, applied: false, drawn: 1, removable: 1, removed: 0, kept: 0, sets: [{ set: '8:0', name: 'Tag usage (edited)', n: 1 }] });
  const askedFirst = await earlierAsks();
  await hooks.click(page.locator('[data-p3="update-tab-queue"]'));
  await until(page, 'the Queue back', () => !!document.querySelector('[data-p3="update-row-specs"]') && document.querySelector('[data-p3="update-go"]')?.disabled === false);
  await hooks.click(page.locator('[data-p3="update-go"]'));
  await posted(page, 'draw-specs', 1);
  let st = await read(page);
  ok(canon(sentOf(st, 'draw-specs')) === canon([{ type: 'draw-specs' }]) && !sentOf(st, 'build-components').length && !sentOf(st, 'apply-theme').length, `#4876 step: the run posts the Specs step alone (${JSON.stringify(st.sent.map((m) => m.type))})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ drew 2 specs sheets', summary: 'Drew 2 of 2.', lines: ['Drew 2 of 2.'] });
  await until(page, 'the run ended', () => document.querySelector('[data-p3="update-file"]')?.getAttribute('aria-busy') !== 'true');
  await page.waitForFunction((n) => window.__sent.filter((m) => m.type === 'panels-clean' && m.of === 'earlier').length > n, askedFirst, { timeout: 5000 }).catch(() => {});
  ok(askedFirst === 1 && await earlierAsks() === 2, `#4488 clean: a run that ends has Earlier docs counted again (${askedFirst}, then ${await earlierAsks()})`);
  await post(page, { type: 'panels-clean-result', of: 'earlier', ok: true, applied: false, drawn: 0, removable: 0, removed: 0, kept: 0, sets: [] });
  // Specs on None: Clean up counts the drawn ones once, lists each, and removes what is checked, holding the rest.
  await post(page, { type: 'doc-settings', settings: { panels: false, cover: false, styleGuide: null, usage: { choice: 'none', list: [] }, specs: { choice: 'none', list: ['badge', 'divider'] } } });
  const n = sentOf(await read(page), 'file-sets-request').length;
  await until(page, 'Updates closed or open', () => !!document.querySelector('[data-p3="update-file"]'));
  if (await page.locator('[data-p3="update-tab-clean"]').count() === 0) await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await until(page, 'the specs asked for', () => window.__sent.some((m) => m.type === 'panels-clean' && m.of === 'specs'));
  await post(page, { type: 'panels-clean-result', ok: true, applied: false, drawn: 0, removable: 0, removed: 0, kept: 0, sets: [] });
  // The record's cover is None too, so its count is out: Remove waits for every count.
  await post(page, { type: 'panels-clean-result', of: 'cover', ok: true, applied: false, drawn: 0, removable: 0, removed: 0, kept: 0, sets: [] });
  await post(page, { type: 'panels-clean-result', of: 'specs', ok: true, applied: false, drawn: 3, removable: 2, removed: 0, kept: 0, sets: [{ set: '7:1', name: 'Badge', n: 1 }, { set: '7:2', name: 'Divider', n: 1 }] });
  await until(page, 'the specs listed in Clean up', () => document.querySelectorAll('[data-p3="clean-group-specs"] .p3-upd-qrow').length === 2);
  st = await read(page);
  ok(sentOf(st, 'panels-clean').filter((m) => m.of === 'specs').length === 1 && sentOf(st, 'panels-clean').every((m) => m.confirm !== true), `#5411 clean: opening Clean up asks for the specs' count once, and removes nothing (${JSON.stringify(sentOf(st, 'panels-clean'))}; ${n} reads)`);
  const list = await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-p3="clean-group-specs"] .p3-upd-qrow')].map((r) => [r.querySelector('[role="checkbox"]')?.getAttribute('aria-checked'), r.querySelector('.p3-upd-setname')?.textContent, r.querySelector('[data-p3="clean-row-line"]')?.textContent, r.querySelector('[data-p3="clean-row-word"]')?.textContent]), note: document.querySelector('[data-p3="clean-specs-keep"]')?.textContent ?? null }));
  ok(canon(list) === canon({ rows: [['false', 'Badge', 'Specs sheet · set to None in Docs', 'Set to None'], ['false', 'Divider', 'Specs sheet · set to None in Docs', 'Set to None']], note: 'Sheets edited by hand stay, and so do ones Prism3 can’t tell about. Choosing components in Docs draws the rest back.' }), `#5411, #7131 clean: each unedited spec is a row, unticked, and the edited one is said to stay (${JSON.stringify(list)})`);
  // #4488 (Q4488.6 A): what somebody edited, in Earlier docs, is asked for once whatever Docs keeps, and each drawing starts
  // unticked. (mutation: the count not asked for as the tab opens → this arm)
  await post(page, { type: 'panels-clean-result', of: 'earlier', ok: true, applied: false, drawn: 1, removable: 1, removed: 0, kept: 0, sets: [{ set: '8:1', name: 'Badge usage (edited)', n: 1 }] });
  await until(page, 'Earlier docs listed in Clean up', () => !!document.querySelector('[data-p3="clean-group-earlier"] [data-id="earlier=8:1"]'));
  const early = await page.evaluate(() => { const r = document.querySelector('[data-p3="clean-group-earlier"] [data-id="earlier=8:1"]'); return { name: r.querySelector('.p3-upd-setname')?.textContent, line: r.querySelector('[data-p3="clean-row-line"]')?.textContent, why: r.querySelector('[data-p3="clean-row-why"]')?.textContent, on: r.querySelector('[data-p3="clean-pick"]')?.getAttribute('aria-checked') }; });
  ok(sentOf(st, 'panels-clean').filter((m) => m.of === 'earlier').length === 2 && early.name === 'Badge usage (edited)' && early.on === 'false', `#4488 clean: not asked for again in the same opening, and the edited drawing is listed, unticked (${JSON.stringify(early)})`);
  await hooks.click(page.locator('[data-p3="clean-group-earlier"] [data-p3="clean-pick"]'));
  await hooks.click(page.locator('[data-p3="clean-group-specs"] [data-p3="clean-pick"]').nth(0));
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await until(page, 'the removal posted', () => window.__sent.some((m) => m.type === 'panels-clean' && m.confirm === true));
  st = await read(page);
  ok(canon(sentOf(st, 'panels-clean').filter((m) => m.confirm === true)) === canon([{ type: 'panels-clean', confirm: true, hold: ['7:2'], of: 'specs' }]), `#5411 clean: Remove takes Badge's spec and holds Divider's (${JSON.stringify(sentOf(st, 'panels-clean').filter((m) => m.confirm === true))})`);
  await post(page, { type: 'panels-clean-result', of: 'specs', ok: true, applied: true, drawn: 1, removable: 0, removed: 1, kept: 0, sets: [] });
  await until(page, 'the edited drawing\'s removal posted', () => window.__sent.some((m) => m.type === 'panels-clean' && m.of === 'earlier' && m.confirm === true));
  st = await read(page);
  ok(canon(sentOf(st, 'panels-clean').filter((m) => m.of === 'earlier').at(-1)) === canon({ type: 'panels-clean', confirm: true, of: 'earlier', take: ['8:1'] }), `#4488 clean: ticked, Remove takes it after the specs (${JSON.stringify(sentOf(st, 'panels-clean').at(-1))})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #4882 (Q-DX9 A): Clean up offers a cover that is set to None ─────────────────────────────────
// The host's count is planted as `main.ts` posts it (`test-update-cover.ts` holds what it posts). EXPECTED typed here.
// MUTATIONS: the row starting ticked → `Q-DX9 clean: unticked`; `coverOff` always false → `Q-DX9 clean: asked`; the removal
// left out of `advance` → `Q-DX9 clean: Remove`.
console.log('\nClean up offers a cover set to None (#4882)');
{
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: false, styleGuide: null, specs: { choice: 'chosen', list: [] } });
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, { type: 'file-sets', present: [], setUp: true, queued: [], due: {} });
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await until(page, 'the cover counted', () => window.__sent.some((m) => m.type === 'panels-clean' && m.of === 'cover'));
  await post(page, { type: 'prune-result', ok: true, applied: false, count: 0, summary: 'Nothing stale.', previewHash: 'x', groups: { styles: [], variables: [], collections: [], modes: [], furniture: [] } });
  // The record's usage sheets are off too, so their count is out as well.
  await post(page, { type: 'panels-clean-result', ok: true, applied: false, drawn: 0, removable: 0, removed: 0, kept: 0, sets: [] });
  await post(page, { type: 'panels-clean-result', of: 'cover', ok: true, applied: false, drawn: 1, removable: 1, removed: 0, kept: 0, sets: [{ set: '5:1', name: 'Cover', n: 1 }] });
  await until(page, 'the cover listed in Clean up', () => !!document.querySelector('[data-p3="clean-row-cover"], [data-p3="update-left-row"][data-id="cover"]'));
  const list = () => page.evaluate(() => { const g = document.querySelector('[data-p3="clean-group-cover"]'); const r = g?.querySelector('.p3-upd-qrow'); const b = r?.querySelector('[role="checkbox"]');
    return { name: r?.querySelector('.p3-upd-setname')?.textContent ?? null, line: r?.querySelector('[data-p3="clean-row-line"]')?.textContent ?? null, word: r?.querySelector('[data-p3="clean-row-word"]')?.textContent ?? null, ticked: b?.getAttribute('aria-checked') ?? null,
      remove: document.querySelector('[data-p3="clean-prune-confirm"]')?.disabled ?? null }; });
  let st = await read(page);
  ok(canon(sentOf(st, 'panels-clean').filter((m) => m.of === 'cover')) === canon([{ type: 'panels-clean', confirm: false, of: 'cover' }]) && !sentOf(st, 'panels-clean').some((m) => m.confirm), `Q-DX9 clean: asked: opening Clean up asks for the cover once, and removes nothing (${JSON.stringify(sentOf(st, 'panels-clean'))})`);
  ok(canon(await list()) === canon({ name: 'Cover', line: 'Cover · set to None in Docs', word: 'Set to None', ticked: 'false', remove: true }), `Q-DX9 clean: unticked: the cover is listed, and Remove waits for a tick (${JSON.stringify(await list())})`);
  // The master stands for the rows with no reason to start unticked, so it never ticks the cover (mutation: `plain` taking
  // the unticked row → `Q-DX9 clean: master`).
  await post(page, { type: 'panels-clean-result', ok: true, applied: false, drawn: 1, removable: 1, removed: 0, kept: 0, sets: [{ set: '7:1', name: 'Badge', n: 1 }] });
  await until(page, 'a usage row beside the cover', () => !!document.querySelector('[data-p3="clean-group-panels"]'));
  const master = async () => { await hooks.click(page.locator('[data-p3="clean-master"]')); await settle(page); return [(await list()).ticked, await page.locator('[data-p3="clean-group-panels"] [data-p3="clean-pick"]').getAttribute('aria-checked')]; };
  const offAll = await master(), onAll = await master();
  ok(canon([offAll, onAll]) === canon([['false', 'false'], ['false', 'true']]), `Q-DX9 clean: master: it unticks and ticks the other rows, never the cover (${JSON.stringify([offAll, onAll])})`);
  await master();
  await hooks.click(page.locator('[data-p3="clean-group-cover"] [data-p3="clean-pick"]'));
  ok((await list()).ticked === 'true' && (await list()).remove === false, `Q-DX9 clean: ticked, Remove takes it (${JSON.stringify(await list())})`);
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await until(page, 'the removal posted', () => window.__sent.some((m) => m.type === 'panels-clean' && m.confirm === true));
  st = await read(page);
  ok(canon(sentOf(st, 'panels-clean').filter((m) => m.confirm === true)) === canon([{ type: 'panels-clean', confirm: true, of: 'cover' }]) && !sentOf(st, 'prune').some((m) => m.confirm), `Q-DX9 clean: Remove: the cover's removal is posted, and nothing else's (${JSON.stringify(st.sent.filter((m) => m.confirm === true))})`);
  await post(page, { type: 'panels-clean-result', of: 'cover', ok: true, applied: true, drawn: 0, removable: 0, removed: 1, kept: 0, sets: [] });
  await until(page, 'the cover gone from Clean up', () => !document.querySelector('[data-p3="clean-group-cover"]'));
  ok(true, 'Q-DX9 clean: once removed, it is no longer offered');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #5410, #5411, #5413: None, All, Chosen ─────────────────────────────────────────
// A file an older version set up: Primary and Text drawn, no choice in its record. The stand-in host keeps the record it
// is sent and answers the catalog with the drawn tables and, on None, the ones nobody changed (Text; Primary was edited).
// EXPECTED is typed here. MUTATIONS, each failing by name: the choice's press saving nothing → `#5410 panel: All`;
// `cleanItemsOf` dropping `offTables` → `#5411 panel: Clean up`; the list left under All → `#5410 panel: All`;
// `keepGuides` not called at a run's end → `#5413 panel: older file`.
console.log('\nthe file\'s choice: None, All, Chosen (#5410, #5411, #5413)');
{
  const HOLDS = drawnAs([undefined, 'current', undefined, 'current']);
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: { ...SAVED, added: [] } });
  await page.evaluate(([cat, free, edited]) => {
    window.__cat = cat;
    let none = false;
    window.addEventListener('message', (e) => {
      const m = e.data && e.data.pluginMessage;
      const say = (x) => window.postMessage({ pluginMessage: x }, '*');
      if (m && m.type === 'doc-settings-save') { none = window.__file.styleGuide?.choice === 'none'; say({ type: 'doc-settings', settings: window.__file }); }
      if (m && m.type === 'style-guide-catalog-request') say({ type: 'style-guide-catalog', catalog: none ? { ...window.__cat, removable: free, edited } : window.__cat });
      if (m && m.type === 'style-guide-cleanup') { window.__cat = { ...window.__cat, tables: window.__cat.tables.map((t, i) => { if (i !== 3) return t; const { drawn, ...rest } = t; return rest; }) }; for (const l of [free, edited]) l.splice(0, l.length, ...l.filter((t) => !m.ids.includes(t.id))); say({ type: 'style-guide-cleanup-result', ok: true, removed: m.ids, summary: '1 table removed' }); }
    });
  }, [HOLDS, [{ id: '9:3', name: 'Style guide — Text' }], [{ id: '9:4', name: 'Style guide — Primary' }, { id: '9:5', name: 'Style guide — Neutral', unrecorded: true }]]);
  await post(page, { type: 'style-guide-catalog', catalog: HOLDS });
  await ready(page);
  const choice = async () => { const r = (await read(page)).rows.guides; return { on: r.choice.find((x) => x.endsWith('*')), picked: r.picked }; };
  const pressed = async (id) => { const n = sentOf(await read(page), 'doc-settings-save').length; await press(page, `docs-guides-choice-${id}`); await posted(page, 'doc-settings-save', n + 1);
    await until(page, `${id} shown`, (v) => [...document.querySelectorAll('[data-p3="docs-guides-choice"] [role="radio"]')].some((b) => b.dataset.p3.endsWith(`-${v}`) && b.getAttribute('aria-checked') === 'true'), id); };
  const kept = async () => { const g = await fileGuides(page); return { choice: g?.choice, list: g?.list, added: g?.added }; };
  const LIST = [ALL_KEYS[1], ALL_KEYS[3]];
  const old = await choice();
  ok(old.on === 'Chosen*' && old.picked === '2 chosen: Palettes, Color' && sentOf(await read(page), 'doc-settings-save').length === 0,
    `#5410 panel: a file an older version set up reads as Chosen, and opening it saves nothing (${JSON.stringify(old)})`);
  await pressed('all');
  const all = await choice();
  ok(canon(await kept()) === canon({ choice: 'all', list: LIST, added: [] }) && all.picked === null && sentOf(await read(page), 'doc-settings-save').at(-1)?.add === 'new',
    `#5410 panel: All keeps every table, hides the list, remembers the chosen list and shows the add notice (${JSON.stringify({ all, kept: await kept() })})`);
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
  ok(canon(await kept()) === canon({ choice: 'none', list: LIST, added: [] }),
    `#5410 panel: None keeps the chosen list for later (${JSON.stringify({ kept: await kept(), now: await choice() })})`);
  await openUpdates();
  await until(page, 'no Style guides row', () => !document.querySelector('[data-p3="update-row-guides"]'));
  ok(await row() === null, '#5410 panel: under None, Update file lists no style guides');
  await hooks.click(page.locator('[data-p3="update-tab-clean"]'));
  await until(page, 'the tables listed', () => !!document.querySelector('[data-p3="clean-row-tables"]'));
  const OFF = [['Style guide — Text', 'Style guide · set to None in Docs', 'Set to None', null, 'true'], ['Style guide — Primary', 'Edited, moved or copied since Prism3 drew it.', null, 'Edited', 'false'],
    ['Style guide — Neutral', 'Too old for Prism3 to tell whether it was edited.', null, 'Not checked', 'false']];
  const offer = await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-p3="clean-group-tables"] .p3-upd-qrow')].map((n) => [...['.p3-upd-setname', '[data-p3="clean-row-line"]', '[data-p3="clean-row-word"]', '[data-p3="clean-row-why"]'].map((q) => n.querySelector(q)?.textContent ?? null), n.querySelector('[data-p3="clean-pick"]')?.getAttribute('aria-checked') ?? null]),
    go: document.querySelector('[data-p3="clean-prune-confirm"]')?.textContent ?? null }));
  ok(canon(offer) === canon({ rows: OFF, go: 'Remove 1 item' }),
    `#5411 panel: Clean up lists every table, and the edited one and the one too old to check start unticked, with why (Q-HE7 A) (${JSON.stringify(offer)})`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/none.png` });
  await hooks.click(page.locator('[data-p3="clean-pick"][aria-label="Style guide — Primary"]'));
  await hooks.click(page.locator('[data-p3="clean-prune-confirm"]'));
  await posted(page, 'style-guide-cleanup', 1);
  await until(page, 'the rows gone', () => document.querySelectorAll('[data-p3="clean-group-tables"] .p3-upd-qrow').length === 1);
  ok(canon(sentOf(await read(page), 'style-guide-cleanup').map((m) => [m.ids, m.untouched])) === canon([[['9:3', '9:4'], ['9:3']]]), '#5411 panel: Remove asks for the ticked ones alone, and says which was listed as nobody\'s (#7028), and their rows go');
  // Back to Chosen: the list is as it was, so Text, just removed, is drawn again, and Primary was never touched.
  await hooks.click(page.locator('[data-p3="update-tab-queue"]'));
  await closeUpdates();
  await pressed('chosen');
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/chosen.png` });
  await openUpdates();
  await until(page, 'the Style guides row back', () => !!document.querySelector('[data-p3="update-row-guides"]'));
  ok(canon(await kept()) === canon({ choice: 'chosen', list: LIST, added: [] }) && await row() === '1 table' && (await choice()).picked === '2 chosen: Palettes, Color',
    `#5413 panel: back on Chosen, the table that is gone is listed to be drawn again (${await row()}, ${JSON.stringify(await kept())})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #5948: this panel opened knowing Palettes chosen; another panel has picked a sheet since, which this one never hears of. A
  // pick here says what this panel knew beside what it now holds, so the file keeps the other panel's pick (the laying itself is
  // `test-docs-choices.ts`'s). (mutation: a pick sent without `guidesOver` → `#5948 panel: a sheet picked`)
  const KNEW = { ...SAVED, tables: null, added: [], choice: 'chosen', list: [ALL_KEYS[0], ALL_KEYS[1]] };
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: KNEW });
  await answering(page);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  await press(page, 'docs-guides-change');
  await hooks.click(page.locator('[data-p3="docs-guides-pick"][data-id="dimensions"]'));
  await posted(page, 'doc-settings-save', 1);
  const sent = lastSave(await read(page));
  ok(canon(sent?.guidesOver) === canon({ added: [], list: KNEW.list }) && canon(sent?.styleGuide) === canon({ choice: 'chosen', added: [], list: [ALL_KEYS[0], ALL_KEYS[1], ALL_KEYS[2]] }),
    `#5948 panel: a sheet picked sends the list it now holds, and the one this panel knew (${JSON.stringify(sent)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #5413: the older file's record gets its choice as its next Style guides step ends, so a table deleted later is missed.
  const { page, errors } = await openPage(1280, 820, { panels: true, cover: true, styleGuide: { ...SAVED, added: [] } });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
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

// ── #7131: Specs' two parts, and the block for what is selected in Figma ────────────────────────────
// What the host posts is typed here (`test-spec-place.ts` holds it), and so is every line. MUTATIONS, each failing by name: the page not watching
// the selection → `pick/asked`; the unseen lines left out of the block (`everyLine`) → `pick/still`; `behind` not read under None →
// `pick/lines`; the button hidden or disabled where nothing can be drawn → `pick/off`; the live region dropped → `pick/heard`.
console.log('\nSpecs in two parts, and the component selected in Figma (#7131)');
const COMPONENTS = JSON.parse(await readFile(new URL('../../packages/engine/out/components/components.ai.json', import.meta.url), 'utf8'));
const LONGEST = Object.values(COMPONENTS.components ?? COMPONENTS).map((c) => c?.name ?? '').reduce((a, n) => (n.length > a.length ? n : a), '');
const OURS = { layer: '2:1', id: '2:2', name: 'Button', ours: true, library: false, drawn: false, lead: 'button', page: '↳ Button' };
const MINE = { layer: '1:1', id: '1:2', name: 'Price tile', ours: false, library: false, drawn: false };
/** [what it is, what is selected, the specs' row, the choice, the name said, the line said, whether it can be drawn] */
const NONE_ON = { choice: 'none', list: [] }, SOME_ON = { choice: 'chosen', list: ['badge'] }, ALL_ON = { choice: 'all', list: [] };
const SEL = [
  ['nothing', { picked: null, none: 'nothing' }, {}, SOME_ON, 'Nothing selected', 'Select a component in Figma.', false],
  ['several', { picked: null, none: 'several' }, {}, SOME_ON, 'Several layers selected', 'Select one component in Figma.', false],
  ['detached', { picked: null, none: 'detached' }, {}, SOME_ON, 'Not a component', 'A detached copy is a plain frame. Select a component, or a copy that’s still attached.', false],
  ['a plain layer', { picked: null, none: 'other' }, {}, SOME_ON, 'Not a component', 'Select a component, or a copy of one.', false],
  ['my own', { picked: MINE }, {}, SOME_ON, 'Price tile', 'Selected in Figma. Not made by Prism3, so this is where to draw it.', true],
  ['my own, drawn', { picked: { ...MINE, drawn: true } }, {}, SOME_ON, 'Price tile', 'Selected in Figma. Not made by Prism3. Its sheet is on this page.', true],
  ['from a library', { picked: { ...OURS, lead: undefined, page: undefined, library: true, copy: true } }, {}, SOME_ON, 'Button', 'Selected in Figma: a copy from a library. Nothing in this file redraws its sheet later.', true],
  ['a copy', { picked: { ...OURS, copy: true } }, { drawn: ['button'] }, SOME_ON, 'Button', 'Selected in Figma: a copy. The sheet goes under Button itself.', true],
  ['a duplicate', { picked: { ...OURS, twins: 2 } }, { drawn: ['button'] }, SOME_ON, 'Button', 'Selected in Figma. This file has two sets named Button, so Update file draws neither. Rename one.', true],
  ['up to date', { picked: OURS }, { drawn: ['button'] }, SOME_ON, 'Button', 'Selected in Figma. Made by Prism3. Its sheet is up to date.', true],
  ['edited by hand', { picked: { ...OURS, edited: true } }, { drawn: ['button'] }, SOME_ON, 'Button', 'Selected in Figma. Made by Prism3, edited by hand. Draw it again to show the latest edits.', true],
  ['out of date', { picked: OURS }, { stale: [{ id: 'button', why: ['component'] }] }, SOME_ON, 'Button', 'Selected in Figma. Made by Prism3. Its sheet is out of date. Update file redraws it too.', true],
  ['not in the list', { picked: OURS }, {}, SOME_ON, 'Button', 'Selected in Figma. Made by Prism3. Drawing it adds it to the ones Update file redraws.', true],
  ['under All', { picked: OURS }, { toDraw: ['button'] }, ALL_ON, 'Button', 'Selected in Figma. Made by Prism3. Update file draws its sheet too.', true],
  ['a copy, turned', { picked: { ...OURS, name: 'rtl/button', copy: true, turned: true } }, { drawn: ['button'] }, SOME_ON, 'rtl/button', 'Selected in Figma: a copy. Its left-to-right set’s sheet covers it.', true],
  ['None, no sheet', { picked: OURS }, {}, NONE_ON, 'Button', 'Selected in Figma. Made by Prism3. It has no sheet yet.', true],
  ['None, out of date', { picked: OURS }, { drawn: ['button'], behind: ['button'] }, NONE_ON, 'Button', 'Selected in Figma. Made by Prism3. Its sheet is out of date. Draw it again to update it.', true],
];
await Promise.all([1280, 760, 380].map(async (width) => {
  const { page, errors } = await openPage(width, 820, { panels: true, cover: true, styleGuide: null, specs: SOME_ON });
  await post(page, { type: 'docs-leads', leads: ['badge', 'button'] });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  const said = () => page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`), go = g('docs-pick-draw'); return { name: g('docs-pick-name').textContent, line: g('docs-pick-line').textContent, can: go.getAttribute('aria-disabled') !== 'true', focusable: !go.disabled && go.checkVisibility() }; });
  /** Where everything in the section and after it is, by the page's own top. */
  const places = () => page.evaluate(() => { const top = document.querySelector('[data-p3="documentation"]').getBoundingClientRect(); return JSON.stringify(['docs-specs', 'docs-specs-ours', 'docs-specs-selected', 'docs-pick', 'docs-pick-draw', 'docs-sheet-unwritten', 'docs-cover', 'docs-manifest'].map((r) => { const b = document.querySelector(`[data-p3="${r}"]`).getBoundingClientRect(); return [r, b.x - top.x, b.y - top.y, b.width, b.height].map((x) => (typeof x === 'number' ? Math.round(x * 10) / 10 : x)); })); });
  /** Nothing cut or past its box: the line shows whole, and the block holds it. */
  const whole = () => page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`).getBoundingClientRect(), box = g('docs-pick'), line = g('docs-pick-line'), go = g('docs-pick-draw'), name = g('docs-pick-name'); return line.bottom <= box.bottom && line.right <= box.right && name.right <= box.right && go.right <= box.right && (line.bottom <= go.top + 0.5 || line.right <= go.left + 0.5) && box.right <= innerWidth; });
  const pick = async (x) => { await post(page, { type: 'sheet-pick', pick: x }); await settle(page); };
  ok(canon(sentOf(await read(page), 'sheet-watch')) === canon([{ type: 'sheet-watch', on: true }]) && await page.locator('[data-p3="docs-strip"]').count() === 0, `#7131 pick/asked (${width}): Docs asks what is selected, and there is no strip`);
  await pick({ picked: OURS });
  const early = await said();
  ok(early.line === 'Selected in Figma. Made by Prism3. Reading this file…' && !early.can, `#7131 pick/reading (${width}): until the file is read it says so, and draws nothing (${JSON.stringify(early)})`);
  await answer(page, null, { error: 'Prism3 could not read the file' });
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null } });
  const unsure = []; for (const x of [OURS, { ...OURS, twins: 2 }]) { await pick({ picked: x }); unsure.push(await said()); }
  ok(unsure.every((x) => x.line === 'Selected in Figma. Made by Prism3. Couldn’t read what is drawn in this file.' && !x.can), `#7131 pick/unread (${width}): while the file's choice isn't known, nothing of Prism3's can be drawn, a duplicate's included (${JSON.stringify(unsure)})`);
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: SOME_ON } });
  const wrong = [], moved = [], cut = []; let at = null;
  // The first part changes with the file's own state, so what is compared is every selection under one state, then each state's own line.
  await answer(page, { guides: N, usage: N, specs: { ...N, choice: 'chosen', drawn: ['badge'], of: 7 }, cover: N });
  const LONG = [{ picked: { ...MINE, name: 'MarketingHeroBannerWithImageAndTwoActionsAndNoSpacesAtAllInItsName' } }, { picked: { ...MINE, name: 'Marketing/Hero banner with image and two actions, and some more words' } }, { picked: { ...OURS, name: LONGEST, twins: 3 } }, { picked: { ...OURS, name: LONGEST, copy: true, edited: true } }];
  for (const x of [...SEL.map((r) => r[1]), ...LONG]) { await pick(x); const now = await places(); at ??= now; if (now !== at) moved.push([x, now]); if (!await whole()) cut.push(x); }
  ok(!moved.length && !cut.length && LONGEST.length > 12, `#7131 pick/still (${width}): through ${SEL.length + LONG.length} selections, the longest name and the longest line with them, nothing in the section or after it moves or is cut (${JSON.stringify([at, moved[0] ?? null, cut[0] ?? null, LONGEST])})`);
  for (const [what, pick1, row, choice, name, line, can] of SEL) {
    await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: choice } });
    await answer(page, { guides: N, usage: N, specs: { ...N, choice: choice.choice, ...row }, cover: N });
    await pick(pick1);
    const s = await said();
    if (canon(s) !== canon({ name, line, can, focusable: true })) wrong.push([what, s]);
  }
  ok(!wrong.length, `#7131 pick/lines (${width}): each thing that can be selected is named, with what it means for its sheet (${JSON.stringify(wrong)})`);
  const fit = await page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`).getBoundingClientRect(); return { beside: Math.abs(g('docs-specs-ours').top - g('docs-specs-selected').top) < 1, row: g('docs-pick-draw').left > g('docs-pick-line').right }; });
  ok(canon(fit) === canon({ beside: width === 1280, row: width === 760 }), `#7131 pick/fit (${width}): the two parts stand side by side where there is room, and the button beside its words in between (${JSON.stringify(fit)})`);
  if (width === 1280) {
    // What a screen reader is told, and the keyboard's order.
    await pick({ picked: null, none: 'nothing' });
    const heard = await page.evaluate(() => { const go = document.querySelector('[data-p3="docs-pick-draw"]'), live = document.querySelector('[data-p3="docs-pick-name"]').closest('[aria-live]'); const part = (r) => { const n = document.querySelector(`[data-p3="${r}"]`); return document.getElementById(n.getAttribute('aria-labelledby')).textContent; };
      return { live: [live?.getAttribute('aria-live'), live?.getAttribute('aria-atomic'), [...(live?.querySelectorAll('p') ?? [])].filter((p) => p.getAttribute('aria-hidden') !== 'true').length], about: go.getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id).textContent), parts: ['docs-specs-ours', 'docs-specs-selected'].map(part), role: document.querySelector('[data-p3="docs-specs-choice"]').getAttribute('role') }; });
    ok(canon(heard) === canon({ live: ['polite', 'true', 2], about: ['Nothing selected', 'Select a component in Figma.'], parts: ['Prism3’s components', 'A component you select in Figma'], role: 'radiogroup' }), `#7131 pick/heard: each part has its name, the block is said as it changes, and the button says why it can't be pressed (${JSON.stringify(heard)})`);
    await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: SOME_ON } });
    await settle(page);
    await page.locator('[data-p3="docs-specs-choice-chosen"]').focus();
    const order = []; for (let i = 0; i < 4; i++) { order.push(await page.evaluate(() => document.activeElement?.dataset.p3)); await page.keyboard.press('Tab'); }
    ok(canon(order) === canon(['docs-specs-choice-chosen', 'docs-specs-change', 'docs-pick-draw', 'docs-sheet-unwritten']), `#7131 pick/keyboard: the choice, Edit list, Draw specs now, the notes (${JSON.stringify(order)})`);
    await page.locator('[data-p3="docs-pick-draw"]').focus(); await page.keyboard.press('Enter'); await settle(page);
    ok(!await page.locator('[data-p3="draw-dialog"]').count() && await page.evaluate(() => document.activeElement?.dataset.p3) === 'docs-pick-draw', '#7131 pick/off: with nothing selected a press opens nothing, and the button keeps the focus');
    await hooks.click(page.locator('[data-p3="rail-theme"]'));
    await settle(page);
    ok(sentOf(await read(page), 'sheet-watch').at(-1)?.on === false && !await page.locator('[data-p3="draw-layer"]').count(), '#7131 pick/left: off Docs, the selection is not followed');
  }
  ok(!errors.length, `#7131 pick (${width}): no console error (${errors.join(' | ')})`);
  await page.close();
}));

// ── #7131: the dialog ────────────────────────────────────────────────────────────────────────────────
// MUTATIONS, each failing by name: the tick asked off None too → `dialog/asks`; the tick starting on → `dialog/its own`; the draw asked for by what is selected at
// the press → `dialog/its own`; another run not read → `dialog/held`; what was asked for kept in the page alone → `dialog/away`; a result let go before it is seen → `dialog/waits`; focus left where the dialog was → `dialog/back`.
console.log('\nDraw specs now: the dialog (#7131)');
await Promise.all([1280, 380].map(async (width) => {
  const { page, errors } = await openPage(width, 760, { panels: true, cover: true, styleGuide: null, specs: SOME_ON });
  await post(page, { type: 'docs-leads', leads: ['badge', 'button'] });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  const dlg = () => page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`), d = g('draw-dialog'); if (!d) return null; const seen = (n) => !!n?.checkVisibility(), b = d.getBoundingClientRect();
    return { title: document.getElementById(d.getAttribute('aria-labelledby')).textContent, rows: [...d.querySelectorAll('dl > div')].filter(seen).map((x) => `${x.children[0].textContent}: ${x.children[1].textContent}`), tick: seen(g('draw-keep')) ? g('draw-keep').getAttribute('aria-checked') : null, hint: seen(g('draw-keep')) ? document.getElementById(g('draw-keep').getAttribute('aria-describedby')).textContent : null,
      status: g('draw-status').textContent, buttons: [...d.querySelectorAll('.p3-bardlg-foot button')].map((x) => `${(x.querySelector('[data-p3="label-idle"]') ?? x).textContent}${x.getAttribute('aria-disabled') === 'true' ? ' off' : ''}`), focus: document.activeElement?.dataset.p3, fits: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && d.scrollWidth <= d.clientWidth }; });
  const open = async (picked, choice, row, due = null) => {
    await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: choice } });
    await answer(page, { guides: N, usage: N, specs: { ...N, choice: choice.choice, ...row }, cover: N });
    await post(page, { type: 'sheet-pick', pick: { picked } });
    await settle(page);
    await press(page, 'docs-pick-draw');
    return dlg();
  };
  const close = async () => { await page.keyboard.press('Escape'); await settle(page); };
  const V = 'First: Saves a version of this file.', got = {};
  got.mine = await open(MINE, SOME_ON, {}); await close();
  const back = await page.evaluate(() => [document.activeElement?.dataset.p3, !!document.querySelector('[data-p3="draw-dialog"]')]);
  ok(canon(back) === canon(['docs-pick-draw', false]), `#7131 dialog/back (${width}): Escape closes it, draws nothing, and gives the focus back (${JSON.stringify(back)})`);
  got.joins = await open(OURS, SOME_ON, {}); await close();
  got.kept = await open(OURS, ALL_ON, {}); await close();
  got.twin = await open({ ...OURS, twins: 2 }, SOME_ON, {}); await close();
  got.library = await open({ ...MINE, library: true, copy: true }, SOME_ON, {}); await close();
  got.none = await open(OURS, NONE_ON, { drawn: ['badge', 'tag', 'button'] });
  const rows = Object.fromEntries(Object.entries(got).map(([k, d]) => [k, [d.rows, d.tick]]));
  ok(canon(rows) === canon({
    mine: [['Where: On this page, to the right of everything.', V, 'Afterward: Update file can’t update it. Draw it again after a change.'], null],
    joins: [['Where: Under Button, on the page “↳ Button”.', V, 'Afterward: Button joins the list under Only some, and Update file keeps it up to date.'], null],
    kept: [['Where: Under Button, on the page “↳ Button”.', V, 'Afterward: Update file keeps it up to date.'], null],
    twin: [['Where: Under Button, on the page “↳ Button”.', V, 'Afterward: Update file won’t update it while two sets are named Button.'], null],
    library: [['Where: On this page, to the right of everything.', V, 'Afterward: Nothing in this file redraws it. Draw it again after a change.'], null],
    none: [['Where: Under Button, on the page “↳ Button”.', V], 'false'],
  }), `#7131 dialog/asks (${width}): it says where the sheet lands and what follows, and asks on None alone (${JSON.stringify(rows)})`);
  ok(Object.values(got).every((d) => d.fits && canon(d.buttons) === canon(['Cancel', 'Draw now'])) && got.none.title === 'Draw specs for Button' && got.none.focus === 'draw-keep' && got.mine.focus === 'draw-cancel', `#7131 dialog/opens (${width}): named for the component, in the window, with the focus in it (${JSON.stringify([got.none, got.mine.focus])})`);
  ok(got.none.hint === 'Off, the sheet stays as drawn. On, Specs changes to Only some, and Update file keeps it up to date, with the 2 drawn before.', `#7131 dialog/None (${width}): the tick says what it changes before it is ticked (${got.none.hint})`);
  // Off: the sheet alone. What is selected by now is another component.
  await post(page, { type: 'sheet-pick', pick: { picked: { ...MINE, id: '7:7', layer: '7:7' } } });
  await settle(page);
  await press(page, 'draw-go');
  await posted(page, 'draw-sheet', 1);
  let d = await dlg();
  ok(canon(sentOf(await read(page), 'draw-sheet')) === canon([{ type: 'draw-sheet', of: { layer: '2:1', id: '2:2' } }]) && d.title === 'Draw specs for Button', `#7131 dialog/its own (${width}): it draws the component it opened for, though another is selected, and None isn't touched (${JSON.stringify(sentOf(await read(page), 'draw-sheet'))})`);
  const DRAWING = 'Drawing the sheet…A large component can take a while. You can close this and carry on: Docs shows the result.';
  ok(canon([d.status, d.buttons, d.rows, d.focus]) === canon([DRAWING, ['Close', 'Draw now off'], [], 'draw-go']), `#7131 dialog/drawing (${width}): it says so, can be closed, and keeps the focus (${JSON.stringify(d)})`);
  // Closed while it draws (owner's approved drawing, round two): the draw goes on, and the block says so, whatever is selected and wherever the person has been.
  const block = () => page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`), at = (n) => { const b = n.getBoundingClientRect(), t = g('docs-specs').getBoundingClientRect(); return [b.x - t.x, b.y - t.y, b.width, b.height].map((x) => Math.round(x * 10) / 10); }, show = g('docs-pick-show'), name = g('docs-pick-name'), text = document.createRange(); text.selectNodeContents(name);
    return { name: name.textContent, line: g('docs-pick-line').textContent, go: [...g('docs-pick-draw').children].filter((n) => n.checkVisibility({ visibilityProperty: true })).map((n) => n.textContent).join(), show: show.checkVisibility(), size: JSON.stringify([at(g('docs-pick')), at(g('docs-pick-draw')), at(g('docs-sheet-unwritten'))]), clear: !show.checkVisibility() || show.getBoundingClientRect().left >= name.getBoundingClientRect().right - parseFloat(getComputedStyle(name).paddingRight) }; });
  const size = (await block()).size;
  await close();
  const shut = await block();
  await hooks.click(page.locator('[data-p3="rail-theme"]')); await settle(page);
  await hooks.click(page.locator('[data-p3="rail-documentation"]')); await settle(page);
  const back2 = await block();
  ok(!await page.locator('[data-p3="draw-dialog"]').count() && canon([shut.name, shut.line, shut.go, shut.show]) === canon(['Button', 'Its sheet is being drawn. You can carry on.', 'See progress', false]) && canon([back2.name, back2.go]) === canon(['Button', 'See progress']), `#7131 dialog/away (${width}): closed, the block says what is drawn, and still does after a visit to Theme (${JSON.stringify([shut, back2])})`);
  await press(page, 'docs-pick-draw');
  d = await dlg();
  ok(canon([d.title, d.status, d.buttons, sentOf(await read(page), 'draw-sheet').length]) === canon(['Draw specs for Button', DRAWING, ['Close', 'Draw now off'], 1]), `#7131 dialog/progress (${width}): the same button opens it again, and draws nothing twice (${JSON.stringify(d)})`);
  await close();
  await post(page, { type: 'component-update-result', ok: true, completed: true, sheet: '9:9', headline: '✓ drew 1 sheet', summary: 'x', lines: ['Drew a sheet for the selected component.', '1 section somebody wrote is on it as written.'] });
  await until(page, 'the result', () => document.querySelector('[data-p3="docs-pick-show"]')?.checkVisibility());
  await post(page, { type: 'sheet-pick', pick: { picked: MINE } });
  await settle(page);
  const drew = await block();
  ok(canon([drew.name, drew.line, drew.go, drew.show, drew.clear]) === canon(['Button', 'Its sheet is drawn.', 'See result', true, true]) && [shut, back2, drew].every((b) => b.size === size), `#7131 dialog/waits (${width}): the result waits on the block until it is seen, and nothing there has moved (${JSON.stringify([size, drew])})`);
  await press(page, 'docs-pick-draw');
  d = await dlg();
  ok(canon([d.status, d.buttons, d.focus, d.fits]) === canon(['Drawn under Button, on the page “↳ Button”.1 section somebody wrote is on it as written.', ['Show on canvas', 'Done'], 'draw-done', true]) && !await page.locator('.p3-toast').first().isVisible(), `#7131 dialog/result (${width}): where it is, and what the run noted, said once (${JSON.stringify(d)})`);
  await press(page, 'draw-show');
  await posted(page, 'select-layers', 1);
  await post(page, { type: 'layers-gone', ids: ['9:9'] });
  await settle(page);
  ok(canon(sentOf(await read(page), 'select-layers').at(-1)?.ids) === canon(['9:9']) && (await dlg()).status === 'The sheet is no longer in this file.', `#7131 dialog/shown (${width}): Show on canvas goes to the sheet, and one deleted since is said`);
  await press(page, 'draw-done');
  ok((await block()).name === 'Price tile' && await page.evaluate(() => document.activeElement?.dataset.p3) === 'docs-pick-draw' && sentOf(await read(page), 'doc-settings-save').length === 0, `#7131 dialog/done (${width}): the block is the selection's again, the focus is on its button, and the page saves no choice of its own`);
  // On, then: the one way None changes. And joining the list on Only some.
  await open(OURS, NONE_ON, {}); await press(page, 'draw-keep'); await press(page, 'draw-go'); await posted(page, 'draw-sheet', 2);
  await post(page, { type: 'component-update-result', ok: false, headline: '✗ no sheet drawn', summary: 'That component is no longer in this file.', lines: ['That component is no longer in this file.'] });
  await until(page, 'the refusal', () => !!document.querySelector('[data-p3="draw-done"]'));
  d = await dlg();
  ok(canon([d.status.trim(), d.buttons]) === canon(['no sheet drawn. That component is no longer in this file.', ['Done']]), `#7131 dialog/deleted (${width}): a component deleted since is said, with no sheet to show (${JSON.stringify(d)})`);
  await press(page, 'draw-done');
  await open(OURS, SOME_ON, {});
  // Somebody changes the choice while it is open: what it says follows, and so does what it asks for. (mutation: `tell` left out of the paint → this)
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: NONE_ON } }); await settle(page);
  const turned = await dlg();
  if (turned.tick) await press(page, 'draw-keep');
  await post(page, { type: 'doc-settings', settings: { panels: true, cover: true, styleGuide: null, specs: SOME_ON } }); await settle(page);
  const again = await dlg();
  ok(canon([turned.tick, turned.rows.length, again.tick, again.rows.at(-1)]) === canon(['false', 2, null, 'Afterward: Button joins the list under Only some, and Update file keeps it up to date.']), `#7131 dialog/follows (${width}): the choice changed while it is open, and what it says with it (${JSON.stringify([turned, again])})`);
  // Another run starts while it is open, and ends.
  await post(page, { type: 'agent-started', id: 's1', cmd: 'style-guide', busy: true }); await settle(page);
  const held = await dlg();
  await page.evaluate(() => HTMLElement.prototype.click.call(document.querySelector('[data-p3="draw-go"]')));
  const sent = sentOf(await read(page), 'draw-sheet').length;
  await post(page, { type: 'agent-finished', id: 's1', cmd: 'style-guide' }); await settle(page);
  const free = await dlg();
  ok(canon([held.status, held.buttons, sent, free.status, free.buttons]) === canon(['Another run is writing to this file. You can draw when it ends.', ['Cancel', 'Draw now off'], 2, '', ['Cancel', 'Draw now']]), `#7131 dialog/held (${width}): another run holds it, with the reason, until that run ends (${JSON.stringify([held, sent, free])})`);
  await press(page, 'draw-go'); await posted(page, 'draw-sheet', 3);
  ok(canon(sentOf(await read(page), 'draw-sheet').map((m) => m.of.join ?? null)) === canon([null, 'keep', 'list']), `#7131 dialog/joins (${width}): None stays unless ticked, and on Only some the component joins (${JSON.stringify(sentOf(await read(page), 'draw-sheet').map((m) => m.of.join))})`);
  // Show on canvas, on the block: the result goes once the sheet is in view, and not before. (mutations: let go by the press → `show/held` and
  // `show/gone`; `layers-shown` not read → `show/seen`)
  const ended = async (sheet) => { await close(); await post(page, { type: 'component-update-result', ok: true, completed: true, sheet, headline: '✓ drew 1 sheet', summary: 'x', lines: ['Drew a sheet for the selected component.'] }); await until(page, 'the result on the block', () => document.querySelector('[data-p3="docs-pick-show"]')?.checkVisibility()); };
  const asked = async () => sentOf(await read(page), 'select-layers').length, were = await asked();
  await ended('9:10');
  await post(page, { type: 'agent-started', id: 's2', cmd: 'style-guide', busy: true }); await settle(page);
  await page.evaluate(() => HTMLElement.prototype.click.call(document.querySelector('[data-p3="docs-pick-show"]'))); await settle(page);
  const wait = await block();
  ok(await asked() === were && wait.go === 'See result' && wait.show, `#7131 show/held (${width}): while another run holds the file it asks for nothing, and the result stays (${JSON.stringify(wait)})`);
  await post(page, { type: 'agent-finished', id: 's2', cmd: 'style-guide' }); await settle(page);
  await press(page, 'docs-pick-show'); await settle(page);
  const pressed = await block();
  await post(page, { type: 'layers-gone', ids: ['9:10'] }); await settle(page);
  const lost = await block();
  ok(await asked() === were + 1 && pressed.go === 'See result' && canon([lost.line, lost.go, lost.show]) === canon(['Its sheet was drawn, and is no longer in this file.', 'See result', false]) && lost.size === pressed.size, `#7131 show/gone (${width}): one deleted since is said, and the result stays until it is seen (${JSON.stringify([pressed, lost])})`);
  await press(page, 'docs-pick-draw'); await press(page, 'draw-done');
  await press(page, 'docs-pick-draw'); await press(page, 'draw-go'); await posted(page, 'draw-sheet', 4);
  await ended('9:11');
  await press(page, 'docs-pick-show'); await post(page, { type: 'layers-shown', ids: ['9:11'] }); await settle(page);
  const shown = await block();
  ok(shown.go === 'Draw specs now' && !shown.show && await page.evaluate(() => document.activeElement?.dataset.p3) === 'docs-pick-draw', `#7131 show/seen (${width}): in view, the result goes, and the focus is on the block's button (${JSON.stringify(shown)})`);
  ok(!errors.length, `#7131 dialog (${width}): no console error (${errors.join(' | ')})`);
  await page.close();
}));

// ── #4365: Draw sheet and the foot's Update file hold each other ──────────────────────────────────
// Two buttons on one page, each a write. MUTATIONS, each failing by name: a sheet left out of `ownWriteView` → `sheet/holds
// Update file`; `scopeLend.held` left out of `sheetHeld` → `sheet/held by an agent`; `sheetHeld` painted but not asked by the
// draw → `sheet/once`; the row's state read from `specsState` → `sheet/held by a run` and `sheet/a run's specs`.
console.log('\nDraw specs for the selected component, beside Update file (#4365)');
{
  const DUE = { guides: N, usage: N, specs: { ...N, choice: 'all', toDraw: ['badge'] }, cover: N };
  const { page, errors } = await openPage(1280, 820, { panels: false, cover: null, styleGuide: null, specs: { choice: 'all', list: [] } });
  await post(page, { type: 'docs-leads', leads: ['badge'] });
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  await answer(page, DUE);
  await post(page, { type: 'sheet-pick', pick: { picked: { layer: '5:1', id: '5:2', name: 'Badge', ours: true, library: false, drawn: false, lead: 'badge', page: 'Badge' } } });
  await settle(page);
  await press(page, 'docs-pick-draw');
  const at = () => page.evaluate(() => { const g = (r) => document.querySelector(`[data-p3="${r}"]`), b = g('draw-go'), go = g('docs-update'), res = g('draw-done') && g('draw-status');
    return { sheet: !b ? 'gone' : b.getAttribute('aria-busy') === 'true' ? 'busy' : b.getAttribute('aria-disabled') === 'true' ? 'off' : 'on', go: go.checkVisibility() ? (go.disabled ? 'off' : 'on') : 'gone', line: g('docs-foot-line').textContent, result: res ? res.textContent.trim() : null }; });
  /** Pressed as a stale paint would leave them: whatever the attributes say, the press reaches the control's own guard. */
  const force = async (hook) => { await page.evaluate((r) => { const b = document.querySelector(`[data-p3="${r}"]`); b.removeAttribute('aria-disabled'); b.disabled = false; HTMLElement.prototype.click.call(b); }, hook); await settle(page); };
  const drew = async () => sentOf(await read(page), 'draw-sheet').length;
  let s = await at();
  ok(canon(s) === canon({ sheet: 'on', go: 'on', line: '1 to draw: Specs. Saves a version first.', result: null }), `#4365 sheet/idle: both buttons are on, with no result (${JSON.stringify(s)})`);
  await press(page, 'draw-go');
  await posted(page, 'draw-sheet', 1);
  await settle(page);
  s = await at();
  ok(canon(s) === canon({ sheet: 'busy', go: 'off', line: 'Another run is writing to this file.', result: null }), `#4365 sheet/holds Update file: while a sheet draws the foot's button is off and says why (${JSON.stringify(s)})`);
  await force('draw-go');
  ok(await drew() === 1, `#4365 sheet/once: a second press while it draws posts nothing (${await drew()})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, sheet: '9:9', headline: '✓ drew 1 sheet', summary: 'Drew a sheet for the selected component.', lines: ['Drew a sheet for the selected component.'] });
  await until(page, "the sheet's result", () => !!document.querySelector('[data-p3="draw-done"]'));
  s = await at();
  const DREW = 'Drawn under Badge, on the page “Badge”.';
  ok(s.sheet === 'gone' && s.go === 'on' && s.result === DREW, `#4365 sheet/ends: its result is said in the dialog, and the foot's button is back (${JSON.stringify(s)})`);
  await press(page, 'draw-done');
  await press(page, 'docs-pick-draw');
  // Another write of the person's or an agent's holds it too, and so does every step of Update file.
  await post(page, { type: 'agent-started', id: 's1', cmd: 'style-guide', busy: true });
  await until(page, 'the sheet held', () => document.querySelector('[data-p3="draw-go"]')?.getAttribute('aria-disabled') === 'true');
  s = await at();
  await force('draw-go');
  ok(s.sheet === 'off' && await drew() === 1, `#4365 sheet/held by an agent: while an agent draws style guides it is off, and a press posts nothing (${JSON.stringify(s)}, ${await drew()})`);
  await post(page, { type: 'agent-finished', id: 's1', cmd: 'style-guide' });
  await until(page, 'the button back', () => document.querySelector('[data-p3="docs-update"]')?.disabled === false);
  await press(page, 'draw-cancel');
  await press(page, 'docs-update');
  await posted(page, 'file-sets-request', 1);
  await post(page, { type: 'style-guide-catalog', catalog: { ...CAT } });
  await post(page, { type: 'file-sets', present: ['badge'], setUp: true, queued: [], due: { badge: { state: 'current' } }, specs: ['badge'] });
  await posted(page, 'draw-specs', 1);
  await press(page, 'update-collapse');
  await settle(page);
  await press(page, 'docs-pick-draw');
  s = await at();
  await force('draw-go');
  ok(s.sheet === 'off' && s.go === 'gone' && await drew() === 1, `#4365 sheet/held by a run: while Update file draws the specs, Draw sheet is off, not drawing, and a press posts nothing (${JSON.stringify(s)}, ${await drew()})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ drew 1 specs sheet', summary: 'Drew 1 of 1.', lines: ['Drew 1 of 1.'] });
  await until(page, 'the run over', () => !!document.querySelector('[data-p3="docs-update"]')?.checkVisibility());
  s = await at();
  ok(s.sheet === 'on' && s.result === null, `#4365 sheet/a run's specs are not its result: the dialog can draw again, and shows none (${JSON.stringify(s)})`);
  // Declined by the host, which sends no verdict: its words are the result, and the hold ends.
  await press(page, 'draw-go');
  await posted(page, 'draw-sheet', 2);
  await post(page, { type: 'refused', code: 'busy', cmd: 'build-components', agent: false, held: 'apply-theme', message: 'Apply Theme is running.' });
  await until(page, 'the refusal said', () => document.querySelector('[data-p3="draw-done"]') && document.querySelector('[data-p3="draw-status"]')?.textContent.includes('not drawn'));
  s = await at();
  ok(s.sheet === 'gone' && s.result === 'not drawn. Apply Theme is running.', `#4365 sheet/refused: a sheet the host declines ends with its words (${JSON.stringify(s)})`);
  await press(page, 'draw-done');
  // History's "Run again" on that result draws the sheet, not Update file's specs. (mutation: `sheetLast` left out → this)
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await hooks.click(page.locator('[data-p3="update-tab-history"]'));
  await hooks.click(page.locator('[data-p3="activity-op"][data-op="specs"] [data-p3="op-head"]').first());
  await hooks.click(page.locator('[data-p3="activity-op"][data-op="specs"] [data-p3="op-again"]').first());
  await posted(page, 'draw-sheet', 3);
  const asked = sentOf(await read(page), 'draw-sheet').slice(-2).map((m) => canon(m.of));
  ok(asked[0] === asked[1] && asked.length === 2, `#7131 sheet/again: it asks for what was asked, the tick included (${JSON.stringify(asked)})`);
  ok(await drew() === 3 && sentOf(await read(page), 'draw-specs').length === 1, `#4365 sheet/again: Run again on a sheet's result draws the sheet, not the file's specs (${await drew()}, ${sentOf(await read(page), 'draw-specs').length})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── Q-DX2 A: the one button at the foot ───────────────────────────────────────────────────────────
// The file is typed here, with more due than Docs' own: its theme, Avatar and Button (each changed itself), and Link waiting in
// the add queue. Update file at the foot draws the usage sheets of Badge (behind) and Tag (none yet), the style guides and the
// cover, and writes nothing else. MUTATIONS, each failing by name: `DOCS_PICKS` no longer `cleared` (`state/update-file.ts`) →
// `Q-DX2 A run`; `waits` not taken off (`usageSheetsOf`) → `Q-DX2 A foot`; the run started before the check answers → `Q-DX2 A
// run`; the library's changes not looked at → `Q-DX2 A library`; the foot laid over the rows (`position: sticky` in the scroller) → `#6330`.
console.log('\nUpdate file at the foot of Docs (Q-DX2 A, #6330)');
const FOOT_DOCS = { guides: { ...N, choice: 'all', toDraw: ALL_KEYS }, usage: { choice: 'all', drawn: ['divider'], toDraw: ['tag'], stale: [{ id: 'badge', why: ['words'] }, { id: 'avatar', why: ['words'] }], waits: ['avatar'] }, specs: N, cover: { choice: 'all', drawn: [], toDraw: [], stale: [{ id: 'cover', why: ['version'] }] } };
const FOOT_FILE = { type: 'file-sets', present: ['badge', 'divider', 'avatar', 'tag', 'button'], setUp: true, queued: ['link'], unpaneled: ['tag'], panelLeads: 5, cover: 'stale',
  due: { badge: { state: 'due', reason: 'panel' }, avatar: { state: 'due', reason: 'definition' }, button: { state: 'due', reason: 'executor' }, divider: { state: 'current' }, tag: { state: 'current' } } };
const checked = (def, more = {}) => ({ def, hash: `h-${def}`, members: 4, update: 1, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: false, upToDate: false, ...more });
const foot = (page) => page.evaluate(() => { const at = (r) => document.querySelector(`[data-p3="${r}"]`), words = (r) => (at(r)?.checkVisibility() ? at(r).textContent : null), go = at('docs-update');
  return { line: words('docs-foot-line'), more: words('docs-foot-more'), go: go?.checkVisibility() ? (go.disabled ? 'off' : 'on') : null, stop: words('docs-stop') }; });
const openFoot = async (w, h, docs = FOOT_DOCS) => {
  const made = await openPage(w, h, { panels: true, cover: true, styleGuide: { choice: 'all', list: [], added: [] }, specs: { choice: 'none', list: [] } });
  await post(made.page, { type: 'docs-leads', leads: ['badge', 'divider', 'avatar', 'tag', 'button'] });
  await post(made.page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(made.page);
  await answer(made.page, docs);
  return made;
};
/** Press Update file at the foot and answer the file's reads, up to the check. */
const pressFoot = async (page, file = FOOT_FILE) => {
  const n = sentOf(await read(page), 'file-sets-request').length;
  await press(page, 'docs-update');
  await posted(page, 'file-sets-request', n + 1);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await post(page, file);
};
/** Answer a check as the host does, under its number: the last one asked, or the `nth`. The hash names it, `H1` for the first. */
const answerCheck = async (page, defs, more = {}, nth = 0) => {
  const all = sentOf(await read(page), 'update-check-request'), n = nth || all.length;
  await post(page, { type: 'update-check', seq: all[n - 1].seq, previewHash: `H${n}`, missing: [], refused: [], sets: defs.map((d) => (typeof d === 'string' ? checked(d) : d)), ...more });
  await settle(page); await settle(page);
};
const FAILED = { previewHash: '', error: 'the page could not be loaded' };
/** The row's checkbox in the Queue, wherever the row is drawn. */
const ticked = (page, id) => page.evaluate((x) => document.querySelector(`[data-p3="update-drawer"] [data-id="${x}"] [role="checkbox"]`)?.getAttribute('aria-checked') ?? null, id);
const flip = (page, id) => hooks.click(page.locator(`[data-p3="update-drawer"] [data-id="${id}"] [role="checkbox"]`));
const WRITE = /^(apply-theme|file-setup|update-sets|build-components|style-guide|draw-specs|doc-settings-save|add-queue)$/;
const wrote = async (page) => (await read(page)).sent.filter((m) => WRITE.test(m.type));
{
  const { page, errors } = await openFoot(1280, 820);
  let f = await foot(page);
  ok(canon(f) === canon({ line: '3 to update: Style guides, Usage, Cover. Saves a version first.', more: 'Usage for 1 component waits: the component is out of date too. Update it in Updates.', go: 'on', stop: null }),
    `Q-DX2 A foot: it names the outputs it draws, and says Avatar's sheet waits for Avatar (${JSON.stringify(f)})`);
  ok(await page.locator('[data-p3="docs-specs-draw"]').count() === 0, 'Q-DX2 A: Draw specs is gone');
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  const asked = sentOf(await read(page), 'file-sets-request').at(-1), check = sentOf(await read(page), 'update-check-request');
  ok(!asked.input && !check[0].input && canon([...check[0].defs].sort()) === canon(['badge', 'tag']), `Q-DX2 A scope: the file is measured against its own brand, and only Badge and Tag are checked (${JSON.stringify(check.map((m) => m.defs))})`);
  ok((await wrote(page)).length === 0 && await page.locator('[data-p3="update-drawer"]').isVisible(), `Q-DX2 A waits for the check: Updates is open, and nothing is written before the check answers (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  await answerCheck(page, ['badge', 'tag']);
  await posted(page, 'update-sets', 1);
  await settle(page);
  const w = await wrote(page);
  ok(w.length === 1 && canon([...w[0].defs].sort()) === canon(['badge', 'tag']) && w[0].handEdits === 'keep', `Q-DX2 A run: it starts by itself, with Badge and Tag, their hand edits kept, and writes no theme, no component and no queue (${JSON.stringify(w)})`);
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-p3="update-drawer"] .p3-upd-setname')].map((n) => n.textContent));
  ok(canon(rows) === canon(['Usage', 'Style guides', 'Cover']), `Q-DX2 A run: Updates lists the Docs rows it draws, and nothing held (${JSON.stringify(rows)})`);
  // (mutation: the due sets listed as Updates' own Queue lists them → this)
  // Folded to the rail, the page shows the run at its foot, with its Stop.
  await press(page, 'update-collapse');
  await settle(page);
  f = await foot(page);
  ok(f.go === null && f.stop !== null && /^Stop/.test(f.stop) && !!f.line, `Q-DX2 A busy: while the run goes the foot says what it is on, with Stop in the button's place (${JSON.stringify(f)})`);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ updated 2 sets', summary: 'Updated 2.', lines: ['Updated 2.'], sets: 2 });
  await posted(page, 'style-guide-catalog-request', 3);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await posted(page, 'style-guide', 1);
  await press(page, 'docs-stop');
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 7 tables', summary: '7 tables drawn' });
  await until(page, 'the run over', () => !!document.querySelector('[data-p3="docs-update"]')?.checkVisibility());
  ok((await wrote(page)).filter((m) => m.type === 'update-sets').length === 1, `Q-DX2 A stop: Stop at the foot ends the run after the step it is on, so the cover isn't drawn (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  // The run's own choice of rows ends with it: Updates lists the rest ticked as it always does.
  await post(page, FOOT_FILE);
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await settle(page);
  await post(page, { ...FOOT_FILE, present: [...FOOT_FILE.present] });
  await until(page, 'the Queue drawn', () => !!document.querySelector('[data-p3="update-tab-queue"]'));
  if (await page.locator('[data-p3="update-receipt-done"]').count()) await hooks.click(page.locator('[data-p3="update-receipt-done"]'));
  await until(page, 'Avatar listed', () => !!document.querySelector('[data-p3="update-due-row"][data-id="avatar"]'));
  const on = await page.evaluate(() => document.querySelector('[data-p3="update-due-row"][data-id="avatar"] [role="checkbox"]')?.getAttribute('aria-checked') ?? null);
  ok(on === 'true', `Q-DX2 A after: Updates' own list starts from its defaults again, Avatar ticked (${on})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // A change that reaches the files using the library is acknowledged on Updates' own button (#3711), so nothing starts by itself.
  const { page, errors } = await openFoot(1280, 820);
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  await answerCheck(page, [checked('badge', { changes: { count: 1, lines: ['Badge loses a size'], kinds: { breaks: 1, retired: 0, leaves: 0 } } }), 'tag']);
  ok((await wrote(page)).length === 0 && await page.locator('[data-p3="update-drawer"]').isVisible(), `Q-DX2 A library: with a library change to acknowledge, nothing is written (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  // A choice made on that list is the person's, as one made in Updates is; Docs' own ticks are not.
  // (mutation: `choose` leaving `held` as it was → this)
  await flip(page, 'cover');
  await settle(page);
  await page.keyboard.press('Escape');
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await until(page, 'the file asked for again', () => window.__sent.filter((m) => m.type === 'file-sets-request').length >= 2);
  await post(page, { ...FOOT_FILE, present: [...FOOT_FILE.present] });
  await until(page, 'the Queue drawn', () => !!document.querySelector('[data-p3="update-drawer"] [data-id="cover"]'));
  ok(canon([await ticked(page, 'cover'), await ticked(page, 'avatar')]) === canon(['false', 'true']), `Q-DX2 A library: Cover, unticked there, stays unticked in Updates, and Avatar is ticked as ever (${await ticked(page, 'cover')}, ${await ticked(page, 'avatar')})`);
  await page.close();
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
}
{
  // Closed before the check answers, it never starts. And with nothing due, or another write out, the button is off and says why.
  const { page, errors } = await openFoot(1280, 820);
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  await page.keyboard.press('Escape');
  await answerCheck(page, ['badge', 'tag']);
  ok((await wrote(page)).length === 0, `Q-DX2 A closed: Updates closed before the check answers starts nothing (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  // Nor once Updates is opened again, whose own check then answers. (mutation: `!open` left out of what ends it → this)
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 2);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await post(page, { ...FOOT_FILE });
  await posted(page, 'update-check-request', 2);
  await answerCheck(page, ['badge', 'avatar', 'button', 'tag']);
  ok((await wrote(page)).length === 0 && await ticked(page, 'avatar') === 'true', `Q-DX2 A closed: nor does it start once Updates is opened again, on its whole list (${JSON.stringify((await wrote(page)).map((m) => m.type))}, Avatar ${await ticked(page, 'avatar')})`);
  await page.keyboard.press('Escape');
  await answer(page, { guides: { ...N, choice: 'all', drawn: ALL_KEYS }, usage: { ...N, choice: 'all', drawn: ['badge'] }, specs: N, cover: N });
  let f = await foot(page);
  ok(f.line === 'Docs are up to date.' && f.go === 'off', `Q-DX2 A foot: nothing due, it says so and the button is off (${JSON.stringify(f)})`);
  await answer(page, FOOT_DOCS);
  await post(page, { type: 'agent-started', id: 'f1', cmd: 'build-components', busy: true });
  await until(page, 'the button off', () => document.querySelector('[data-p3="docs-update"]')?.disabled === true);
  f = await foot(page);
  ok(f.line === 'Another run is writing to this file.', `Q-DX2 A foot: while an agent writes it is off, and says why (${JSON.stringify(f)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // What a person chose in Updates outlives its closing (#6631), and is not Docs' to use: here Avatar left out, and an unused icon
  // ticked for removal. Docs' run neither removes the icon nor forgets either. (mutations: `retireFor` left as it was for Docs' run →
  // `Q-DX2 A held: a removal`; `held` not put back → `Q-DX2 A held: after`)
  const { page, errors } = await openFoot(1280, 820);
  const RETIRE = { offer: [{ id: '1:1', name: 'icon/plus' }], kept: [] };
  const answerAll = (...defs) => answerCheck(page, defs, { retire: RETIRE });
  const box = (row) => page.evaluate((r) => document.querySelector(`${r} [role="checkbox"]`)?.getAttribute('aria-checked') ?? null, row);
  const AVATAR = '[data-p3="update-group-components"] [data-id="avatar"]', ICONS = '[data-p3="update-group-icons"] [data-id="retire"]';
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, { ...FOOT_FILE, retired: 1 });
  await posted(page, 'update-check-request', 1);
  await answerAll('badge', 'avatar', 'button', 'tag');
  await until(page, 'the icon offer drawn', () => !!document.querySelector('[data-p3="update-group-icons"] [data-id="retire"] [role="checkbox"]'));
  await hooks.click(page.locator(`${ICONS} [role="checkbox"]`));
  await hooks.click(page.locator(`${AVATAR} [role="checkbox"]`));
  await settle(page);
  ok(canon([await box(ICONS), await box(AVATAR)]) === canon(['true', 'false']), 'Q-DX2 A held: premise: the icon is ticked and Avatar is not');
  await page.keyboard.press('Escape');
  await pressFoot(page, { ...FOOT_FILE, retired: 1 });
  await posted(page, 'update-check-request', 2);
  await settle(page); await settle(page);
  // (mutation: the answer held from before read as this check's → this)
  ok(sentOf(await read(page), 'update-sets').length === 0, 'Q-DX2 A own check: with an answer held from Updates, it still waits for its own');
  await answerAll('badge', 'tag');
  await posted(page, 'update-sets', 1);
  const sent = sentOf(await read(page), 'update-sets')[0];
  ok(!!sent && !sent.retire && sent.previewHash === 'H2' && canon([...sent.defs].sort()) === canon(['badge', 'tag']), `Q-DX2 A held: a removal ticked in Updates is not run from Docs (${JSON.stringify(sent)})`);
  await post(page, { type: 'component-update-result', ok: false, headline: '✗ update failed', summary: 'no', lines: ['no'] });
  await until(page, 'the run over', () => !document.querySelector('[data-p3="update-stop"]'));
  if (await page.locator('[data-p3="update-receipt-done"]').count()) await hooks.click(page.locator('[data-p3="update-receipt-done"]'));
  const n = sentOf(await read(page), 'update-check-request').length;
  await post(page, { ...FOOT_FILE, retired: 1 });
  await posted(page, 'update-check-request', n + 1);
  await answerAll('badge', 'avatar', 'button', 'tag');
  await until(page, 'the icon offer drawn again', () => !!document.querySelector('[data-p3="update-group-icons"] [data-id="retire"] [role="checkbox"]'));
  ok(canon([await box(ICONS), await box(AVATAR)]) === canon(['true', 'false']), `Q-DX2 A held: after Docs' run, Updates is as the person left it (icon ${await box(ICONS)}, Avatar ${await box(AVATAR)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // An earlier check that answers late is not the one Docs asked for. (mutation: the number not read, `main.ts` → this)
  const { page, errors } = await openFoot(1280, 820);
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', 1);
  await post(page, FOOT_FILE);
  await posted(page, 'update-check-request', 1);
  await page.keyboard.press('Escape');
  await pressFoot(page, { ...FOOT_FILE });
  await posted(page, 'update-check-request', 2);
  await answerCheck(page, ['badge', 'avatar', 'button', 'tag'], {}, 1);
  ok((await wrote(page)).length === 0, `Q-DX2 A late: an earlier check's answer starts nothing (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  await answerCheck(page, ['badge', 'tag']);
  await posted(page, 'update-sets', 1);
  ok(sentOf(await read(page), 'update-sets')[0]?.previewHash === 'H2', `Q-DX2 A late: its own then does, under its own hash (${sentOf(await read(page), 'update-sets')[0]?.previewHash})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // A check that failed starts nothing, and says so. Started by hand, the run lists what it draws and no usage sheet.
  // (mutations: `failed` not read → the first; `sheets` without `has('update')` → the second)
  const { page, errors } = await openFoot(1280, 820);
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  await answerCheck(page, [], FAILED);
  const said = await page.evaluate(() => document.querySelector('[data-p3="update-check-error"]')?.textContent ?? null);
  ok((await wrote(page)).length === 0 && said === 'Couldn’t check the sets: the page could not be loaded. Left out of this update: Badge and Usage. Close this and try again.', `Q-DX2 A failed check: nothing starts, and Updates says why (${JSON.stringify([(await wrote(page)).map((m) => m.type), said])})`);
  await press(page, 'update-go');
  await posted(page, 'style-guide-catalog-request', 3);
  const rows = await page.evaluate(() => [...document.querySelectorAll('[data-p3="update-drawer"] .p3-upd-setname')].map((n) => n.textContent));
  ok(sentOf(await read(page), 'update-sets').length === 0 && canon(rows) === canon(['Style guides', 'Cover']), `Q-DX2 A failed check: a run started by hand sends no usage sheet, and lists none (${JSON.stringify(rows)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // #6801: WHILE DOCS' RUN READS THE FILE it says so, and lists only what it will draw: no component, and nothing to tick.
  // The file below would draw every kind of row the Queue has. (mutation: the Queue drawn while the check is out → this)
  const WALK = { ...FOOT_FILE, setupIncomplete: ['_Label'], present: [...FOOT_FILE.present, 'link', 'select', 'icon', 'dialog'], queued: ['tabs', 'progress'], specs: ['divider'],
    due: { ...FOOT_FILE.due, link: { state: 'kept', held: { members: 2, changes: ['border'] } }, select: { state: 'off', by: 'designer' }, icon: { state: 'unrecorded' } } };
  const { page, errors } = await openFoot(1280, 820);
  const listed = () => page.evaluate(() => { const b = document.querySelector('[data-p3="update-body"]'), d = document.querySelector('[data-p3="update-drawer"]');
    return { title: b?.querySelector('.p3-upd-runtitle')?.textContent ?? null, rows: [...b.querySelectorAll('.p3-upd-qrow')].map((r) => `${r.querySelector('.p3-upd-setname')?.textContent}: ${r.querySelector('.p3-upd-setline')?.textContent ?? ''}`),
      boxes: b.querySelectorAll('[role="checkbox"]').length, buttons: [...d.querySelectorAll('button')].filter((n) => n.checkVisibility() && !n.disabled && !n.closest('[role="tablist"]')).map((n) => n.dataset.key) }; });
  const expected = { title: 'Reading this file…', rows: ['Style guides: 6 sheets', 'Usage: 2 components', 'Cover: '], boxes: 0, buttons: ['collapse', 'cancel'] };
  await press(page, 'docs-update');
  await posted(page, 'file-sets-request', 1);
  await settle(page);
  let at = await listed();
  ok(at.title === expected.title && at.boxes === 0 && canon(at.rows) === canon(expected.rows), `#6801 reading: before the file answers, it says it is reading and lists what Docs will draw (${JSON.stringify(at)})`);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await post(page, WALK);
  await posted(page, 'update-check-request', 1);
  await settle(page);
  at = await listed();
  ok(canon({ ...at, buttons: at.buttons.filter((k) => k !== 'close') }) === canon(expected), `#6801 checking: nor while the check is out, with no component listed and nothing to tick (${JSON.stringify(at)})`);
  await post(page, { type: 'update-check-progress', seq: sentOf(await read(page), 'update-check-request')[0].seq, done: 1, total: 2, next: 'tag', sets: [] });
  await until(page, 'the check counted', () => document.querySelector('[data-p3="update-docs-count"]')?.textContent === 'Checked 1 of 2 sets');
  ok(await page.evaluate(() => document.querySelector('[data-p3="update-docs-bar"]').value) === 1, '#6801 checking: the bar moves with the sets checked');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // What the checkbox over every row does, on the list a run that couldn't start leaves, is the person's own choice: every row
  // out stays out in Updates. (mutation: `held` not set by it → this)
  const { page, errors } = await openFoot(1280, 820);
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  await answerCheck(page, [], FAILED);
  const master = () => hooks.click(page.locator('[data-p3="update-body"] [data-key="master"]'));
  await master();
  await settle(page);
  if (await page.evaluate(() => document.querySelector('[data-p3="update-body"] [data-key="master"]')?.getAttribute('aria-checked') === 'true')) await master();
  await settle(page);
  await page.keyboard.press('Escape');
  const n = sentOf(await read(page), 'file-sets-request').length;
  await hooks.click(page.locator('[data-p3="update-file"]'));
  await posted(page, 'file-sets-request', n + 1);
  await post(page, { ...FOOT_FILE });
  await until(page, 'the Queue drawn', () => !!document.querySelector('[data-p3="update-drawer"] [data-id="cover"]'));
  const left = [await ticked(page, 'avatar'), await ticked(page, 'cover'), await ticked(page, 'guides')];
  ok(canon(left) === canon(['false', 'false', 'false']), `Q-DX2 A changed: every row unticked at once stays unticked in Updates (${JSON.stringify(left)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // Changed on the list a run that couldn't start by itself leaves, the list is the person's, and Update file sends what it shows.
  const { page, errors } = await openFoot(1280, 820);
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  const LIB = checked('badge', { changes: { count: 1, lines: ['Badge loses a size'], kinds: { breaks: 1, retired: 0, leaves: 0 } } });
  await answerCheck(page, [LIB, 'tag']);
  await flip(page, 'avatar');
  await posted(page, 'update-check-request', 2);
  await answerCheck(page, [LIB, 'avatar', 'button', 'tag']);
  ok((await wrote(page)).length === 0 && await ticked(page, 'avatar') === 'true', `Q-DX2 A changed: Avatar ticked there, nothing starts by itself (${JSON.stringify((await wrote(page)).map((m) => m.type))})`);
  await press(page, 'update-go');
  // Fewer sets than were checked (Button stays out), so the run checks them again first, as Updates does.
  await posted(page, 'update-check-request', 3);
  await answerCheck(page, [LIB, 'avatar', 'tag']);
  await posted(page, 'update-sets', 1);
  const sent = sentOf(await read(page), 'update-sets')[0];
  ok(canon([...(sent?.defs ?? [])].sort()) === canon(['avatar', 'badge', 'tag']) && sent.previewHash === 'H3', `Q-DX2 A changed: pressed, the run sends Avatar too, as listed (${JSON.stringify(sent)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // A file not set up: the button opens Updates as the top bar's does, with setup and Theme in its list, and nothing starts.
  // (mutation: `open` always for Docs' own run → this)
  const { page, errors } = await openFoot(1280, 820);
  await post(page, { type: 'style-guide-catalog', catalog: { ...CAT, tables: [], setUp: false } });
  await until(page, 'the foot redrawn', () => document.querySelector('[data-p3="docs-foot-line"]')?.textContent === 'Opens Updates, which sets this file up first.');
  await pressFoot(page, { type: 'file-sets', present: [], setUp: false, queued: ['link'], due: {} });
  await until(page, 'the Queue drawn', () => !!document.querySelector('[data-p3="update-go"]'));
  await settle(page); await settle(page);
  const q = await page.evaluate(() => ({ go: document.querySelector('[data-p3="update-go"]').textContent, setup: !!document.querySelector('[data-p3="update-row-setup"]'), add: !!document.querySelector('[data-p3="update-add-row"][data-id="link"]') }));
  ok((await wrote(page)).length === 0 && q.setup && q.add, `Q-DX2 A not set up: Updates opens on its whole list, Set up file first, and waits for its own button (${JSON.stringify(q)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
// #6330: the rows scroll over the foot's top edge and no further, so a control that takes focus is never under it, both ways through the page, with
// every list and the options open. ACTUAL is the boxes after real Tab presses; the premise is that the foot holds the window's foot while the rows run past it.
for (const [w, h] of [[380, 700], [380, 520], [1280, 700]]) {
  const { page } = await openFoot(w, h);
  await press(page, 'docs-guides-options');
  await press(page, 'docs-usage-choice-chosen');
  await settle(page);
  const pinned = await page.evaluate(() => { const b = document.querySelector('[data-p3="docs-foot"]').getBoundingClientRect(); return Math.round(b.bottom) <= innerHeight && document.querySelector('[data-p3="documentation"]').getBoundingClientRect().bottom > innerHeight; });
  const covered = [];
  let seen = 0;
  for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 45; i++) {
    await page.keyboard.press(key);
    const r = await page.evaluate(() => {
      const e = document.activeElement, bar = document.querySelector('[data-p3="docs-foot"]');
      if (!e?.closest('[data-p3="documentation"]')) return null;
      const a = bar.getBoundingClientRect(), b = e.getBoundingClientRect();
      return { hook: e.dataset.p3, over: Math.round(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) };
    });
    if (r) { seen++; if (r.over > 0) covered.push(`${key} ${r.hook} by ${r.over}px`); }
  }
  ok(pinned && seen >= 20 && covered.length === 0, `#6330 at ${w} × ${h}: Tab, both ways, leaves no control under the foot (${seen} read, the page runs under it: ${pinned}; covered: ${covered.join(', ') || 'none'})`);
  await page.close();
}

// ── Q-DX3 A: the recommended docs, offered in a file with none ──────────────────────────────────────
// MUTATIONS, each failing by name: the offer read from the record alone (`offersRecommended` without the state) → `Q-DX3 A
// drawn`; read from the state alone → `Q-DX3 A chosen`; `specs` sent with the press → `Q-DX3 A press`; no hand-on of focus →
// `Q-DX3 A focus`; the card drawn before the state answers → `Q-DX3 A before`.
console.log('\nAdd recommended docs, in a file with no docs (#4882, Q-DX3 A)');
const NO_DOCS = { panels: false, cover: false, styleGuide: null, specs: { choice: 'none', list: [] } };
const EMPTY = { guides: N, usage: N, specs: N, cover: N };
const offered = (page) => page.evaluate(() => { const c = document.querySelector('[data-p3="docs-offer"]'); return c?.checkVisibility() ? [...c.children].map((n) => n.textContent) : null; });
const OFFER = ['No docs in this file yet', 'Style guides and usage for every component, and a cover. Specs stay off until you choose components.', 'Add recommended docs'];
const focused = (page) => page.evaluate(() => document.activeElement?.dataset?.p3 ?? null);
const openOffer = async (record = NO_DOCS, state = EMPTY, cat = CAT, w = 1280, h = 820) => {
  const made = await openPage(w, h, record);
  await post(made.page, { type: 'docs-leads', leads: ['badge', 'divider', 'tag'] });
  await post(made.page, { type: 'style-guide-catalog', catalog: cat });
  await settle(made.page);
  if (state) await answer(made.page, state);
  return made;
};
{
  const { page, errors } = await openOffer(NO_DOCS, null);
  ok(await offered(page) === null, `Q-DX3 A before: nothing is offered until the file's state is read (${JSON.stringify(await offered(page))})`);
  await answer(page, EMPTY);
  ok(canon(await offered(page)) === canon(OFFER), `Q-DX3 A new: a file with no docs is offered the recommended ones (${JSON.stringify(await offered(page))})`);
  ok(sentOf(await read(page), 'doc-settings-save').length === 0, 'Q-DX3 A: offering saves nothing');
  await answering(page);
  await page.evaluate(() => document.querySelector('[data-p3="docs-offer-add"]').focus());
  await page.keyboard.press('Enter');
  await posted(page, 'doc-settings-save', 1);
  await settle(page);
  let st = await read(page);
  const sent = sentOf(st, 'doc-settings-save');
  // Typed here: All style guides, All usage and the cover, and no word of specs.
  ok(sent.length === 1 && sent[0].add === 'new' && canon(sent[0].settings) === canon({ panels: true, cover: true, usage: { choice: 'all', list: [] },
    styleGuide: { choice: 'all', list: [], added: [], opt: DEFAULT_OPT, tables: null, view: null } }), `Q-DX3 A press: one save, of All style guides, All usage and the cover, with specs left as the file has them (${JSON.stringify(sent)})`);
  ok(st.sent.filter((m) => WRITE.test(m.type)).length === 1, `Q-DX3 A press: it draws nothing and writes nothing else (${JSON.stringify(st.sent.map((m) => m.type))})`);
  ok(await offered(page) === null && canon(st.rows.guides.choice) === canon(['None', 'All*', 'Chosen']) && canon(st.rows.usage.choice) === canon(['None', 'All*', 'Chosen']) && canon(st.rows.specs.choice) === canon(['None, and drawn sheets stay*', 'All, and Prism3 ones added later', 'Only some']),
    `Q-DX3 A press: the offer goes, and the rows read All, All and None (${JSON.stringify([st.rows.guides.choice, st.rows.usage.choice, st.rows.specs.choice])})`);
  ok(await focused(page) === 'docs-foot-line', `Q-DX3 A focus: while the file is read again, focus waits on the foot's line (${await focused(page)})`);
  await answer(page, { guides: { ...N, choice: 'all', toDraw: ALL_KEYS }, usage: { ...N, choice: 'all', toDraw: ['tag'] }, specs: N, cover: { ...N, choice: 'all', toDraw: ['cover'] } });
  const f = await foot(page);
  ok(await focused(page) === 'docs-update' && f.go === 'on' && f.line === '3 to draw: Style guides, Usage, Cover. Saves a version first.', `Q-DX3 A focus: then it is on Update file, the second press (${await focused(page)}, ${JSON.stringify(f)})`);
  // Every row back to None, with nothing drawn: a file with no docs again.
  await press(page, 'docs-guides-choice-none');
  await press(page, 'docs-usage-choice-none');
  ok(await offered(page) === null, 'Q-DX3 A back: with the cover still added, nothing is offered');
  await press(page, 'docs-cover-choice-none');
  await posted(page, 'doc-settings-save', 4);
  await answer(page, EMPTY);
  ok(canon(await offered(page)) === canon(OFFER), `Q-DX3 A back: every row set back, the offer returns (${JSON.stringify(await offered(page))})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // Any choice, or anything drawn, keeps the file as it is: no offer.
  const drawn = { ...CAT, tables: CAT.tables.map((t, i) => (i === 0 ? { ...t, drawn: 'current' } : t)) };
  for (const [name, record, state, cat] of [
    ['one row chosen: Usage', { ...NO_DOCS, panels: true, usage: { choice: 'chosen', list: ['tag'] } }, { ...EMPTY, usage: { ...N, choice: 'chosen', toDraw: ['tag'] } }, CAT],
    ['one row chosen: Specs', { ...NO_DOCS, specs: { choice: 'chosen', list: [] } }, EMPTY, CAT],
    ['one row chosen: Style guides', { ...NO_DOCS, styleGuide: { choice: 'chosen', list: [], added: [] } }, EMPTY, CAT],
    ['the cover added', { ...NO_DOCS, cover: true }, EMPTY, CAT],
    ['a usage sheet drawn under None', NO_DOCS, { ...EMPTY, usage: { ...N, drawn: ['tag'] } }, CAT],
    ['a spec drawn under None', NO_DOCS, { ...EMPTY, specs: { ...N, drawn: ['tag'] } }, CAT],
    ['a cover on its page', NO_DOCS, { ...EMPTY, cover: { ...N, drawn: ['cover'] } }, CAT],
    ['a table from before the choice', NO_DOCS, { ...EMPTY, guides: { ...N, drawn: [ALL_KEYS[0]] } }, drawn],
  ]) {
    const { page } = await openOffer(record, state, cat);
    const kind = /drawn|cover on|table from/.test(name) ? 'drawn' : 'chosen';
    ok(await offered(page) === null, `Q-DX3 A ${kind}: ${name}: no offer`);
    ok(sentOf(await read(page), 'doc-settings-save').length === 0, `Q-DX3 A ${kind}: ${name}: and nothing is saved`);
    await page.close();
  }
}
{
  // A file not set up is offered too: the choices are kept, and the first Update file draws them.
  const { page, errors } = await openOffer(NO_DOCS, EMPTY, { ...CAT, tables: [], setUp: false });
  ok(canon(await offered(page)) === canon(OFFER), `Q-DX3 A not set up: offered (${JSON.stringify(await offered(page))})`);
  await answering(page);
  await press(page, 'docs-offer-add');
  await posted(page, 'doc-settings-save', 1);
  await settle(page);
  ok(await offered(page) === null && await focused(page) === 'docs-update' && (await foot(page)).line === 'Opens Updates, which sets this file up first.',
    `Q-DX3 A not set up: the offer goes, and focus is on Update file, which opens Updates (${await focused(page)}, ${JSON.stringify(await foot(page))})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
// #6330 with the offer on the page: Tab, both ways, never leaves a control under the foot, the offer's button included.
for (const [w, h] of [[380, 520], [760, 700]]) {
  const { page } = await openOffer(NO_DOCS, EMPTY, CAT, w, h);
  const covered = [], reached = new Set();
  for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 30; i++) {
    await page.keyboard.press(key);
    const r = await page.evaluate(() => {
      const e = document.activeElement, bar = document.querySelector('[data-p3="docs-foot"]');
      if (!e?.closest('[data-p3="documentation"]')) return null;
      const a = bar.getBoundingClientRect(), b = e.getBoundingClientRect();
      return { hook: e.dataset.p3, over: Math.round(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), wide: b.right > innerWidth };
    });
    if (r) { reached.add(r.hook); if (r.over > 0 || r.wide) covered.push(`${key} ${r.hook} by ${r.over}px`); }
  }
  ok(reached.has('docs-offer-add') && covered.length === 0, `#6330 with the offer at ${w} × ${h}: Tab reaches its button, and no control is under the foot or past the edge (covered: ${covered.join(', ') || 'none'})`);
  await page.close();
}
{
  // A file that only uses the library opens on the library home, so Docs, and the offer with it, is not on screen.
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  await hooks.watch(page);
  await page.goto(`${ORIGIN}/`, { waitUntil: 'load' });
  await hooks.need(page, '[data-p3="frame"]');
  await post(page, { type: 'restore-input-library', library: { name: 'Harbor', versions: ['1.0.0'], instances: 3, bindings: 12, styles: 0 } });
  await until(page, 'the library home', () => document.querySelector('[data-p3="frame"]').dataset.layout === 'home');
  await page.evaluate(() => document.querySelector('[data-p3="rail-documentation"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await settle(page);
  ok(await page.locator('[data-p3="documentation"]').count() === 0 && await offered(page) === null, `Q-DX3 A library: a file that only uses the library has no Docs page to offer from`);
  await page.close();
}

// ── #6801 and Q-DX7 A: what Docs' run says while it draws, and after it ends short ────────────────────────────────────
console.log('\nwhat a Docs run says while it draws, and after it ends short (#6801, Q-DX7 A)');
const runNow = (page) => page.evaluate(() => { const d = document.querySelector('[data-p3="update-drawer"]'), t = (s) => d.querySelector(s)?.textContent ?? null;
  return { rows: [...d.querySelectorAll('[data-p3="update-run-row"]')].map((r) => `${r.querySelector('.p3-upd-setname').textContent}: ${r.querySelector('[data-p3="update-run-state"]')?.textContent}`),
    bar: d.querySelector('[data-p3="update-run-bar"]')?.value ?? null, line: t('[data-p3="update-run-line"]'), stop: t('[data-p3="update-stop"]'), all: d.textContent }; });
const receiptNow = (page) => page.evaluate(() => { const d = document.querySelector('[data-p3="update-drawer"]'), t = (s) => d.querySelector(s)?.textContent ?? null;
  return { verdict: t('[data-p3="update-receipt-verdict"]'), sub: t('[data-p3="update-receipt-sub"]'),
    rows: [...d.querySelectorAll('[data-p3="update-receipt-row"]')].map((r) => `${r.querySelector('.p3-upd-setname').textContent}: ${r.querySelector('[data-p3="update-receipt-word"]').textContent}${r.querySelector('[data-p3="update-receipt-why"]') ? ` | ${r.querySelector('[data-p3="update-receipt-why"]').textContent}` : ''}`),
    retry: !!d.querySelector('[data-p3="update-receipt-retry"]'), all: d.textContent }; });
const startDocs = async (page) => {
  await pressFoot(page);
  await posted(page, 'update-check-request', 1);
  await answerCheck(page, ['badge', 'tag']);
  await posted(page, 'update-sets', 1);
  await settle(page);
};
const USAGE_DONE = { type: 'component-update-result', ok: true, completed: true, headline: '✓ usage drawn for 2 components', summary: 'Drawn.', lines: ['Drawn.'], sets: 2, usage: 2 };
const toGuides = async (page, result = USAGE_DONE) => {
  await post(page, result);
  await posted(page, 'style-guide-catalog-request', 3);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await posted(page, 'style-guide', 1);
  await settle(page);
};
const toCover = async (page) => {
  await posted(page, 'update-check-request', 2);
  await answerCheck(page, []);
  await posted(page, 'update-sets', 2);
};
{
  const { page, errors } = await openFoot(1280, 820);
  await startDocs(page);
  let r = await runNow(page);
  ok(canon(r.rows) === canon(['Usage: Drawing', 'Style guides: Waiting', 'Cover: Waiting']) && !/Updating component/.test(r.all), `#6801 rows: the row being drawn says so, and nothing says components are updated (${JSON.stringify(r.rows)})`);
  await post(page, { type: 'run-progress', run: 'update', phase: 'finish', item: null, done: 0, total: 0 });
  await post(page, { type: 'run-progress', run: 'update', phase: 'draw', item: 'tag', done: 1, total: 2 });
  await settle(page);
  r = await runNow(page);
  ok(canon(r.rows) === canon(['Usage: Drawing 2 of 2', 'Style guides: Waiting', 'Cover: Waiting']) && r.bar === 0.5 && r.stop === 'Stop after Usage' && !/Finishing the update/.test(r.all), `#6801 progress: usage says which sheet it is on, and the bar moves (${JSON.stringify({ rows: r.rows, bar: r.bar, stop: r.stop })})`);
  await press(page, 'update-collapse');
  await settle(page);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.p3-docs .p3-docs-line')].map((l) => l.textContent));
  ok(rows.includes('Drawing 2 of 2') && rows.filter((x) => x === 'Waiting').length === 2, `#6801 Docs rows: Docs says it on each row too (${JSON.stringify(rows)})`);
  await press(page, 'rail-expand').catch(() => {});
  await toGuides(page);
  await post(page, { type: 'style-guide-progress', done: 2, total: 6, tableMs: 10 });
  await settle(page);
  if (!await page.locator('[data-p3="update-drawer"]').isVisible()) await hooks.click(page.locator('[data-p3="update-file"]'));
  r = await runNow(page);
  ok(canon(r.rows) === canon(['Usage: Done', 'Style guides: Drawing 3 of 6', 'Cover: Waiting']) && r.bar > 1.3 && r.bar < 1.4, `#6801 progress: the style guides count their tables, and the bar with them (${JSON.stringify({ rows: r.rows, bar: r.bar })})`);
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 6 tables', summary: '6 tables drawn' });
  await toCover(page);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ Cover drawn', summary: 'Cover.', lines: ['Cover.'], sets: 0 });
  await until(page, 'the receipt', () => !!document.querySelector('[data-p3="update-receipt"]'));
  const rc = await receiptNow(page);
  ok(rc.verdict === 'Docs drawn' && !/sets? updated|File updated/.test(rc.all) && /^3 drawn, 0 failed, 0 not run/.test(rc.sub) && !rc.retry, `#6801 result: it says Docs were drawn, not that sets were updated (${JSON.stringify({ verdict: rc.verdict, sub: rc.sub })})`);
  const runs = sentOf(await read(page), 'update-run').filter((m) => m.on);
  ok(runs.length === 1 && runs[0].docs === true && canon(runs[0].steps) === canon(['update', 'guides', 'cover']), `#6801 one version: the run tells the host its parts, and that it is Docs' (${JSON.stringify(runs)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // THE STYLE GUIDES FAIL: the row says why and what stayed, the counts keep drawn, failed and not run apart, and Try again.
  const { page, errors } = await openFoot(1280, 820);
  await startDocs(page);
  await toGuides(page);
  await post(page, { type: 'style-guide-result', ok: false, headline: '✗ style guide failed', summary: 'style guide failed: the page Semantic tokens is locked' });
  await until(page, 'the receipt', () => !!document.querySelector('[data-p3="update-receipt"]'));
  const AFTER = { ...FOOT_DOCS, guides: { ...N, choice: 'all', drawn: ALL_KEYS.slice(0, 2), toDraw: ALL_KEYS.slice(2) }, usage: { ...N, choice: 'all', drawn: ['badge', 'tag', 'divider'] } };
  await answer(page, AFTER);
  let rc = await receiptNow(page);
  const why = 'Couldn’t draw 5 of 6 sheets: the page Semantic tokens is locked. The one drawn stays.';
  ok(/^1 drawn, 1 failed, 1 not run/.test(rc.sub) && rc.rows.includes(`Style guides: Failed | ${why}`) && rc.rows.includes('Cover: Not run | Not run: the last run stopped at Style guides.') && rc.retry,
    `Q-DX7 A result: the failed row says why and what stayed, and counts keep drawn, failed and not run apart (${JSON.stringify({ sub: rc.sub, rows: rc.rows, retry: rc.retry })})`);
  await press(page, 'update-collapse').catch(() => {});
  await page.keyboard.press('Escape');
  await settle(page);
  await answer(page, AFTER);
  const docs = await page.evaluate(() => ({ guides: [...document.querySelectorAll('[data-p3="docs-guides-state"] li')].map((l) => l.textContent), cover: [...document.querySelectorAll('[data-p3="docs-cover-state"] li')].map((l) => l.textContent),
    foot: document.querySelector('[data-p3="docs-foot-line"]').textContent, retry: document.querySelector('[data-p3="docs-guides-retry"]')?.getAttribute('aria-label') ?? null }));
  ok(docs.guides[0] === `${why}Try again` && docs.cover[0] === 'Not run: the last run stopped at Style guides.Try again' && docs.foot === 'Stopped at Style guides: 1 drawn, 1 failed, 1 not run.' && docs.retry === 'Try again: Style guides',
    `Q-DX7 A rows: Docs says the same on the rows, and at its foot (${JSON.stringify(docs)})`);
  const n = sentOf(await read(page), 'file-sets-request').length;
  await press(page, 'docs-guides-retry');
  await posted(page, 'file-sets-request', n + 1);
  ok(await page.locator('[data-p3="update-drawer"]').isVisible(), 'Q-DX7 A retry: Try again starts Docs’ run again');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // ONE SHEET OF TWO NOT DRAWN (review of #6816): the host's verdict is a warning that goes on, and the result says so: never
  // "Docs drawn", the usage row Failed with its reason, counted as failed, and Try again, which waits while another write runs.
  const { page, errors } = await openFoot(1280, 820);
  await startDocs(page);
  await toGuides(page, { type: 'component-update-result', ok: false, completed: true, headline: '⚠ 1 to draw', summary: 'badge: 1 usage sheet to draw.', lines: ['badge: 1 usage sheet to draw.'], sets: 2, usage: 1, missed: ['usage'] });
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 6 tables', summary: '6 tables drawn' });
  await toCover(page);
  await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ Cover drawn', summary: 'Cover.', lines: ['Cover.'], sets: 0 });
  await until(page, 'the receipt', () => !!document.querySelector('[data-p3="update-receipt"]'));
  const AFTER = { ...FOOT_DOCS, guides: { ...N, choice: 'all', drawn: ALL_KEYS }, usage: { ...N, choice: 'all', drawn: ['tag', 'divider'], toDraw: ['badge'], failed: [{ id: 'badge', reason: '"Notes" is in the way' }] }, cover: { ...N, choice: 'all', drawn: ['cover'] } };
  await answer(page, AFTER);
  const rc = await receiptNow(page);
  const why = 'Couldn’t draw 1 of 3 components: "Notes" is in the way. The 2 drawn stay.';
  ok(rc.verdict === 'Some docs weren’t drawn' && /^2 drawn, 1 failed, 0 not run/.test(rc.sub) && rc.rows.includes(`Usage: Failed | ${why}`) && rc.retry && !/sets? updated/.test(rc.all),
    `#6801 missed: a sheet not drawn fails its row and the result (${JSON.stringify({ verdict: rc.verdict, sub: rc.sub, rows: rc.rows, retry: rc.retry })})`);
  await page.keyboard.press('Escape');
  await settle(page);
  await answer(page, AFTER);
  const at = () => page.evaluate(() => ({ foot: document.querySelector('[data-p3="docs-foot-line"]').textContent, row: document.querySelector('[data-p3="docs-usage-retry"]')?.disabled ?? null }));
  let d = await at();
  ok(d.foot === 'Last run: 2 drawn, 1 failed, 0 not run.' && d.row === false, `#6801 missed foot: the run went on, so it didn't stop at any row (${JSON.stringify(d)})`);
  await post(page, { type: 'agent-started', id: 'm1', cmd: 'build-components', busy: true });
  await until(page, 'the button off', () => document.querySelector('[data-p3="docs-update"]')?.disabled === true);
  d = await at();
  ok(d.row === true, `#4882 retry busy: a row's Try again is off while another write holds the file (${JSON.stringify(d)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}
{
  // STOPPED BY THE PERSON: the rows it never ran say so, and the receipt's Try again starts the run again from there.
  const { page, errors } = await openFoot(1280, 820);
  await startDocs(page);
  await toGuides(page);
  await press(page, 'update-stop');
  await post(page, { type: 'style-guide-result', ok: true, headline: '✓ style guide: 6 tables', summary: '6 tables drawn' });
  await until(page, 'the receipt', () => !!document.querySelector('[data-p3="update-receipt"]'));
  await answer(page, { guides: { ...N, choice: 'all', drawn: ALL_KEYS }, usage: { ...N, choice: 'all', drawn: ['badge'] }, specs: N, cover: FOOT_DOCS.cover });
  const rc = await receiptNow(page);
  ok(/^2 drawn, 0 failed, 1 not run/.test(rc.sub) && rc.rows.includes('Cover: Not run | Not run: you stopped the last run.') && rc.retry, `Q-DX7 A stopped: the row not run says the run was stopped (${JSON.stringify({ sub: rc.sub, rows: rc.rows })})`);
  const n = sentOf(await read(page), 'file-sets-request').length;
  await press(page, 'update-receipt-retry');
  await posted(page, 'file-sets-request', n + 1);
  await until(page, 'the reading view', () => !!document.querySelector('[data-p3="update-docs-reading"]'));
  ok(true, 'Q-DX7 A retry: from the receipt it reads the file for Docs’ run again');
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── 380, and forced colors ────────────────────────────────────────────────────────────────────────
console.log('\nat 380, and in forced colors');
{
  const { page, errors } = await openPage(380, 620);
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await ready(page);
  await answer(page, { guides: N, usage: { ...N, choice: 'all', stale: [{ id: 'badge', why: ['look'] }], drawn: ['tag'] }, specs: N, cover: N });
  const at = await page.evaluate(() => {
    const p = document.querySelector('[data-p3="documentation"]').getBoundingClientRect();
    const tops = (r) => new Set([...[...document.querySelectorAll('.p3-docs *')].find((n) => n.dataset.p3 === r).querySelectorAll('[role="radio"]')].map((b) => Math.round(b.getBoundingClientRect().top))).size;
    return { wide: [...document.querySelectorAll('[data-p3="documentation"] *')].filter((n) => n.checkVisibility() && n.getBoundingClientRect().right > p.right + 0.5).length, rows: ['docs-guides-choice', 'docs-usage-choice', 'docs-specs-choice'].map(tops),
      small: [...document.querySelectorAll('[data-p3="documentation"] button')].filter((b) => b.checkVisibility() && Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height) < 24).length };
  });
  ok(canon(at) === canon({ wide: 0, rows: [1, 1, 3], small: 0 }), `at 380 nothing runs past the page, each choice is one row, specs' a line each, and every button is at least 24px (${JSON.stringify(at)})`);
  await post(page, { type: 'doc-settings', settings: { ...RECORD, specs: { choice: 'none', list: [] } } });
  await settle(page);
  await page.emulateMedia({ forcedColors: 'active' });
  const forced = await page.evaluate(() => { const on = document.querySelector('[data-p3="docs-usage-choice-all"]'), off = document.querySelector('[data-p3="docs-usage-choice-none"]'), look = (n) => { const c = getComputedStyle(n); return [c.backgroundColor, c.borderTopColor, c.color].join(); };
    const page = getComputedStyle(document.body).backgroundColor, picked = [...document.querySelectorAll('.p3-pickline-dot')].map((d) => getComputedStyle(d, '::after')).filter((d) => d.content !== 'none' && d.backgroundColor !== page).length;
    return { told: look(on) !== look(off), picked, marks: [...document.querySelectorAll('.p3-docs-line svg')].every((s) => s.getBoundingClientRect().width > 0) }; });
  ok(forced.told && forced.marks && forced.picked === 1, `in forced colors the picked choice still differs from the others, and each line keeps its mark (${JSON.stringify(forced)})`);
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

// ── #6865: unbound specimens fail no row and stop none ────────────────────────────────────────────
// The sheets are drawn and six specimens are unbound, for fonts the machine lacks. The host's answer is typed here as it
// posts it. MUTATIONS, each failing by name: the step ended without `warn` (`endStep`, `main.ts`) → `#6865 goes on`; the row's
// tone not read off `noted` → `#6865 receipt`; `noted` left out of `docsEnded` → `#6865 row and foot`.
console.log('\nSheets drawn with specimens unbound (#6865)');
{
  const WHY = 'The sheets are drawn, but 6 specimens aren’t bound to their tokens because Figma can’t load Brand Bold';
  const DOCS = { guides: { ...N, choice: 'all', toDraw: ALL_KEYS }, usage: N, specs: { ...N, choice: 'all', toDraw: ['badge'] }, cover: N };
  const { page, errors } = await openFoot(1280, 820, DOCS);
  await post(page, { type: 'doc-settings', settings: { panels: false, cover: null, styleGuide: { choice: 'all', list: [], added: [] }, specs: { choice: 'all', list: [] } } });
  await pressFoot(page, { type: 'file-sets', present: ['badge'], setUp: true, queued: [], due: { badge: { state: 'current' } }, specs: ['badge'] });
  await posted(page, 'style-guide-catalog-request', 1).catch(() => {});
  await post(page, { type: 'style-guide-catalog', catalog: CAT });
  await posted(page, 'style-guide', 1);
  await post(page, { type: 'style-guide-result', ok: false, headline: '⚠ 6 specimens unbound', summary: `${WHY}. 4 tables created`, lines: [WHY, '4 tables created'], short: WHY });
  const went = await posted(page, 'draw-specs', 1);
  ok(went, '#6865 goes on: after sheets drawn with specimens unbound, the run draws the specs');
  if (went) {
    await post(page, { type: 'component-update-result', ok: true, completed: true, headline: '✓ drew 1 specs sheet', summary: 'Drew 1 of 1.', lines: ['Drew 1 of 1.'] });
    await until(page, 'the run over', () => !!document.querySelector('[data-p3="docs-update"]')?.checkVisibility());
    await answer(page, { guides: { ...N, choice: 'all', drawn: ALL_KEYS }, usage: N, specs: { ...N, choice: 'all', drawn: ['badge'] }, cover: N });
    const rows = await page.evaluate(() => ({ foot: document.querySelector('[data-p3="docs-foot-line"]').textContent, docs: document.querySelector('[data-p3="documentation"]').textContent }));
    ok(rows.foot === 'Docs are up to date.' && rows.docs.includes(`sheets up to date`) && rows.docs.includes(`${WHY}.`) && !/Couldn’t draw|Not run|failed/.test(rows.docs),
      `#6865 row and foot: Style guides reads up to date and says why specimens are unbound, and the foot names no failure (${JSON.stringify(rows)})`);
    if (!await page.locator('[data-p3="update-drawer"]').count()) await hooks.click(page.locator('[data-p3="update-file"]'));
    await until(page, 'the receipt', () => !!document.querySelector('[data-p3="update-receipt-done"]'));
    const r = await page.evaluate(() => ({ sub: document.querySelector('[data-p3="update-receipt-sub"]').textContent, rows: [...document.querySelectorAll('[data-p3="update-receipt-row"]')].map((x) => [x.querySelector('[data-p3="update-receipt-word"]').textContent, x.querySelector('[data-p3="update-receipt-note"]')?.textContent ?? null]) }));
    ok(canon(r.rows) === canon([['With problems', `${WHY}.`], ['Drawn', null]]) && /^2 drawn, 0 failed, 0 not run/.test(r.sub),
      `#6865 receipt: Style guides reads With problems with the reason, Specs reads Drawn, and nothing is counted failed (${JSON.stringify(r)})`);
  }
  ok(errors.length === 0, `no console errors (${errors.slice(0, 2).join(' · ')})`);
  await page.close();
}

console.log(`\n${failed === 0 ? '✅' : '❌'} ${executed - failed} of ${executed} Documentation › Style guides assertions pass`);
if (failed) { console.error(`\n${failed} failing:`); for (const f of failures) console.error(`  · ${f}`); }
process.exit(failed === 0 ? 0 : 1);
