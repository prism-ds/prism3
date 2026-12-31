/**
 * `test:export-parity` — the web studio's token export and the plugin's token export of the same brand are the
 * same bytes, and those bytes are the engine's committed consumer set — the base + overlay files — for that brand
 * (#2351 gap 1; #2552).
 *
 *   npm run -w @prism3/studio build && npm run -w @prism3/plugin build
 *   npm run -w @prism3/studio test:export-parity
 *
 * ── what it drives ────────────────────────────────────────────────────────────────────────────────
 *
 * BOTH BUILT BUNDLES, through the person's own path: the studio's `dist/main.js` (host=web) and the plugin's
 * `dist/ui.html` (host=figma), each opened in Chromium, each given a brand from its start screen, then Export ›
 * Download with every export setting at its default. The files the browser downloads are what is compared: since
 * #2552 the download is the consumer set, the base plus one overlay per mode with no `$extensions`, and since #5790 the
 * media overlays, so a brand writes several files, in one ZIP since #4303 (owner decision #2425 A), and every file
 * inside is held. The ZIP is unpacked by Info-ZIP's `unzip` (`test-unpack.mjs`), which checks each CRC, so the writer
 * cannot vouch for itself. No
 * export function is imported here: a gate that called `projectDtcg` itself would test a function, not the two
 * products, and a host-only branch (a `PRISM3_HOST` define, a figma-only seed) could differ and stay green.
 *
 * The plugin's iframe is the studio's UI imported whole (`apps/plugin/src/ui/entry.ts`), so the two exports share
 * their source. This gate is what makes that a checked fact rather than a reading of the import graph: the two
 * bundles are built by two build scripts with two different `PRISM3_HOST` defines, and each is held here to the
 * bytes it actually writes.
 *
 * ── the rule, stated ──────────────────────────────────────────────────────────────────────────────
 *
 *   1. PARITY: for each brand, the web download and the plugin download are the same set of file names, and each
 *      file is BYTE-IDENTICAL across the two. No normalization, no tolerance.
 *   1b. ONE DOWNLOAD (#4303): an export of more than one file is exactly one download, the `.zip` named here, and the
 *      two hosts' ZIPs are byte-identical; an export of one file is that file. The component specs, whose files are
 *      not committed, are held to this rule and to rule 1.
 *      MUTATIONS (each after a `wip:` commit, both bundles rebuilt): `packaged` zipping a single file too →
 *      `#4303 … Tailwind theme: web — the download is one plain file`; `zipStore` dropping its last file → `ACCURACY …
 *      not downloaded`; each file of a set downloaded on its own →
 *      `#4303 …: web — the download is one ZIP`.
 *   2. ACCURACY: the set is exactly `packages/engine/out/<id>.base.tokens.json` plus each
 *      `out/<id>.<mode>.overlay.tokens.json`, `out/<id>.*.media.tokens.json` (#5790) and, with an added brand, `out/<id>.brands.json` (#6232), read off disk, and each file is byte-identical to its committed copy.
 *   2b. THE WEB THEMES (the lane after #2997): each "shadcn/ui theme" and "Tailwind theme" download is the committed
 *      `out/shadcn/<id>.css`, `out/shadcn/<id>.registry-item.json` or `out/tailwind/<id>.theme.css`, byte for byte, and
 *      the same in both hosts.
 *   3. THE DEFAULT (#2552): "Include build metadata" shows Off, and no download is the single-file
 *      `<id>.tokens.json`, which keeps its modes inside `$extensions` and is never a handoff file. For one brand
 *      per host the option is then turned On: the same files, each but the media overlays carrying `$extensions`, and each equal to its
 *      committed file once those are removed, so the option is seen to do what it says rather than only to default.
 *
 * ── independence (docs/34) ────────────────────────────────────────────────────────────────────────
 *
 * Rule 1 compares two subjects with each other; on its own it would pass if both bundles were wrong in the same
 * way. Rule 2 is what stops that: the expected file is the committed emission, written by the engine's Node CLI
 * path (`emit-dtcg.ts` for the engine-native briefs, `cli.ts` for the standard-dialect one, both run by `regen.ts`
 * and held by `regen --check`). That path runs no studio code, no bundler and no browser, so a defect in the UI's
 * export (a dropped token, a value written from stale state, a host branch) cannot reach the expected side.
 *
 * ── which brands, and why each is in or out ─────────────────────────────────────────────────────────
 *
 * THE BRANDS ARE THE COMMITTED EMISSION, discovered by listing `out/*.tokens.json`, not a list typed here. Each
 * discovered brand must be in `SOURCES` (how a person reaches it in the UI) or in `EXCLUDED` (with the reason), and
 * each entry in either must still be discovered, so a brand added to the emission fails until it is placed, and a
 * stale entry fails too. Today:
 *   · the start screen's example chips — the brands `schema/example-brands.json` offers;
 *   · `ref-standard`, pasted on the start screen as `examples/ref-standard.design.md`: the standard-dialect front door;
 *   · `ref-legacy` is EXCLUDED: it is the regression fixture, built from `refLegacyTheme()` and the measured reference rather than
 *     from a BrandInput, so there is no brief either UI can load. `ref-legacy-regression.ts` holds it.
 * The example chips the start screen offers are read from the page, and each must have a committed emission.
 *
 * ── what this does NOT cover ───────────────────────────────────────────────────────────────────────
 *
 *   · non-default export settings (key case, file split, and the rest of `export-settings.ts`): their shaping is
 *     `test-export-settings.ts`'s, over the same function both hosts call;
 *   · group-level `$description` / `$extensions` (#2446): no committed tree carries one, and neither UI can load a
 *     tree the engine did not emit, so a fixture cannot reach this gate through the person's path. The fixture is
 *     `test-export-settings.ts` §7c instead: a real emitted tree with group metadata, through `exportDtcg` (the one
 *     function both downloads call), held to the engine's own `buildBase` of it byte for byte. The day a committed
 *     tree carries group metadata, it is in this gate's scope with no change here;
 *   · the design.md export;
 *   · TokenPress, which exports a FIGMA FILE rather than a brand, and is gap 2's subject
 *     (`apps/plugin/test-readback-parity.ts`).
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { boundEvaluates } from './test-bounded.mjs';
import { launchWithoutWebFonts } from './test-web-fonts-stub.mjs';
import { firstLineAndWhy, hookGuard, openPaste } from './test-hooks.mjs';
import { assertBundleFresh, STUDIO_SOURCE_ROOTS, PLUGIN_UI_SOURCE_ROOTS } from './test-bundle-freshness.mjs';
import { filesIn } from './test-unpack.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const OUT = join(REPO, 'packages/engine/out');
const EXAMPLES = join(REPO, 'packages/engine/examples');
const hooks = hookGuard(import.meta.url);

let failed = 0;
/** The label of the last check made, for a bounded call's failure (#4647). */
let lastCheck = '';
const ok = (cond, label) => {
  lastCheck = label;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/** How a person reaches each committed brand in the UI: an example chip on the start screen, or a design.md pasted
 *  into the start screen's import box. Typed here, and checked against the discovered emission in both directions. */
const SOURCES = {
  prism3: { chip: 'prism3' },
  aurora: { chip: 'aurora' },
  harbor: { chip: 'harbor' },
  'ref-standard': { paste: 'ref-standard.design.md' },
};
/** Committed brands no UI can load, with why. */
const EXCLUDED = {
  'ref-legacy': 'the regression fixture: built from refLegacyTheme() and the measured reference, not from a BrandInput, so neither UI has a brief to load; ref-legacy-regression.ts holds it',
};
/** A floor on the gated set, so a discovery that returns nothing cannot pass. */
const MIN_BRANDS = 4;

// ── the brands: discovered, then placed ─────────────────────────────────────────────────────────────
const discovered = readdirSync(OUT).filter((f) => /^[a-z0-9-]+\.tokens\.json$/.test(f)).map((f) => f.replace('.tokens.json', '')).sort();
console.log(`Export parity (#2351 gap 1) — web vs plugin vs the committed emission\n${'='.repeat(78)}`);
ok(discovered.length >= MIN_BRANDS + Object.keys(EXCLUDED).length, `brands: out/ holds ${discovered.length} committed token files (${discovered.join(', ')})`);
for (const id of discovered) ok(id in SOURCES || id in EXCLUDED, `brands: ${id} is placed (a UI source, or excluded with a reason)`);
for (const id of [...Object.keys(SOURCES), ...Object.keys(EXCLUDED)]) ok(discovered.includes(id), `brands: ${id} still has a committed emission (out/${id}.tokens.json)`);
for (const [id, why] of Object.entries(EXCLUDED)) console.log(`  · ${id}: excluded — ${why}`);
const GATED = discovered.filter((id) => id in SOURCES);
ok(GATED.length >= MIN_BRANDS, `brands: ${GATED.length} gated, at least ${MIN_BRANDS}`);

// ── both bundles, fresh ─────────────────────────────────────────────────────────────────────────────
let pluginHtml;
try { pluginHtml = readFileSync(join(REPO, 'apps/plugin/dist/ui.html'), 'utf8'); } catch {
  console.error('✗ apps/plugin/dist/ui.html is missing: run `npm run -w @prism3/plugin build` first.');
  process.exit(1);
}
assertBundleFresh({ repo: REPO, bundle: 'apps/plugin/dist/ui.html', roots: PLUGIN_UI_SOURCE_ROOTS, label: 'ui.html freshness',
  effect: 'the plugin side would export from the old UI', build: 'npm run -w @prism3/plugin build' });
assertBundleFresh({ repo: REPO, bundle: 'apps/studio/dist/main.js', roots: STUDIO_SOURCE_ROOTS, label: 'main.js freshness',
  effect: 'the web side would export from the old UI', build: 'npm run -w @prism3/studio build' });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.map': 'application/json' };
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/plugin') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(pluginHtml.replace(/<html([^>]*)>/, '<html$1 class="figma-light">'));
    return;
  }
  try {
    const p = join(HERE, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
    const body = readFileSync(p);
    res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
// #3138: Google Fonts answers every request with nothing here (`test-web-fonts-stub.mjs`), so a run never reaches it.
// Under a locale that isn't UTF-8, Chromium on Linux names a download outside ASCII `download`, so the locale is named (#4303).
const browser = await launchWithoutWebFonts(chromium, { env: { ...process.env, LC_ALL: 'C.UTF-8' } });
/** #4647: every evaluate, raw input and CDP command on every page this suite opens is bounded (`boundEvaluates`,
 *  test-bounded.mjs, as in test-chrome), so a busy page fails the call by name, with its call site and the last check
 *  reached, in 60 s, not at the job timeout. Installed before any page; `lint-chrome-bounds` holds it there. */
const evalBounds = await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck.slice(0, 80)}"` : 'before the first check') });
process.on('exit', () => console.log(`bounded calls (#4647): ${evalBounds.calls} settled; the slowest took ${(evalBounds.slowestMs / 1000).toFixed(1)}s of the 60s bound — ${evalBounds.slowestSite}`));

/** Open one host on its start screen, in its own storage context (the studio keeps its working brand in
 *  `localStorage`, so a shared context would carry one brand into the next). Returns the chips it offers too. */
const openStart = async (host) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const page = await ctx.newPage();
  await hooks.watch(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(`uncaught: ${e.message}`));
  if (host === 'web') {
    await page.goto(`${ORIGIN}/index.html`, { waitUntil: 'networkidle' });
  } else {
    await page.goto(`${ORIGIN}/plugin`, { waitUntil: 'load' });
    // The plugin's main thread answers `ui-ready` with what the file holds; an empty file shows the start screen.
    await page.evaluate(() => window.postMessage({ pluginMessage: { type: 'restore-input-empty' } }, '*'));
  }
  await hooks.need(page, '[data-p3="start-example"]');
  const chips = await page.locator('[data-p3="start-example"]').evaluateAll((els) => els.map((e) => e.dataset.example));   // #4191 T3: the example ids, carried as data
  return { ctx, page, errors, chips: chips.map((s) => s.trim()) };
};

/** The committed consumer set for a brand, read off disk: the expected side. */
const consumerSet = (id) => readdirSync(OUT).filter((f) => f === `${id}.base.tokens.json` || f === `${id}.brands.json` || (f.startsWith(`${id}.`) && /\.(overlay|media)\.tokens\.json$/.test(f))).sort();
/** #5790: the media overlays never carry metadata, so the metadata-On check asks the rest for `$extensions`. */
const isMedia = (name) => name.endsWith('.media.tokens.json');
/** The files that carry no `$extensions` with metadata on either: the media overlays, and `brands.json` (#6232). */
const isBare = (name) => isMedia(name) || name.endsWith('.brands.json');
/** Every `$extensions` removed, at any depth: the test's own strip, so it does not borrow the subject's. */
const strip = (n) => Array.isArray(n) ? n.map(strip) : n && typeof n === 'object'
  ? Object.fromEntries(Object.entries(n).filter(([k]) => k !== '$extensions').map(([k, v]) => [k, strip(v)])) : n;
const METADATA_LABEL = 'Include build metadata';
/** Each web theme's name on its row, and each download name mapped
 *  to the committed file it must be byte for byte. Typed here, never read from the subject. */
const WEB_THEMES = {
  shadcn: { tab: 'shadcn/ui theme', sent: (id) => `${id}.shadcn.zip`, files: (id) => ({ [`${id}.shadcn.css`]: `shadcn/${id}.css`, [`${id}.shadcn.registry-item.json`]: `shadcn/${id}.registry-item.json` }) },
  tailwind: { tab: 'Tailwind theme', sent: (id) => `${id}.tailwind.theme.css`, files: (id) => ({ [`${id}.tailwind.theme.css`]: `tailwind/${id}.theme.css` }) },
};   // #2552, DRAFT wording; the option's own aria-label prefix

/** Load `id` from the start screen the way a person does, then Export › Download at the default settings, collecting
 *  every file the download holds, and `sent`: each download as the browser received it, its name and its bytes' hash.
 *  With `metadataOn`, the metadata option is switched On first; `theme` or `artifact` names another row to press. */
const exportFrom = async (host, id, metadataOn = false, theme = null, source = null, artifact = null) => {
  const { ctx, page, errors } = await openStart(host);
  try {
    const src = source ?? SOURCES[id];
    if (src.color) await hooks.click(page.locator('[data-p3="start-go"]'));
    else if (src.chip) {
      await hooks.click(page.locator('[data-p3="start-example"]').filter({ hasText: src.chip }));
    } else {
      await openPaste(hooks, page);
      await hooks.fill(page.locator('[data-p3="start-paste"]'), src.text ?? readFileSync(join(EXAMPLES, src.paste), 'utf8'));
      await hooks.click(page.locator('[data-p3="start-import"]'));
    }
    await hooks.need(page, '[data-p3="frame"]');
    // #2909 IA v2: Export is a rail area, its content a page (`export-page`), not a dialog: the plugin's since phase 1,
    // the web's since phase 2 (Q2909.9 A).
    const box = 'export-page';
    await hooks.click(page.locator('[data-p3="rail-export"]'));
    await hooks.need(page, `[data-p3="${box}"]`);
    const row = artifact ?? theme ?? 'dtcg';
    // #4221: each setting is a radio group named by its label, so an option is found by its row and its own word.
    const metaOpt = (word) => page.locator('.p3-export-set').filter({ has: page.locator('.p3-export-lab', { hasText: METADATA_LABEL }) })
      .locator('[data-p3="export-setting"]').filter({ hasText: new RegExp(`^${word}$`) });
    const off = metaOpt('Off');
    const metadataDefault = (await off.count()) === 1 ? await off.getAttribute('aria-checked') : 'absent';
    if (metadataOn) { await hooks.click(page.locator('[data-p3="export-options-toggle"]')); await hooks.click(metaOpt('On')); }
    const note = await page.evaluate(() => [...document.querySelectorAll('[data-p3="export-light-only-note"]')].map((n) => n.textContent).join(' / ') || null);   // #5978
    // A list, not a map by name, so a second download of the same file is seen too (#5889 review).
    const got = [];
    // An export is one download (#4303). The listener stays attached through the beat below, so a second one is seen
    // rather than raced past.
    let on;
    const first = new Promise((res) => {
      on = (dl) => { got.push([dl.suggestedFilename(), dl]); res(); };
      page.on('download', on);
    });
    const listed = await page.locator(`[data-p3="export-row"][data-export="${row}"] [data-p3="export-file"]`).textContent();
    await hooks.click(page.locator(`[data-p3="export-go"][data-export="${row}"]`));
    await Promise.race([first, new Promise((res) => setTimeout(res, 15000))]);
    await new Promise((res) => setTimeout(res, 500));
    page.off('download', on);
    const files = new Map(), sent = [];
    for (const [name, dl] of got) {
      const path = await dl.path();
      sent.push({ name, sha: createHash('sha256').update(readFileSync(path)).digest('hex') });
      for (const [inner, text] of filesIn(path, name)) files.set(inner, text);
    }
    return { files, sent, listed, metadataDefault, errors, note };
  } finally { await ctx.close(); }
};

/** Rule 1b: one download, under the name typed here, and the same bytes from both hosts. */
const oneDownload = (where, name, web, figma) => {
  const kind = name.endsWith('.zip') ? 'one ZIP' : 'one plain file';
  // #5484: the row says the file's name, and how many are in a ZIP, before the press. Held to what arrived.
  for (const [host, x] of [['web', web], ['plugin', figma]]) ok(x.listed === (name.endsWith('.zip') ? `${name} · ${x.files.size} files` : name), `#5484 ${where}: ${host} — the row names what it downloads (${x.listed})`);
  for (const [host, x] of [['web', web], ['plugin', figma]]) ok(x.sent.length === 1 && x.sent[0].name === name,
    `#4303 ${where}: ${host} — the download is ${kind}, ${name} (${x.sent.map((d) => d.name).join(', ') || 'nothing'})`);
  ok(web.sent.length > 0 && JSON.stringify(web.sent) === JSON.stringify(figma.sent), `#4303 ${where}: PARITY — the web and plugin downloads are byte-identical as sent (${web.sent[0]?.sha.slice(0, 12)} / ${figma.sent[0]?.sha.slice(0, 12)})`);
};

/** The first differing line, so a failure points somewhere. */
const firstDiff = (a, b) => {
  const x = a.split('\n'), y = b.split('\n');
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return `line ${i + 1}: ${JSON.stringify(x[i]?.slice(0, 120))} vs ${JSON.stringify(y[i]?.slice(0, 120))}`;
  return 'no line differs (a trailing byte?)';
};

// ── the start screens offer what the emission holds ─────────────────────────────────────────────────
for (const host of ['web', 'figma']) {
  const { ctx, chips } = await openStart(host);
  await ctx.close();
  const chipIds = Object.entries(SOURCES).filter(([, s]) => s.chip).map(([id]) => id);
  ok(chips.length > 0 && chips.every((c) => chipIds.some((id) => c.includes(SOURCES[id].chip))),
    `${host}: every example the start screen offers is gated (${chips.join(', ')})`);
  ok(chipIds.every((id) => chips.some((c) => c.includes(SOURCES[id].chip))), `${host}: every gated example is offered (${chipIds.join(', ')})`);
}

// ── per brand: web == plugin == the committed consumer set ─────────────────────────────────────────
const names = (m) => [...m.keys()].sort();
for (const id of GATED) {
  const expected = consumerSet(id);
  ok(expected.length >= 4, `${id}: out/ holds its base + overlay set (${expected.join(', ')})`);
  // #5790: typed here, so a set short of a media overlay on both sides still fails by name.
  for (const m of ['reduced-motion', 'mobile']) ok(expected.includes(`${id}.${m}.media.tokens.json`), `${id}: #5790 the set holds ${id}.${m}.media.tokens.json`);
  let web, figma;
  try { web = await exportFrom('web', id); } catch (e) { ok(false, `${id}: the web export ran — ${firstLineAndWhy(e)}`); continue; }
  try { figma = await exportFrom('figma', id); } catch (e) { ok(false, `${id}: the plugin export ran — ${firstLineAndWhy(e)}`); continue; }
  ok(web.errors.length === 0, `${id}: web raised no page error${web.errors.length ? ` — ${web.errors[0]}` : ''}`);
  ok(figma.errors.length === 0, `${id}: plugin raised no page error${figma.errors.length ? ` — ${figma.errors[0]}` : ''}`);
  for (const [host, x] of [['web', web], ['plugin', figma]]) {
    ok(x.metadataDefault === 'true', `${id}: ${host} — "${METADATA_LABEL}" defaults to Off (aria-checked ${x.metadataDefault})`);
    ok(!x.files.has(`${id}.tokens.json`), `${id}: ${host} — the single-file ${id}.tokens.json is not downloaded`);
    ok(JSON.stringify(names(x.files)) === JSON.stringify(expected),
      `${id}: ${host} — the download is the consumer set (${names(x.files).join(', ') || 'nothing'})`);
    for (const name of expected) {
      const body = x.files.get(name), want = readFileSync(join(OUT, name), 'utf8');
      ok(body === want, `${id}: ACCURACY — the ${host} ${name} is out/${name} byte for byte (${body?.length ?? 0} / ${want.length} bytes)${body === want ? '' : ` — ${body === undefined ? 'not downloaded' : firstDiff(body, want)}`}`);
      ok(body === undefined || !body.includes('"$extensions"'), `${id}: ${host} — ${name} carries no $extensions`);
    }
  }
  oneDownload(id, `${id}.tokens.zip`, web, figma);
  ok(JSON.stringify(names(web.files)) === JSON.stringify(names(figma.files)), `${id}: PARITY — web and plugin download the same files`);
  for (const name of names(web.files)) {
    const a = web.files.get(name), b = figma.files.get(name);
    ok(a === b, `${id}: PARITY — web and plugin ${name} are byte-identical (${a.length} / ${b?.length ?? 0} bytes)${a === b ? '' : ` — ${b === undefined ? 'plugin did not write it' : firstDiff(a, b)}`}`);
  }
}

// ── the web themes (the lane after #2997): web == plugin == the committed out/shadcn and out/tailwind files ──────────
// Each tab's download, by the label a person reads, held to the regen artifacts byte for byte. The expected side is
// the committed `out/shadcn/<id>.css`, `.registry-item.json` and `out/tailwind/<id>.theme.css`, written by
// `emit-shadcn.ts` / `emit-tailwind.ts` from the handoff on disk and held by `regen --check`: that path runs no studio
// code, no bundler and no browser. The download names are typed here, each mapped to the committed file it must be.
for (const id of GATED) for (const theme of Object.keys(WEB_THEMES)) {
  const want = WEB_THEMES[theme].files(id);
  let web, figma;
  try { web = await exportFrom('web', id, false, theme); } catch (e) { ok(false, `${id}: the web ${theme} export ran — ${firstLineAndWhy(e)}`); continue; }
  try { figma = await exportFrom('figma', id, false, theme); } catch (e) { ok(false, `${id}: the plugin ${theme} export ran — ${firstLineAndWhy(e)}`); continue; }
  for (const [host, x] of [['web', web], ['plugin', figma]]) {
    ok(x.errors.length === 0, `${id}: ${host} ${theme} raised no page error${x.errors.length ? ` — ${x.errors[0]}` : ''}`);
    ok(JSON.stringify(names(x.files)) === JSON.stringify(Object.keys(want).sort()),
      `${id}: ${host} — the ${WEB_THEMES[theme].tab} download is ${Object.keys(want).sort().join(', ')} (${names(x.files).join(', ') || 'nothing'})`);
    for (const [name, committed] of Object.entries(want)) {
      const body = x.files.get(name), expect = readFileSync(join(OUT, committed), 'utf8');
      ok(body === expect, `${id}: ACCURACY — the ${host} ${name} is out/${committed} byte for byte (${body?.length ?? 0} / ${expect.length} bytes)${body === expect ? '' : ` — ${body === undefined ? 'not downloaded' : firstDiff(body, expect)}`}`);
    }
  }
  oneDownload(`${id} ${WEB_THEMES[theme].tab}`, WEB_THEMES[theme].sent(id), web, figma);
  for (const name of Object.keys(want)) {
    const a = web.files.get(name), b = figma.files.get(name);
    ok(a !== undefined && a === b, `${id}: PARITY — web and plugin ${name} are byte-identical (${a?.length ?? 0} / ${b?.length ?? 0} bytes)`);
  }
}

// ── the brand's name is the same on every surface (#4609 review) ───────────────────────────────────────────────
// A brand whose id is not a slug ("  Acme Brand "), pasted as a brief in both hosts. Each theme's download is named
// `Acme-Brand.*` (typed here), the two hosts write the same bytes, and those are the bytes the CLI writes for the same
// brief, which this suite runs itself. So Studio, the plugin and the CLI agree; `test.ts` holds `export_theme` to the
// CLI's files and to Studio's projector for the same id.
{
  const rawId = '  Acme Brand ';
  const brief = `---\nid: "${rawId}"\nprimary: { l: 0.55, c: 0.18, h: 265 }\nneutral: { hue: cool, chroma: 0.01 }\n---\n`;
  const tmpDir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-parity-spaced-'));
  try {
    writeFileSync(join(tmpDir, 'spaced.design.md'), brief);
    const cli = spawnSync('npx', ['tsx', join(REPO, 'packages/engine/cli.ts'), join(tmpDir, 'spaced.design.md'), '--out', join(tmpDir, 'out'), '--shadcn', '--tailwind'], { cwd: REPO, encoding: 'utf8' });
    ok(cli.status === 0, `spaced id: cli.ts writes the web themes for ${JSON.stringify(rawId)} (exit ${cli.status}${cli.status ? `: ${(cli.stderr || '').trim().slice(0, 160)}` : ''})`);
    const CLI_FILES = { 'Acme-Brand.shadcn.css': 'shadcn/Acme-Brand.css', 'Acme-Brand.shadcn.registry-item.json': 'shadcn/Acme-Brand.registry-item.json', 'Acme-Brand.tailwind.theme.css': 'tailwind/Acme-Brand.theme.css' };
    for (const theme of Object.keys(WEB_THEMES)) {
      const want = Object.fromEntries(Object.entries(CLI_FILES).filter(([n]) => n.includes(`.${theme}.`)));
      let web, figma;
      try { web = await exportFrom('web', 'Acme-Brand', false, theme, { text: brief }); } catch (e) { ok(false, `spaced id: the web ${theme} export ran — ${firstLineAndWhy(e)}`); continue; }
      try { figma = await exportFrom('figma', 'Acme-Brand', false, theme, { text: brief }); } catch (e) { ok(false, `spaced id: the plugin ${theme} export ran — ${firstLineAndWhy(e)}`); continue; }
      for (const [host, x] of [['web', web], ['plugin', figma]]) {
        ok(JSON.stringify(names(x.files)) === JSON.stringify(Object.keys(want).sort()), `spaced id: ${host} names the ${theme} files ${Object.keys(want).sort().join(', ')} (${names(x.files).join(', ') || 'nothing'})`);
        for (const [name, cliPath] of Object.entries(want)) {
          let cliText; try { cliText = readFileSync(join(tmpDir, 'out', cliPath), 'utf8'); } catch { cliText = undefined; }
          const body = x.files.get(name);
          ok(body !== undefined && body === cliText, `spaced id: the ${host} ${name} is the CLI's ${cliPath}, byte for byte (${body?.length ?? 0} / ${cliText?.length ?? 0} bytes)${body !== undefined && cliText !== undefined && body !== cliText ? ` — ${firstDiff(body, cliText)}` : ''}`);
        }
      }
    }
  } finally { rmSync(tmpDir, { recursive: true, force: true }); }
}

// ── a brand with Light alone exports both themes (#5978) ─────────────────────────────────────────────────────────
// "Start from this color" makes a brand with Dark off, which is how the choice came to do nothing. Pressed here on both
// hosts, then each theme downloaded: the files arrive, set light colors, set no dark ones, and the page and the file say
// so. The words are typed here. BY-NAME MUTATION: `handoffOf` throwing again on a missing dark overlay → every arm fails.
for (const theme of Object.keys(WEB_THEMES)) {
  const runs = {};
  for (const host of ['web', 'figma']) {
    try { runs[host] = await exportFrom(host, 'untitled', false, theme, { color: true }); } catch (e) { ok(false, `#5978 light only: the ${host} ${theme} export ran — ${firstLineAndWhy(e)}`); continue; }
    const x = runs[host], want = Object.keys(WEB_THEMES[theme].files('untitled')).sort(), css = x.files.get(want.find((n) => n.endsWith('.css'))) ?? '';
    ok(x.errors.length === 0 && JSON.stringify(names(x.files)) === JSON.stringify(want), `#5978 light only: ${host} downloads the ${WEB_THEMES[theme].tab} (${names(x.files).join(', ') || 'nothing'}; page errors ${x.errors.length})`);
    ok(/^:root \{$/m.test(css) && /--primary: oklch\(/.test(css) && !/oklch|#|rgb/.test(/^\.dark \{\n([^}]*)\}/m.exec(css)?.[1] ?? '') && css.includes('Light only: this brand has no Dark mode'), `#5978 light only: the ${host} ${theme} CSS sets light colors, no dark color of its own, and says why`);
    ok(x.note === ['This brand has no Dark mode, so the theme has no dark colors. To add them, turn on Dark in Brand › Modes.', 'This brand has no Dark mode, so the theme has no dark colors. To add them, turn on Dark in Brand › Modes.'].join(' / '), `#5978 light only: ${host} Export says what the ${theme} theme leaves out, and how to add it (${JSON.stringify(x.note)})`);
  }
  if (runs.web && runs.figma) oneDownload(`light only, ${WEB_THEMES[theme].tab}`, WEB_THEMES[theme].sent('untitled'), runs.web, runs.figma);
}

// ── the component specs, and a brand named outside ASCII (#4303) ─────────────────────────────────────────────────
// The specs' files are not committed, so what is held is rule 1 and rule 1b: the two names, typed here, one ZIP, the
// same bytes from both hosts (the web's exporter arrives as a chunk, the plugin's is in its bundle). The brand is made
// up, and pasted, so its names inside the ZIP have to survive an unpacking by a tool that is not ours.
{
  const id = 'Größe-日本';
  const text = `---\nid: "${id}"\nprimary: { l: 0.55, c: 0.18, h: 265 }\nneutral: { hue: cool, chroma: 0.01 }\n---\n`;
  const want = { 'component-specs': ['component-contracts', 'component-defs.specs'].map((k) => `${id}.${k}.json`), shadcn: Object.keys(WEB_THEMES.shadcn.files(id)) };
  for (const kind of Object.keys(want)) {
    let web, figma;
    const run = (host) => exportFrom(host, id, false, kind === 'shadcn' ? kind : null, { text }, kind === 'shadcn' ? null : kind);
    try { web = await run('web'); } catch (e) { ok(false, `#4303 ${id}: the web ${kind} export ran — ${firstLineAndWhy(e)}`); continue; }
    try { figma = await run('figma'); } catch (e) { ok(false, `#4303 ${id}: the plugin ${kind} export ran — ${firstLineAndWhy(e)}`); continue; }
    oneDownload(`${id} ${kind}`, `${id}.${kind}.zip`, web, figma);
    for (const [host, x] of [['web', web], ['plugin', figma]]) ok(JSON.stringify(names(x.files)) === JSON.stringify([...want[kind]].sort()) && [...x.files.values()].every((t) => t.length > 0),
      `#4303 ${id}: ${host} — the ${kind} ZIP holds ${want[kind].join(', ')} (${names(x.files).join(', ') || 'nothing'})`);
  }
}

// ── the option does what it says: On writes the same files with the metadata kept ─────────────────────
{
  const id = GATED.includes('prism3') ? 'prism3' : GATED[0];
  for (const host of ['web', 'figma']) {
    let x;
    try { x = await exportFrom(host, id, true); } catch (e) { ok(false, `${id}: the ${host} export with metadata On ran — ${firstLineAndWhy(e)}`); continue; }
    const expected = consumerSet(id);
    ok(JSON.stringify(names(x.files)) === JSON.stringify(expected), `${id}: ${host} — with metadata On, the same file names (${names(x.files).join(', ')})`);
    for (const name of expected) {
      const body = x.files.get(name), want = readFileSync(join(OUT, name), 'utf8');
      const back = body === undefined ? undefined : JSON.stringify(strip(JSON.parse(body)), null, 2) + '\n';
      ok(body !== undefined && body.includes('"$extensions"') === !isBare(name) && back === want,
        `${id}: ${host} — with metadata On, ${name} carries ${isBare(name) ? 'no $extensions (it has none)' : '$extensions'}, and without them is out/${name} byte for byte${back === want ? '' : ` — ${back === undefined ? 'not downloaded' : firstDiff(back, want)}`}`);
    }
  }
}

// ── a per-group export delivers every file (#4508) ─────────────────────────────────────────────────
// Chromium drops downloads past 10 in a burst, with no error and no event. "One per group" writes more than 10 files
// for a brand with many groups, in one ZIP since #4303, so the files inside are counted against the file list the page itself shows (its `title`
// carries the whole list, `exportFileNames`), never against what the download function returned.
{
  const { ctx, page } = await openStart('web');
  try {
    await hooks.click(page.locator('[data-p3="start-example"]').first());
    await hooks.need(page, '[data-p3="frame"]');
    await hooks.click(page.locator('[data-p3="rail-export"]'));
    await hooks.need(page, '[data-p3="export-page"]');
    await hooks.click(page.locator('[data-p3="export-options-toggle"]'));
    await hooks.click(page.locator('.p3-export-set').filter({ has: page.locator('.p3-export-lab', { hasText: /^Files$/ }) })
      .locator('[data-p3="export-setting"]').filter({ hasText: /^One per group$/ }));
    const listed = (await page.locator('[data-p3="export-list"]').getAttribute('title')).split('\n');
    ok(new Set(listed).size === listed.length, '#4508: the per-group file names are all distinct, so counting names counts files');
    ok(listed.length > 10, `#4508: the per-group file list is longer than Chromium's burst cap of 10 (${listed.length} files)`);
    const pending = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
    await hooks.click(page.locator('[data-p3="export-go"][data-export="dtcg"]'));
    const dl = await pending;
    const got = dl ? filesIn(await dl.path(), dl.suggestedFilename()) : new Map();
    ok(got.size === listed.length && listed.every((f) => got.has(f)),
      `#4508: "One per group" delivers every file the page lists (${got.size} of ${listed.length}${got.size < listed.length ? `; missing ${listed.filter((f) => !got.has(f)).slice(0, 3).join(', ')}…` : ''})`);
  } finally { await ctx.close(); }
}

await browser.close();
server.close();
hooks.report(ok);
console.log(failed ? `\n✗ export parity: ${failed} assertion(s) failed` : '\nexport parity: all assertions pass');
process.exit(failed ? 1 : 0);
