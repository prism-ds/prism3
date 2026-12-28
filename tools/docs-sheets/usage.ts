/**
 * PICTURES OF THE USAGE SHEETS (#4488, PR 6): `npx tsx tools/docs-sheets/usage.ts <out dir> [brand/component …]`, and with
 * `today` first in the list, of the panel the plugin draws now, for a before. The set is
 * the engine's own plans (`apps/plugin/plan-set.ts`), the sheets are drawn by the plugin's drawing into `docs-shim.ts`, and
 * a browser lays them out. Its boxes are handed back before the numbered markers go on, as Figma's layout would be. Not a
 * gate: `apps/plugin/test-usage-sheet.ts` holds what can be asserted.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { wholeFile } from '../../apps/plugin/docs-shim';
import { setInDocs } from '../../apps/plugin/plan-set';
import { DOC_BLOCK_DEFS, ensureDocBlock } from '../../apps/plugin/src/doc-block';
import { drawDocPanel, panelModes, panelWidthFor } from '../../apps/plugin/src/doc-panel';
import { planUsage } from '../../apps/plugin/src/usage-plan';
import { drawUsage } from '../../apps/plugin/src/usage-sheet';
import { htmlOf } from './html';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const HERE = dirname(fileURLToPath(import.meta.url));
const [out = 'docs-usage-out', ...rest] = process.argv.slice(2), today = rest[0] === 'today', asked = today ? rest.slice(1) : rest;
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const browser = await chromium.launch();
const names = (id: string): string => componentDefs.find((d) => d.id === id)?.name ?? id;
const shot = async (what: string): Promise<void> => {
  const [brand, id] = what.split('/'), host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8')));
  const page = host.page('Component'), parts = host.page('↳ File Components');
  host.current = page;
  const set = setInDocs(host, page, id, (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand]);
  const { modes, pin } = await panelModes(host.api), plan = planUsage(componentDefs.find((d) => d.id === id)!, { modes, names });
  const tab = await browser.newPage({ viewport: { width: 4700, height: 1400 }, deviceScaleFactor: 1 });
  const show = async (n: Any, name: string): Promise<void> => {
    const file = join(out, `${name}.html`);
    writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono&family=Syne:wght@500;700&display=swap"><style>body{margin:0;width:max-content}</style>${htmlOf(host, n, { 'Clash Display': 'Syne' }, true)}`);
    await tab.goto(pathToFileURL(resolve(file)).href);
    await tab.evaluate(() => document.fonts.ready);
  };
  const layout = async (n: Any): Promise<void> => {
    await show(n, `${brand}-${id}`);
    const boxes = await tab.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-n]')].map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-n')!, [r.x, r.y, r.width, r.height]]; })));
    const walk = (x: Any): void => { const b = boxes[x.id]; if (b) { x._own.absoluteBoundingBox = { x: b[0], y: b[1], width: b[2], height: b[3] }; x._own.width = b[2]; x._own.height = b[3]; } for (const c of x._kids) walk(c); };
    walk(n);
  };
  // The sizes at their laid-out height, which a file's set has and a caption says.
  {
    const sized = plan.sheets.flatMap((s) => s.sections).flatMap((s) => s.stages ?? []).flatMap((g) => g.examples).filter((e) => e.size).map((e) => Object.entries(e.where)[0][1]);
    const some = set._kids.filter((m: Any, i: number) => !i || sized.some((v) => m.name.includes(`size=${v}`))).slice(0, 400);
    const strip = host.node('FRAME'); strip._own.fills = [];
    for (const m of some) strip._kids.push(m);
    Object.assign(strip._own, { layoutMode: 'VERTICAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' });
    await layout(strip);
  }
  if (today) {
    const lib = host.page('Library');
    for (const d of DOC_BLOCK_DEFS) setInDocs(host, lib, d, (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand]);
    set._setParent(page); if (!page._kids.includes(set)) page._kids.push(set);
    await ensureDocBlock(host.api, parts);
    const from = [host.writes, host.reads], o = await drawDocPanel(host.api, set, componentDefs.find((d) => d.id === id)!, { names });
    const panel = page._kids.find((n: Any) => n.name.endsWith(' usage'));
    console.log(`today ${what}: ${1 + panel.findAll(() => true).length} layers, ${panel.findAll((n: Any) => n.type === 'INSTANCE' && !host.instanceAbove(n, false)).length} instances, ${host.writes - from[0]} writes, ${host.reads - from[1]} reads; misses: ${[...o.misses, ...o.skipped].join('; ') || 'none'}`);
    panel._own.width = panelWidthFor(set);   // it widens to fit a stage no host here has laid out
    // What Figma stretches or shares out, said the way the browser is told it.
    for (const n of panel.findAll(() => true)) {
      if (n.layoutAlign === 'STRETCH' && n.parent.layoutMode === 'VERTICAL') n._own.layoutSizingHorizontal = 'FILL';
      if (n.layoutGrow === 1 && n.parent.layoutMode === 'HORIZONTAL') n._own.layoutSizingHorizontal = 'FILL';
      if (n.type === 'TEXT' && n.layoutSizingHorizontal === 'FILL') n._own.textAutoResize = 'HEIGHT';
    }
    const color = host.cols.find((c) => c.name === 'color')!;
    for (const mode of color.modes.slice(0, 2)) {
      page.setExplicitVariableModeForCollection(color, mode.modeId);
      for (const n of panel._kids.filter((x: Any) => /^part /.test(x.name))) n._own.visible = false;   // placed from Figma's layout, which this has none of
      await show(panel, `today-${brand}-${id}-${mode.name}`);
      await (await tab.$(`[data-n="${panel.id}"]`))!.screenshot({ path: join(out, `today-${brand}-${id}-${mode.name}.png`) });
    }
    await tab.close();
    return;
  }
  const at = [host.writes, host.reads, performance.now()];
  const d = await drawUsage(host.api, parts, set, plan, { modes: pin, links: Object.fromEntries(componentDefs.map((x) => [x.id, 'x'])), brand: brand === 'harbor' ? 'Harbor' : 'Aurora' });
  const cost = [host.writes - at[0], host.reads - at[1], Math.round(performance.now() - at[2])], frame = d.frame as Any;
  // Twice: a marker grows its stage, which moves what it points at.
  for (const pass of [1, 2]) { await layout(frame); if (pass === 1) { await d.mark(); for (const n of frame.findAll((x: Any) => /^part \d+$/.test(x.name))) n.remove(); } }
  const marked = await d.mark();
  console.log(`${what}: ${1 + frame.findAll(() => true).length} layers, ${frame.findAll((n: Any) => n.type === 'INSTANCE' && !host.instanceAbove(n, false)).length} instances, ${marked} markers, ${cost[0]} writes, ${cost[1]} reads, ${cost[2]} ms; misses: ${d.misses.join('; ') || 'none'} ${d.grounds.join('; ')}`);
  const color = host.cols.find((c) => c.name === 'color')!;
  for (const mode of color.modes.slice(0, 2)) {
    page.setExplicitVariableModeForCollection(color, mode.modeId);
    await show(frame, `${brand}-${id}-${mode.name}`);
    for (const s of frame._kids) await (await tab.$(`[data-n="${s.id}"]`))!.screenshot({ path: join(out, `${brand}-${id}-${s.name.toLowerCase()}-${mode.name}.png`) });
  }
  await tab.close();
};
await Promise.all((asked.length ? asked : ['harbor/button', 'aurora/text-field', 'harbor/dialog', 'aurora/divider']).map(shot));
await browser.close();
