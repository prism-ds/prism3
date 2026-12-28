/**
 * PICTURES OF THE DOCS PARTS AND SHEETS (#4488): `npx tsx tools/docs-sheets/draw.ts <out dir> [brand …]`. Draws with the
 * plugin's own code into `apps/plugin/docs-shim.ts` over a brand's committed emission (`<brand>+arabic` turns Arabic on), then screenshots each node through
 * `html.ts`. Not a gate: a picture is looked at, and `apps/plugin/test-docs-parts.ts` holds what can be asserted.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { animationsOf, arabicFiles, standInComponents, themedFile, wholeFile } from '../../apps/plugin/docs-shim';
import { badgePart, ensureDocsParts, examplePart, headerPart, modesPart, rowPart, sectionPart, specimenPart, stagePart, stripPart, textPart } from '../../apps/plugin/src/docs-parts';
import { planStyleGuide, readCatalog, runStyleGuide } from '../../apps/plugin/src/style-guide';
import { isSheet } from '../../apps/plugin/src/style-guide-sheet';
import { EXAMPLE_BRANDS_JSON, brandTheme, parseDesignMd, resolveAllModes, type BrandInput } from '@prism3/engine';
import { htmlOf } from './html';

const HERE = dirname(fileURLToPath(import.meta.url));
// #6044: a flag is refused, not taken as the output folder: `--help` used to make a folder of that name.
const flag = process.argv.slice(2).find((a) => a.startsWith('-'));
if (flag) {
  const usage = 'usage: npx tsx tools/docs-sheets/draw.ts [<out dir> [<brand> ...]]';
  const help = flag === '--help' || flag === '-h';
  console[help ? 'log' : 'error'](help ? usage : `unknown flag: ${flag} — it takes none but --help\n${usage}`);
  process.exit(help ? 0 : 1);
}
const [out = 'docs-sheets-out', ...brands] = process.argv.slice(2);
/** Fonts no open source serves, and the face that stands in for each. */
const STAND = { 'Clash Display': 'Syne' };

const shots: { name: string; html: string }[] = [];
for (const b of brands.length ? brands : ['harbor', 'aurora', 'aurora+arabic', 'prism3']) {
  const [id, script] = b.split('+'), two = id === 'prism3' ? (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3 : null, input = two ?? parseDesignMd(readFileSync(join(HERE, '../../packages/engine/examples', `${id}.design.md`), 'utf8')).input;
  const files = script ? arabicFiles(brandTheme({ ...input, typography: { ...input.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } })) : {};
  // Prism3's example holds a second brand, which a committed emission doesn't: its file is themed here.
  const host = two ? await themedFile(two) : wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', id, f), 'utf8')));
  host.animations = animationsOf(brandTheme(input));
  const page = host.page('↳ File Components');
  const got = await ensureDocsParts(host.api, page, [headerPart, sectionPart, stagePart, examplePart, rowPart, specimenPart, stripPart, modesPart, badgePart, textPart]);
  if (got.misses.length) console.log(`${b}: not found: ${got.misses.join('; ')}`);
  shots.push({ name: `parts-${b}`, html: `<div style="background:#d4d4d2;padding:40px;display:grid;gap:40px;justify-items:start;width:max-content">${Object.values(got.parts).map((n) => `<div style="background:${b === 'harbor' ? '#E9E9E8' : '#fff'}">${htmlOf(host, n, STAND)}</div>`).join('')}</div>` });

  // The sheets, drawn by a real run. The Overview's card takes a file's own components: here, stand-ins for them.
  standInComponents(host, page);
  for (const n of ['↳ Primitive tokens', '↳ Semantic tokens', '↳ Grids & layouts']) host.page(n);
  const contract = resolveAllModes(brandTheme(input));
  const a = host.api, { catalog } = await readCatalog(a.variables, a.getLocalTextStylesAsync, { effect: a.getLocalEffectStylesAsync, paint: a.getLocalPaintStylesAsync, grid: a.getLocalGridStylesAsync, animation: a.getLocalCustomAnimationStylesAsync });
  const tables = planStyleGuide(catalog, contract).tables.filter(isSheet).map((t) => t.key);
  const started = host.writes;
  const r = await runStyleGuide(host.api, contract, { tables }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(host.api, page as never, want), brand: input.name });
  console.log(`${b}: ${r.tables.map((t) => `${t.title} ${t.status}`).join(', ')}; ${host.writes - started} writes; ${r.misses.join('; ') || 'nothing missed'}`);
  for (const f of host.pages.slice(1).flatMap((p) => p.children)) shots.push({ name: `${f.name.replace(/^Style guide — /, '').toLowerCase().replace(/ /g, '-')}-${b}`, html: htmlOf(host, f, STAND) });
  // The Overview again with its frame in Dark, where the file has that mode.
  const front = host.pages.flatMap((p) => p.children).find((f) => f.name === 'Style guide — Overview'), colors = host.cols.find((c) => c.name === 'color')!, dark = colors.modes.find((m) => m.name === 'dark');
  if (front && dark) { front.setExplicitVariableModeForCollection(colors, dark.modeId); shots.push({ name: `overview-${b}-dark`, html: htmlOf(host, front, STAND) }); }

  // Each stage holds what it is for, an example and the badges, so a caption is seen on its own ground, in Light and in Dark.
  const [stage, example, badge] = [got.parts.stage, got.parts.example, got.parts.badge] as any[], color = host.cols.find((c) => c.name === 'color')!; // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const [i, c] of stage.children.entries()) for (const k of [example.children[i], ...(i ? [] : badge.children)]) c.appendChild(k.createInstance());
  for (const mode of color.modes.slice(0, 2)) {
    stage.setExplicitVariableModeForCollection(color, mode.modeId);
    shots.push({ name: `stages-${b}-${mode.name}`, html: `<div style="width:max-content">${htmlOf(host, stage, STAND)}</div>` });
  }
}
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const browser = await chromium.launch();
await Promise.all(shots.map(async ({ name, html }) => {
  const p = await browser.newPage({ viewport: { width: 2400, height: 1200 } });
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@500;700&family=JetBrains+Mono&family=Noto+Sans+Arabic:wght@400;500;700&display=swap"><body style="margin:0">${html}`);
  await p.goto(pathToFileURL(resolve(file)).href);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('body > *'))!.screenshot({ path: join(out, `${name}.png`) });
}));
await browser.close();
console.log(shots.map((s) => join(out, `${s.name}.png`)).join('\n'));
