/**
 * PICTURES OF THE USAGE SHEETS (#4488, PR 6): `npx tsx tools/docs-sheets/usage.ts <out dir> [brand/component …]`, and with
 * `before` first in the list, of the panel the sheets replaced (`apps/plugin/older-usage-panel.ts`), or `place`, of
 * a component's page before and after an Update file over a panel somebody wrote in, or `words`, of sheets with a brand's own words in
 * their places (#7135), after an update. The set is
 * the engine's own plans (`apps/plugin/plan-set.ts`), the sheets are drawn by the plugin's drawing into `docs-shim.ts`, and
 * a browser lays them out. Its boxes are handed back before the numbered markers go on, as Figma's layout would be. Not a
 * gate: `apps/plugin/test-usage-sheet.ts` holds what can be asserted.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput } from '@prism3/engine';
import { RTL_CHOICES, componentDefs } from '@prism3/engine/components';
import { arabicFiles, wholeFile } from '../../apps/plugin/docs-shim';
import { setInDocs, turnedInDocs } from '../../apps/plugin/plan-set';
import { DOC_BLOCK_DEFS, ensureDocBlock } from '../../apps/plugin/src/doc-block';
import { drawOlderPanel, panelWidthFor } from '../../apps/plugin/older-usage-panel';
import { usageModes } from '../../apps/plugin/src/doc-panel';
import { placeOf, placesOn } from '../../apps/plugin/src/brand-words';
import { planUsage } from '../../apps/plugin/src/usage-plan';
import { FIT_SENTENCE } from '../../apps/plugin/src/text-fit';
import { RTL_SAMPLES } from '../../apps/plugin/src/rtl-samples';
import { drawUsage } from '../../apps/plugin/src/usage-sheet';
import { drawDocPanel } from '../../apps/plugin/src/usage-draw';
import { settleEarlier } from '../../apps/plugin/src/sheet-place';
import { htmlOf } from './html';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const HERE = dirname(fileURLToPath(import.meta.url));
const [out = 'docs-usage-out', ...rest] = process.argv.slice(2), before = rest[0] === 'before', place = rest[0] === 'place', words = rest[0] === 'words', asked = before || place || words ? rest.slice(1) : rest;
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const browser = await chromium.launch();
const names = (id: string): string => componentDefs.find((d) => d.id === id)?.name ?? id;
const pinOf = (host: Any): Any => { const c = host.cols.find((x: Any) => x.name === 'script'); return { collection: c, modeId: c.modes.find((m: Any) => m.name === 'arabic').modeId }; };
const shot = async (what: string): Promise<void> => {
  // `aurora+arabic` turns Arabic on, with the component's right-to-left set where a brand can have one.
  const [whose, id] = what.split('/'), [brand, script] = whose.split('+'), plain = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand], lists = !!script && id in RTL_CHOICES;
  const input = (script ? { ...plain, id: whose, typography: { ...plain.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, ...(lists ? { rtlComponents: [id] } : {}) } : plain) as BrandInput, files = script ? arabicFiles(brandTheme(input)) : {};
  const host = wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8')));
  const page = host.page('Component'), parts = host.page('↳ File Components');
  host.current = page;
  const set = setInDocs(host, page, id, input), turned = lists ? turnedInDocs(host, page, `rtl/${id}`, input) : undefined, name = `${whose}-${id}`;
  const { modes, pin } = await usageModes(host.api), plan = planUsage(componentDefs.find((d) => d.id === id)!, { modes, names, ...(script ? { rtl: (x: string) => lists && x === id } : {}) });
  const tab = await browser.newPage({ viewport: { width: 4700, height: 1400 }, deviceScaleFactor: 1 });
  const show = async (n: Any, name: string): Promise<void> => {
    const file = join(out, `${name}.html`);
    writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono&family=Syne:wght@500;700&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap"><style>body{margin:0;width:max-content}</style>${htmlOf(host, n, { 'Clash Display': 'Syne' }, true)}`);
    await tab.goto(pathToFileURL(resolve(file)).href);
    await tab.evaluate(() => document.fonts.ready);
  };
  const layout = async (n: Any): Promise<void> => {
    await show(n, name);
    const boxes = await tab.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-n]')].map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-n')!, [r.x, r.y, r.width, r.height]]; })));
    const walk = (x: Any): void => { const b = boxes[x.id]; if (b) { x._own.absoluteBoundingBox = { x: b[0], y: b[1], width: b[2], height: b[3] }; x._own.width = b[2]; x._own.height = b[3]; } for (const c of x._kids) walk(c); };
    walk(n);
  };
  // The variants as they're laid out: a caption says a size's height, and a grid runs by how wide they are.
  {
    const some = [...set._kids];
    const strip = host.node('FRAME'); strip._own.fills = [];
    for (const m of some) strip._kids.push(m);
    Object.assign(strip._own, { layoutMode: 'VERTICAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' });
    await layout(strip);
    if (turned) { strip._kids.splice(0, strip._kids.length, ...turned._kids); await layout(strip); }
  }
  if (before) {
    const lib = host.page('Library');
    for (const d of DOC_BLOCK_DEFS) setInDocs(host, lib, d, (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand]);
    set._setParent(page); if (!page._kids.includes(set)) page._kids.push(set);
    await ensureDocBlock(host.api, parts);
    const from = [host.writes, host.reads], o = await drawOlderPanel(host.api, set, componentDefs.find((d) => d.id === id)!, { names });
    const panel = page._kids.find((n: Any) => n.name.endsWith(' usage'));
    console.log(`before ${what}: ${1 + panel.findAll(() => true).length} layers, ${panel.findAll((n: Any) => n.type === 'INSTANCE' && !host.instanceAbove(n, false)).length} instances, ${host.writes - from[0]} writes, ${host.reads - from[1]} reads; misses: ${[...o.misses, ...o.skipped].join('; ') || 'none'}`);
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
      await show(panel, `before-${brand}-${id}-${mode.name}`);
      await (await tab.$(`[data-n="${panel.id}"]`))!.screenshot({ path: join(out, `before-${brand}-${id}-${mode.name}.png`) });
    }
    await tab.close();
    return;
  }
  if (place) {
    const lib = host.page('Library'), brandInput = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand];
    for (const d of DOC_BLOCK_DEFS) setInDocs(host, lib, d, brandInput);
    set._setParent(page); if (!page._kids.includes(set)) page._kids.push(set);
    await ensureDocBlock(host.api, parts);
    const def = componentDefs.find((d) => d.id === id)!, lay = async (): Promise<void> => { for (const n of [...page._kids]) await layout(n); };
    // A set's variants in rows, as the plugin's own layout is no part of this.
    Object.assign(set._own, { layoutMode: 'VERTICAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', itemSpacing: 24, x: 0, y: 0 });
    await lay();
    await drawOlderPanel(host.api, set, def, { names });
    const panel = page._kids.find((n: Any) => n.name.endsWith(' usage'));
    panel._own.width = panelWidthFor(set);
    const line = panel.findAll((n: Any) => n.type === 'TEXT' && n.name === 'text' && String(n.characters).length > 20)[0];
    line._own.characters = 'Our own words: ask the brand team before using this one.';
    const whole = async (name: string): Promise<void> => {
      await lay();
      settleEarlier(page);
      await show(page, name);
      await tab.setViewportSize({ width: 4800, height: Math.ceil(Math.max(...page._kids.map((n: Any) => n.y + n.height))) + 80 });
      await tab.screenshot({ path: join(out, `${name}.png`) });
    };
    await whole(`place-before-${brand}-${id}`);
    await drawDocPanel(host.api, set, def, { names });
    await whole(`place-after-${brand}-${id}`);
    await tab.close();
    return;
  }
  /** A brand's words in each place, as an agent would write them (`docs/50-brand-words-on-docs-sheets.md`). Made up, and the Arabic is a sample. */
  if (words) {
    const def = componentDefs.find((d) => d.id === id)!, draw = async (): Promise<Any> => { const o = await drawDocPanel(host.api, set, def, { names }); if (o.kept.length) throw new Error(o.kept.join()); return page._kids.find((n: Any) => / usage$/.test(n.name)); };
    let sheets = await draw();
    const fonts = (n: Any): void => { for (const t of n.findAll((x: Any) => x.type === 'TEXT')) host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); }, put = (i: Any, say: Record<string, string>): Any => { fonts(i); i.setProperties(Object.fromEntries(Object.entries(say).map(([k, v]) => [Object.keys(i.componentProperties).find((x) => x.split('#')[0] === k)!, v]))); return i; };
    const part = (name: string, variant?: string): Any => { const p = parts._kids.find((n: Any) => n.name === name); return (variant ? p.children.find((v: Any) => v.name === variant) : p).createInstance(); };
    const spot = (x: string): Any => placesOn(sheets).find((p) => placeOf(p) === x), arabic = id === 'text-field';
    for (const [x, say] of Object.entries(arabic ? { about: 'حقل لكتابة إجابة قصيرة، مثل الاسم أو البريد.', use: 'للإجابات التي لا تزيد عن سطر واحد.' } : { about: 'Buttons start an action, like booking a berth or paying a bill. To take someone to another page, use a link.', use: 'One filled button on each screen, for the step that matters most.\nOutline for the step beside it, like Save for later.', avoid: 'Moving to another page: use a link.\nTurning a setting on or off: use a switch.' })) {
      const note = put(spot(x).children[0], { Description: say }), t = note.findAll((n: Any) => n.name === 'Description')[0];
      if (say.includes('\n')) t.setRangeListOptions(0, say.length, { type: 'UNORDERED' }); else delete t._own._list;
      delete t._own._runs;
    }
    const own = spot('examples');
    own.appendChild(put(part('_Docs-section'), arabic ? { Title: 'In this brand', Description: 'Real labels, in Arabic.' } : { Title: 'In Harbor', Description: 'How Harbor words its buttons.' }));
    const stage = part('_Docs-stage', 'Surface=default').detachInstance();
    own.appendChild(stage);
    for (const label of arabic ? ['الاسم'] : ['Book a berth', 'Pay the bill']) { const i = set.children[0].createInstance(); fonts(i); i.findAll((n: Any) => n.type === 'TEXT')[0].characters = label; stage.appendChild(i); }
    own.appendChild(put(part('_Docs-row', 'Type=plain'), { Name: 'Length', 'Value 1': '20 characters or fewer, so a translation still fits on a phone.' }));
    own.visible = true;
    sheets = await draw();
    const color = host.cols.find((c) => c.name === 'color')!;
    for (const mode of color.modes.slice(0, 2)) {
      page.setExplicitVariableModeForCollection(color, mode.modeId);
      await show(sheets, `words-${brand}-${id}-${mode.name}`);
      for (const s of sheets._kids) await (await tab.$(`[data-n="${s.id}"]`))!.screenshot({ path: join(out, `words-${brand}-${id}-${s.name.toLowerCase()}-${mode.name}.png`) });
    }
    await tab.close();
    return;
  }
  // How wide each start of the sample sentence is in each face at each size (Inter sets tighter as it gets bigger), asked of the browser once: the host's answer to how wide a text came out.
  {
    const starts = [FIT_SENTENCE, RTL_SAMPLES[FIT_SENTENCE]].flatMap((s) => s.split(' ').map((_, i, all) => all.slice(0, i + 1).join(' '))), faces = [...new Set([set, ...(turned ? [turned] : [])].flatMap((s) => s.findAll((n: Any) => n.type === 'TEXT')).map((t: Any) => JSON.stringify([t.fontName, t.fontSize])))] as string[];
    const weight = (style: string): number => ({ Thin: 100, Light: 300, Regular: 400, Medium: 500, 'Semi Bold': 600, SemiBold: 600, Bold: 700 } as Record<string, number>)[style] ?? 400;
    await show(set, `${name}-faces`);
    const wide = await tab.evaluate(async (ask) => {
      const c = document.createElement('canvas').getContext('2d')!, out: Record<string, number> = {};
      for (const { key, font, words } of ask) { await document.fonts.load(font, words); c.font = font; out[key] = c.measureText(words).width; }
      return out;
    }, faces.flatMap((f) => { const [{ family, style }, size] = JSON.parse(f); return starts.map((words) => ({ key: `${f} ${words}`, font: `${weight(style)} ${size}px '${family === 'Clash Display' ? 'Syne' : family}', sans-serif`, words })); }));
    host.measure = (o: Any) => { const ls = o.letterSpacing, each = wide[`${JSON.stringify([o.fontName, o.fontSize])} ${o.characters}`]; return each === undefined ? 100 : each + String(o.characters).length * (ls?.unit === 'PERCENT' ? ls.value / 100 * o.fontSize : Number(ls?.value ?? 0)); };
  }
  const at = [host.writes, host.reads, performance.now()];
  const d = await drawUsage(host.api, parts, set, plan, { modes: pin, links: Object.fromEntries(componentDefs.filter((x) => !x.figmaProperties?.emitAsComponents).map((x) => [x.id, 'x'])), brand: brand === 'harbor' ? 'Harbor' : 'Aurora', specs: true,
    ...(turned ? { turned: { set: turned, pin: pinOf(host) } } : {}) });
  const cost = [host.writes - at[0], host.reads - at[1], Math.round(performance.now() - at[2])], frame = d.frame as Any;
  // Twice: a marker grows its stage, which moves what it points at.
  for (const pass of [1, 2]) { await layout(frame); if (pass === 1) { await d.mark(); for (const n of frame.findAll((x: Any) => /^part \d+$/.test(x.name))) n.remove(); } }
  const marked = await d.mark();
  console.log(`${what}: ${1 + frame.findAll(() => true).length} layers, ${frame.findAll((n: Any) => n.type === 'INSTANCE' && !host.instanceAbove(n, false)).length} instances, ${marked} markers, ${cost[0]} writes, ${cost[1]} reads, ${cost[2]} ms; misses: ${d.misses.join('; ') || 'none'} ${d.grounds.join('; ')}`);
  const color = host.cols.find((c) => c.name === 'color')!;
  for (const mode of color.modes.slice(0, 2)) {
    page.setExplicitVariableModeForCollection(color, mode.modeId);
    await show(frame, `${name}-${mode.name}`);
    for (const s of frame._kids) await (await tab.$(`[data-n="${s.id}"]`))!.screenshot({ path: join(out, `${name}-${s.name.toLowerCase()}-${mode.name}.png`) });
  }
  await tab.close();
};
await Promise.all((asked.length ? asked : ['harbor/button', 'aurora/text-field', 'aurora+arabic/text-field', 'harbor/dialog', 'aurora/divider']).map(shot));
await browser.close();
