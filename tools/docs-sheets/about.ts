/**
 * PICTURES OF "ABOUT THIS LIBRARY" (#4882): `npx tsx tools/docs-sheets/about.ts <out dir> [brand …]`. Drawn by the plugin's
 * own code into `apps/plugin/docs-shim.ts`, in each of the file's light and dark modes. Not a gate:
 * `apps/plugin/test-library-about.ts` holds what can be asserted.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { wholeFile } from '../../apps/plugin/docs-shim';
import { drawAbout, ABOUT_NS, ABOUT_KEY, type AboutApi } from '../../apps/plugin/src/about-frame';
import { persistInput } from '../../apps/plugin/src/persist-figma';
import { parseDesignMd } from '@prism3/engine';
import { htmlOf } from './html';

const HERE = dirname(fileURLToPath(import.meta.url));
const [out = 'docs-about-out', ...brands] = process.argv.slice(2);
const shots: { name: string; html: string }[] = [];
for (const id of brands.length ? brands : ['harbor', 'aurora']) {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', id, f), 'utf8')));
  const cover = host.page('Cover');
  host.page('↳ File Components');
  host.current = cover;
  const data: Record<string, string> = {};
  const root = { children: host.pages, getSharedPluginData: (n: string, k: string) => data[`${n}/${k}`] ?? '', setSharedPluginData: (n: string, k: string, v: string) => { data[`${n}/${k}`] = v; } };
  persistInput(root, parseDesignMd(readFileSync(join(HERE, '../../packages/engine/examples', `${id}.design.md`), 'utf8')).input);
  await drawAbout(host.api as unknown as AboutApi, root, { updated: '2026-12-28' });
  const frame = cover.children.find((n: { getSharedPluginData(a: string, b: string): string }) => n.getSharedPluginData(ABOUT_NS, ABOUT_KEY));
  // The browser stretches what auto layout stretches.
  for (const n of frame.findAll(() => true)) if (n.layoutAlign === 'STRETCH') n._own.layoutSizingHorizontal = 'FILL';
  const color = host.cols.find((c) => c.name === 'color')!;
  for (const mode of color.modes.slice(0, 2)) {
    cover.setExplicitVariableModeForCollection(color, mode.modeId);
    shots.push({ name: `about-${id}-${mode.name}`, html: `<div style="width:max-content">${htmlOf(host, frame, { 'Clash Display': 'Syne' })}</div>` });
  }
}
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const browser = await chromium.launch();
for (const { name, html } of shots) {
  const p = await browser.newPage({ viewport: { width: 2000, height: 1200 } });
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@500;700&display=swap"><body style="margin:0">${html}`);
  await p.goto(pathToFileURL(resolve(file)).href);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body > *'))!.screenshot({ path: join(out, `${name}.png`) });
  console.log(join(out, `${name}.png`));
}
await browser.close();
