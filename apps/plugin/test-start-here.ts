/**
 * THE "START HERE" GUIDE, FOLLOWED AS WRITTEN (#5982).
 *
 *   npx tsx apps/plugin/test-start-here.ts            # part of `npm run -w @prism3/plugin test:start`
 *   npx tsx apps/plugin/test-start-here.ts --shots=dark # and takes the guides' pictures again (`light` or `dark`)
 *
 * A new person follows `docs/public/guides/start-here.md` with nothing else to go on, so a control the panel no longer
 * draws, or a step that no longer leads to the next one, stops them. This runs the guide's build command, then does steps
 * 3 to 5 in the panel that command built, pressing each **bold** label the guide names, and reads each **Check:** line's
 * result.
 *
 * WHAT IS REAL. The guide's text, the command, and both halves of the release build: `ui.html` in an iframe, as Figma
 * holds it, posting to `main.js`, which writes. WHAT STANDS IN for Figma is the repo's two in-memory hosts, `FileShim`
 * for variables and styles and the component shim for the nodes. Steps 2 and 6 are Figma's own controls, so no part of
 * this presses them; what step 6 looks for in the file is read off the host.
 *
 * THE GUIDES' PICTURES (#5983) are moments of this run, listed in `guide-pictures.ts` with the words each one shows. Every run
 * looks for those words at that moment, and holds the list to the pictures the guides draw.
 *
 * INDEPENDENCE (docs/34). The steps are typed below, by someone who followed them. The guide's bold labels must be those,
 * in that order, and each is then found in the panel by the words on screen, never by a hook or a copy object.
 *
 * Mutations this fails by name: the panel's 'Set up and update' renamed (`update-file.ts`) → `step 5: the panel has "Set
 * up and update"`; "Rename every token path" dropped from the guide → `step 3 names the controls it is followed by`;
 * `build:release` misspelled in the guide → `step 1: npm run build:releas … exits 0`; Dark on for a brand started from a
 * color → `step 3: Dark is off until the guide turns it on`; 'Clean up' renamed in the panel → `the picture "history" shows
 * "Clean up"`; a picture in a guide that the list doesn't have → `the guides show the pictures this run takes`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { chromium, type Page } from 'playwright';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { boundEvaluates } from '../studio/test-bounded.mjs';
import { launchWithoutWebFonts } from '../studio/test-web-fonts-stub.mjs';
import { makeShim } from './component-shim';
import { FileShim } from './file-shim';
import { PICTURES } from './guide-pictures';
import { SWAP_TARGET } from './src/build-deps';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');
const GUIDES = join(REPO, 'docs/public/guides');
const SHOT = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
const THEME = SHOT === 'dark' ? 'dark' : 'light';

const say = console.log;
let failed = 0;
let executed = 0;
let lastCheck = '';
const ok = (cond: boolean, label: string, detail = ''): boolean => {
  executed++;
  lastCheck = label;
  say(`  ${cond ? '✓' : '✗'} ${label}${cond || !detail ? '' : `\n      ${detail}`}`);
  if (!cond) failed++;
  return cond;
};
const finish = (): never => {
  say(`\n${executed - failed}/${executed} passed`);
  process.exit(failed || executed < 30 ? 1 : 0);
};

/* ── the guide, read ─────────────────────────────────────────────────────────────────────────────────────────────── */
const guide = readFileSync(join(GUIDES, 'start-here.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const steps = new Map(guide.split(/^## /m).slice(1).map((s) => [Number(/^(\d+)\./.exec(s)?.[1] ?? 0), s]));
/** Step `n`'s bold labels, in order: the numbered lines', then the ones its Check line looks for. */
const labelsOf = (n: number): { press: string[]; check: string[] } => {
  const [doing, check = ''] = (steps.get(n) ?? '').split('**Check:**');
  const bold = (s: string): string[] => [...s.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);
  return { press: bold(doing), check: bold(check.split('\n\n')[0]) };
};
/** What following each step presses and then looks for. */
const FOLLOWED: Record<number, { press: string[]; check: string[] }> = {
  2: { press: [], check: ['Start', 'Start from your brand color'] },
  3: { press: ['Start from your brand color', 'Start from this color', 'Theme', 'Brand', 'Brand name', 'Token namespace', 'Rename namespace', 'Rename every token path', 'Modes', 'Dark'], check: ['Light', 'Dark'] },
  4: { press: ['Components', 'Button'], check: ['To add', 'Updates'] },
  5: { press: ['Updates', 'Set up file', 'Variables and styles', 'Button', 'Set up and update'], check: ['File updated'] },
};
say('Start here, followed as written (#5982)');
for (const [n, want] of Object.entries(FOLLOWED)) {
  const got = labelsOf(Number(n));
  ok(JSON.stringify(got) === JSON.stringify(want), `step ${n} names the controls it is followed by`, `the guide has ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}

/* ── step 1: the commands ────────────────────────────────────────────────────────────────────────────────────────── */
const commands = (/```bash\n([\s\S]*?)\n```/.exec(steps.get(1) ?? '')?.[1] ?? '').split('\n');
// The first three are how this checkout came to be: a clone, its folder, and `npm ci`. The fourth is run here.
ok(JSON.stringify(commands.slice(0, 3)) === JSON.stringify(['git clone https://github.com/prism-ds/prism3.git', 'cd prism3', 'npm ci']) && commands.length === 4,
  'step 1 clones the public repository, installs, and builds', commands.join(' · '));
// `CI` set: a reader's clone is at the tip of `main`, and a branch under test is not, which the release build refuses.
const build = spawnSync(commands[3] ?? '', { shell: true, cwd: REPO, encoding: 'utf8', env: { ...process.env, CI: '1' } });
ok(build.status === 0, `step 1: ${commands[3]} exits 0`, (build.stderr || build.stdout || '').slice(-600));
ok((build.stdout.match(/plugin build complete/g) ?? []).length === 2, 'step 1: it says "plugin build complete" twice');
const folders = [...(steps.get(1) ?? '').matchAll(/^\| `([\w-]+)` \| "([^"]+)" \|/gm)].map((m) => ({ folder: m[1], name: m[2] }));
ok(folders.length === 2, `step 1's table names both folders (${folders.map((f) => f.folder).join(', ')})`);
for (const { folder, name } of folders) {
  const read = (f: string): string => { try { return readFileSync(join(HERE, folder, f), 'utf8'); } catch { return ''; } };
  ok(['manifest.json', 'main.js', 'ui.html'].every((f) => read(f).length > 0), `step 1: ${folder}/ holds manifest.json, main.js and ui.html`);
  ok(read('manifest.json').includes(`"name": "${name}"`), `step 1: ${folder}/ is "${name}"`);
}
if (failed) finish(); // Nothing below can say more than that the build is missing.

/* ── the host: an empty Figma file ───────────────────────────────────────────────────────────────────────────────── */
/* eslint-disable @typescript-eslint/no-explicit-any */
const pages: any[] = [];
const leave = (c: any): void => { const kids = c.parent?.children; const i = kids ? kids.indexOf(c) : -1; if (i >= 0) kids.splice(i, 1); };
const mkPage = (divider: boolean): any => {
  const p = {
    id: `PAGE:${pages.length + 1}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, children: [] as any[],
    appendChild(c: any) { leave(c); this.children.push(c); c.parent = this; },
    insertChild(at: number, c: any) { leave(c); c.parent = this; this.children.splice(at, 0, c); },
    findOne(f: (n: any) => boolean) { return this.children.find(f) ?? null; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const plans = componentDefs.flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
const nodes: any = makeShim({
  vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
  styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, nestedItems: true,
});
Object.assign(nodes.currentPage, { name: 'Page 1', selection: [] });   // an empty file has nothing selected, which Start's scan row reads
const file: any = new FileShim();
file.faces = ['Inter', 'Roboto Mono'].flatMap((family) => ['Thin', 'Light', 'Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Black']
  .flatMap((style) => [style, style === 'Regular' ? 'Italic' : `${style} Italic`]).map((style) => ({ family, style })));
const kept = new Map<string, string>();
Object.defineProperty(nodes.root, 'children', { get: () => pages });
const put = (at: number, p: any): void => { const i = pages.indexOf(p); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(at, pages.length)), 0, p); };
Object.assign(nodes.root, {
  name: 'Untitled', type: 'DOCUMENT', insertChild: put, appendChild: (p: any) => put(pages.length, p),
  getSharedPluginData: (ns: string, k: string) => kept.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { kept.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...kept.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
  getPluginData: (k: string) => kept.get(k) ?? '', setPluginData: (k: string, v: string) => { kept.set(k, v); },
});
/** What the component shim lays a node out by, on the variable the theme step wrote: matched by name, past the namespace. */
const local = (name: string): string => name.slice(name.indexOf('/') + 1);
const laidOut = new Map<string, any>((await nodes.variables.getLocalVariablesAsync()).map((v: any) => [local(v.name), v]));
const variables = new Proxy(file, { get: (t, k) => {
  if (k === 'setBoundVariableForPaint') return nodes.variables[k];
  if (k === 'getVariableByIdAsync') return async (id: string) => t.vars.find((v: any) => v.id === id) ?? null;
  if (k === 'getVariableCollectionByIdAsync') return async (id: string) => t.collections.find((c: any) => c.id === id) ?? null;
  if (k === 'createVariable') return (...a: any[]) => {
    const v = t.createVariable(...a);
    const twin = laidOut.get(local(v.name));
    if (twin) { v.resolveForConsumer = twin.resolveForConsumer; v.value = twin.value; }
    return v;
  };
  return typeof t[k] === 'function' ? t[k].bind(t) : t[k];
} });
const stored = new Map<string, unknown>();
let toPanel: (m: unknown) => void = () => undefined;
const ui: any = { postMessage: (m: unknown) => toPanel(m), onmessage: null, resize: () => undefined };
const own: any = {
  variables, ui, showUI: () => undefined, notify: () => ({ cancel: () => undefined }), on: () => undefined, off: () => undefined, editorType: 'figma',
  clientStorage: { getAsync: async (k: string) => stored.get(k), setAsync: async (k: string, v: unknown) => { stored.set(k, v); },
    deleteAsync: async (k: string) => { stored.delete(k); }, keysAsync: async () => [...stored.keys()] },
  createPage: () => mkPage(false), createPageDivider: () => mkPage(true), setCurrentPageAsync: async () => undefined,
  createComponent: () => nodes.createComponentFromNode(nodes.createFrame()),
  loadFontAsync: async (f: any) => { await file.loadFontAsync(f); await nodes.loadFontAsync(f); }, listAvailableFontsAsync: () => file.listAvailableFontsAsync(),
  teamLibrary: { getAvailableLibraryVariableCollectionsAsync: async () => [] },
};
for (const k of ['Effect', 'Paint', 'Grid', 'Text']) {
  own[`create${k}Style`] = () => file[`create${k}Style`]();
  own[`getLocal${k}StylesAsync`] = () => file[`getLocal${k}StylesAsync`]();
}
Object.assign(globalThis, {
  __html__: '',
  figma: new Proxy({}, { get: (_t, k) => (k in own ? own[k] : nodes[k]), has: (_t, k) => k in own || k in nodes, set: (_t, k, v) => { (k in own ? own : nodes)[k] = v; return true; } }),
});
// The build's own console lines are telemetry.
console.log = console.warn = console.error = () => undefined;
process.on('unhandledRejection', (e) => { ok(false, 'the plugin raised nothing', String((e as Error)?.stack ?? e).slice(0, 600)); finish(); });
runInThisContext(readFileSync(join(HERE, 'release/main.js'), 'utf8'));

/* ── the panel ───────────────────────────────────────────────────────────────────────────────────────────────────── */
const html = readFileSync(join(HERE, 'release/ui.html'), 'utf8');
/** Figma marks the iframe with its theme and two of its colors, typed here as `test-start-screen.mjs` types them. */
const FIGMA = { light: ['#ffffff', '#000000e5'], dark: ['#2c2c2c', '#ffffff'] } as const;
const server = createServer((q, r) => {
  const url = new URL(q.url ?? '/', 'http://x');
  const theme = url.searchParams.get('figma') === 'dark' ? 'dark' : 'light';
  const [bg, ink] = FIGMA[theme];
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  r.end(url.pathname === '/ui'
    ? html.replace(/<html([^>]*)>/, `<html$1 class="figma-${theme}">`).replace(/<head>/, `<head><style>:root{--figma-color-bg:${bg};--figma-color-text:${ink}}</style>`)
    : `<body style="margin:0"><iframe id="panel" src="/ui?figma=${theme}" style="border:0;width:100vw;height:100vh"></iframe><script>
        addEventListener('message', (e) => { if (e.data && e.data.pluginMessage) toMain(e.data.pluginMessage); });
        window.toPanel = (m) => panel.contentWindow.postMessage({ pluginMessage: m }, '*');</script>`);
});
await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
const browser = await launchWithoutWebFonts(chromium);
// #4647: a call into a busy page fails by name in 60 s, not at the job's timeout.
await boundEvaluates(browser, { ms: 60000, where: () => (lastCheck ? `after "${lastCheck}"` : 'before the first check') });
const page: Page = await browser.newPage({ viewport: { width: 1100, height: 620 }, deviceScaleFactor: SHOT ? 2 : 1, colorScheme: THEME });
page.setDefaultTimeout(8000);
page.on('pageerror', (e) => ok(false, 'the panel raised nothing', String(e).slice(0, 400)));
await page.exposeFunction('toMain', (m: unknown) => ui.onmessage?.(m, {}));
toPanel = (m) => { void page.evaluate((x) => (window as any).toPanel(x), m).catch(() => undefined); };
await page.goto(`${origin}?figma=${THEME}`);
const panel = page.frameLocator('#panel');

/* ── steps 2 to 5 ────────────────────────────────────────────────────────────────────────────────────────────────── */
const has = async (n: number, words: string, what = panel.getByText(words, { exact: true })): Promise<void> => {
  const seen = await what.first().waitFor({ state: 'visible' }).then(() => true, () => false);
  ok(seen, `step ${n}: the panel has "${words}"`);
  if (!seen) finish();
};
const button = (name: string) => panel.getByRole('button', { name, exact: true });
const press = async (n: number, words: string, what = panel.getByText(words, { exact: true }).first()): Promise<void> => { await has(n, words, what); await what.click(); };

/** One of the guides' pictures, at the moment it shows: its words are on screen, and with `--shots` it is taken. */
const taken = new Set<string>();
const picture = async (name: string): Promise<void> => {
  const p = PICTURES.find((x) => x.name === name);
  if (!p) throw new Error(`guide-pictures.ts has no picture "${name}"`);
  taken.add(name);
  await page.setViewportSize({ width: p.size[0], height: p.size[1] });
  await page.mouse.move(5, 5);
  if (SHOT) await page.waitForTimeout(700);
  const frame = p.clip ?? { x: 0, y: 0, width: p.size[0], height: p.size[1] };
  /** Whether the words are wholly inside the frame, read again until they are or five seconds pass: a drawer or a new window
   *  size moves them for a while, and one reading of a moving word says nothing about where it stops. */
  const inFrame = async (words: string): Promise<boolean> => {
    const all = panel.getByText(words, { exact: true }).filter({ visible: true });
    for (const end = Date.now() + 5000; ; await page.waitForTimeout(100)) {
      const boxes = await Promise.all((await all.all()).map((l) => l.boundingBox({ timeout: 1000 }).catch(() => null)));
      if (boxes.some((b) => b && b.x >= frame.x && b.y >= frame.y && b.x + b.width <= frame.x + frame.width && b.y + b.height <= frame.y + frame.height)) return true;
      if (Date.now() > end) return false;
    }
  };
  for (const words of p.shows) ok(await inFrame(words), `the picture "${name}" shows "${words}"`, `it is in ${p.guides.map((g) => `${g}.md`).join(' and ')}: take it again with --shots, and check the words around it`);
  if (SHOT) writeFileSync(join(GUIDES, `img/${name}-${THEME}.png`), await page.screenshot({ clip: frame }));
  await page.setViewportSize({ width: 1100, height: 620 });
};

await has(2, 'Start');
await has(2, 'Start from your brand color');
await picture('start');
const hex = panel.getByLabel('Brand color hex');
await hex.fill('#5b3df5');
await press(3, 'Start from this color', button('Start from this color'));
await has(3, 'Theme');
await press(3, 'Brand');
for (const [label, value] of [['Brand name', 'Acme'], ['Token namespace', 'acme']]) {
  await has(3, label);
  const box = panel.getByLabel(label, { exact: true }).first();
  await box.fill(value);
  await box.press('Tab');
}
await press(3, 'Rename namespace', button('Rename namespace'));
await press(3, 'Rename every token path', button('Rename every token path'));
await has(3, 'Modes');
const mode = (name: string) => panel.getByRole('radio', { name: new RegExp(`^${name}`) });
ok(!(await mode('Dark').count()), 'step 3: Dark is off until the guide turns it on');
await press(3, 'Dark');
await has(3, 'Light', mode('Light'));
await has(3, 'Dark', mode('Dark'));
await has(3, 'Acme');

await press(4, 'Components');
await press(4, 'Button', panel.getByRole('checkbox', { name: 'Add Button to file', exact: true }));
await has(4, 'To add');
const updates = panel.locator('button', { hasText: /^Updates\s*\d+$/ }).first();
await has(4, 'Updates, with a count', updates);

await picture('components');

await press(5, 'Updates', updates);
const drawer = panel.getByRole('dialog');
for (const row of ['Set up file', 'Variables and styles', 'Button', '3 of 3']) await has(5, row, drawer.getByText(row, { exact: true }));
await has(5, 'Set up and update', button('Set up and update'));

await picture('start-here-queue');
await panel.getByRole('button', { name: 'Set up and update', exact: true }).click();
const done = await panel.getByText('File updated', { exact: true }).first().waitFor({ timeout: 60_000 }).then(() => true, () => false);
ok(done, 'step 5: the panel has "File updated"', done ? '' : (await panel.locator('body').innerText()).slice(-400));
ok(await panel.getByText(/^3 of 3 done/).first().isVisible(), 'step 5: "3 of 3 done" is under it');

/* ── step 6: what the file holds ─────────────────────────────────────────────────────────────────────────────────── */
const step6 = steps.get(6) ?? '';
const buttons = pages.find((p) => p.name === '↳ Buttons');
ok(step6.includes('`↳ Buttons`') && !!buttons?.children.some((c: any) => c.type === 'COMPONENT_SET' && c.name === 'button'), 'step 6: the page "↳ Buttons" holds the set `button`', pages.map((p) => p.name).join(', '));
const color = file.collections.find((c: any) => c.name === 'color');
ok(step6.includes('then `color`, then `dark`') && JSON.stringify(color?.modes.map((m: any) => m.name)) === '["light","dark"]', 'step 6: the collection `color` has the modes `light` and `dark`');
const ground = file.vars.find((v: any) => v.name === 'acme/color/background/primary');
ok(step6.includes('`color/background/primary`') && !!ground && new Set(Object.values(ground.valuesByMode).map((v) => JSON.stringify(v))).size === 2, 'step 6: `color/background/primary` starts with the namespace typed in step 3, and differs in dark');

/* ── the guides' other pictures, over the file and the panel this run leaves ────────────────────────────────────────── */
await panel.getByRole('tab', { name: /^History/ }).click();
await picture('history');
await page.keyboard.press('Escape');
await panel.getByRole('button', { name: 'Export', exact: true }).first().click();
await picture('export');
await panel.getByRole('button', { name: 'Docs', exact: true }).first().click();
await picture('style-guides');
await panel.getByRole('switch', { name: /Agent/ }).click();
await panel.getByRole('button', { name: /^Updates/ }).click();
await panel.getByRole('tab', { name: /^History/ }).click();
await picture('agent-on');

const inGuides = readdirSync(GUIDES).filter((f) => f.endsWith('.md')).flatMap((f) => [...readFileSync(join(GUIDES, f), 'utf8').matchAll(/^!\[[^\]]+\]\(img\/([\w-]+)-light\.png\)$/gm)].map((m) => `${m[1]} in ${f.slice(0, -3)}`)).sort();
const listed = PICTURES.flatMap((p) => p.guides.map((g) => `${p.name} in ${g}`)).sort();
ok(JSON.stringify(inGuides) === JSON.stringify(listed), 'the guides show the pictures this run takes', `guides: ${inGuides.join(', ')}; list: ${listed.join(', ')}`);
ok(taken.size === PICTURES.length, `every picture's moment was reached (${taken.size} of ${PICTURES.length})`);
for (const p of PICTURES) ok(['light', 'dark'].every((t) => existsSync(join(GUIDES, `img/${p.name}-${t}.png`))), `the picture "${p.name}" is there in light and dark`);

await browser.close();
server.close();
finish();
