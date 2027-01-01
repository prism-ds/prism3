/**
 * PICTURES OF A COMPONENT'S SHEET (#4365 PR 3): `npx tsx tools/docs-sheets/component-sheet.ts <out dir> [component …]`. `harbor/button` draws the whole sheet, `harbor/button/agents` its last sections (`aurora+arabic/…` with Arabic),
 * as it stands beside its usage, and a name alone the right-to-left section, with Arabic. A component is built
 * by the plugin's own executor in the component stand-in, read, and planned by the panel's code; the sheet is drawn by the
 * plugin's drawing into `docs-shim.ts`, over a brand's committed emission, and laid out by a browser. The browser's boxes
 * are handed back before the measurements are drawn, as Figma's layout would be. Not a gate: `test-component-sheet.ts` is.
 */
import '../../apps/plugin/fast-yield';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput } from '@prism3/engine';
import { buildBoth, copySet } from '../../apps/plugin/both-ways';
import { arabicFiles, DocsHost, wholeFile } from '../../apps/plugin/docs-shim';
import { plansFor } from '../../apps/plugin/sheet-harness';
import { hostOf } from '../../apps/plugin/read-compare';
import { readFacts } from '../../apps/plugin/src/component-facts';
import { readRecords } from '../../apps/plugin/src/component-records';
import { drawSheet } from '../../apps/plugin/src/component-sheet';
import { AGENT_WORDS, RTL_WORDS } from '../../apps/plugin/src/component-sheet-plan';
import { planFor } from '../../apps/plugin/src/ui/component-sheet';
import { RTL_CHOICES } from '@prism3/engine/components';
import { foreignChip } from '../../apps/plugin/sheet-fixture';
import { htmlOf } from './html';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../packages/engine/out/figma');
const [out = 'component-sheet-out', ...only] = process.argv.slice(2);
const json = (b: string) => (f: string): Any => JSON.parse(readFileSync(join(OUT, b, f), 'utf8'));
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2300, height: 1400 }, deviceScaleFactor: 1 });
const show = async (html: string, name: string): Promise<void> => {
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@500;700&family=JetBrains+Mono&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap"><style>body{margin:0;width:max-content}</style><div id="sheet">${html}</div>`);
  await page.goto(pathToFileURL(resolve(file)).href);
  await page.evaluate(() => document.fonts.ready);
};
const STAND = { 'Clash Display': 'Syne', Menlo: 'JetBrains Mono' };
/** A brand's numbers by the tail of their variable's name, to lay the component's copy out with. */
const numbers = (b: string): Map<string, number> => new Map(['core.dimension.json', 'space.json', 'radius.json', 'size.json', 'border-width.json', 'icon.json', 'control.json'].flatMap((f) => { try { return (json(b)(f).variables as Any[]).map((v): [string, number] => [String(v.name).split('/').slice(1).join('/'), Number(v.value)]); } catch { return []; } }));

const shoot = async (name: string, host: DocsHost, m: Parameters<typeof planFor>[0], set: Any, turned: { set: Any; pin: Any } | undefined, ids: (id: string) => string | undefined, px: Map<string, number>, modes: readonly (readonly [string, Any])[], only?: readonly string[]): Promise<void> => {
  const parts = host.page('↳ File Components'), specs = host.page('Specs'), plan = planFor(m);
  host.current = specs;
  let sheet: Any = null;
  /** Each copy's padding once its labels are in: Figma moves the copy as it grows, so the sheet is drawn a second time with it. */
  let pads: Any[] | null = null;
  const PADS = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'], held = (n: Any): Any[] => n.findAll((x: Any) => x.type === 'FRAME' && x._kids.some((k: Any) => k.type === 'INSTANCE' && [set, turned?.set].includes(k.mainComponent?.parent ?? k.mainComponent)));
  const at = (of: Any, name: string): Any => (of.type === 'COMPONENT_SET' ? of.children.find((c: Any) => c.name === name) : of);
  /** Lay the sheet out in the browser and give every node its box. */
  const layout = async (): Promise<void> => {
    sheet = specs.children[0];
    if (pads) held(sheet).forEach((x, i) => Object.assign(x._own, pads![i]));
    await show(htmlOf(host, sheet, STAND, true), name);
    const boxes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-n]')].map((e) => { const r = e.getBoundingClientRect(), words = document.createRange(); words.selectNodeContents(e); const i = words.getBoundingClientRect(); return [e.getAttribute('data-n')!, [r.x, r.y, r.width, r.height, i.x, i.width]]; })));
    const walk = (n: Any): void => { const b = boxes[n.id]; if (b) { n._own.absoluteBoundingBox = { x: b[0], y: b[1], width: b[2], height: b[3] }; if (n.type === 'TEXT') n._own.absoluteRenderBounds = { x: b[4], y: b[1], width: b[5], height: b[3] }; n._own.width = b[2]; n._own.height = b[3]; } for (const k of n._kids) walk(k); };
    walk(sheet);
  };
  const resolved = (node: Any, id: string, hop = 0): Any => { const v = host.vars.find((x) => x.id === id), col = host.cols.find((c) => c.id === v?.variableCollectionId); if (!v || !col || hop > 9) return null; let mode = col.defaultModeId; for (let p = node; p; p = p.parent) if (p.explicitVariableModes?.[col.id]) { mode = p.explicitVariableModes[col.id]; break; } const raw = v.valuesByMode[mode] as Any; return raw?.type === 'VARIABLE_ALIAS' ? resolved(node, raw.id, hop + 1) : raw; };
  const rows = plan.sections.reduce((n, s) => n + s.tables.reduce((k, t) => k + t.rows.length, 0), 0);
  for (const [mode, pin] of modes) for (const pass of [1, 2]) {
    let paused = 0;
    for (const n of [...specs.children]) n.remove();
    // A measurement's label, which is made after the layout, at about its real size.
    const api = host.api, createText = (): Any => { const t = host.api.createText(); if (paused > rows) { t._own.height = 13; Object.defineProperty(t._own, 'width', { configurable: true, enumerable: true, get: () => String(t._own.characters).length * 5.3, set: () => undefined }); } return t; };
    // The sheet's own mode, set on its page as a person would, so every hex is the one its swatch shows.
    if (pin) specs.setExplicitVariableModeForCollection(pin.collection, pin.modeId);
    const r = await drawSheet({ ...api, createText }, specs, parts, plan, {
      member: (name) => at(set, name), tabs: ['Overview', 'Guidance', 'Specs'],
      ...(turned ? { turned: { member: (name: string) => at(turned.set, name), pin: turned.pin } } : {}),
      variable: async (id) => { const t = ids(id), v = host.vars.find((x) => x.id === id || (t && x.name.endsWith(`/${t}`))); return v ? { ...v, resolveForConsumer: (n: Any) => ({ value: resolved(n, v.id) }) } as Any : null; },
      pause: async () => { if (++paused === rows + 1) await layout(); },
    });
    if (pass === 1) { pads = held(r.sheet).map((st) => Object.fromEntries(PADS.map((k) => [k, st[k]]))); continue; }
    if (r.misses.length || r.undrawn) console.log(`${name} ${mode}: ${r.undrawn} undrawn; ${r.misses.join('; ')}`);
    await show(htmlOf(host, r.sheet, STAND, !!only), `${name}-${mode}`);
    // `only`: from the first section named to the last, for a picture somebody can read.
    const from = only?.flatMap((x) => r.sheet!.findAll!((n) => n.name === x && n.type === 'FRAME').slice(0, 1)) ?? [], whole = (await (await page.$('#sheet'))!.boundingBox())!, boxes = await Promise.all(from.map(async (f) => (await (await page.$(`[data-n="${f.id}"]`))!.boundingBox())!)), box = boxes.length ? { ...boxes[0], height: boxes.at(-1)!.y + boxes.at(-1)!.height - boxes[0].y } : whole;
    await page.screenshot({ fullPage: true, clip: from.length ? { x: box.x - 40, y: box.y - 40, width: box.width + 80, height: box.height + 80 } : whole, path: join(out, `${name}-${mode}.png`) });
    console.log(join(out, `${name}-${mode}.png`));
  }
};

/** Our components, each with a brand, or the ones named, with Arabic; `arabic` turns Arabic on and lists the component where a brand can, and shows the section that adds (#5510). */
for (const [b, id, arabic, last] of only.length ? only.map((x): [string, string, boolean, boolean?] => { const [b, id, part] = x.split('/'); return id ? [b.replace('+arabic', ''), id, b.endsWith('+arabic'), part === 'agents'] : ['aurora', x, true]; }) : [['aurora', 'button', false], ['aurora', 'text-field', true], ['aurora', 'password-field', true], ['aurora', 'card-number-field', true], ['aurora', 'slider', true], ['aurora', 'button', true]] as [string, string, boolean, boolean?][]) {
  const own = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[b], px = numbers(b), lists = arabic && id in RTL_CHOICES;
  const brand = (arabic ? { ...own, typography: { ...own.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, ...(lists ? { rtlComponents: [id] } : {}) } : own) as BrandInput;
  const f = await buildBoth(id, brand, Object.fromEntries(px)), set = f.set(id), rtl = lists ? f.set(`rtl/${id}`) : undefined;
  const names = await hostOf(f.shim), tails = new Map<string, string>((await f.shim.variables.getLocalVariablesAsync()).map((v: Any) => [v.id, String(v.name).split('/').slice(1).join('/')]));
  const facts = await readFacts(set, names);
  // The stand-in keeps a binding and not the number it gives; Figma's layer holds both.
  for (const m of facts.members) { const fill = (n: Any): void => { for (const [k, id] of Object.entries((n.bound ?? {}) as Record<string, string>)) { const v = px.get(tails.get(id) ?? ''); if (v !== undefined) (n.px ??= {})[k] = v; } (n.kids ?? []).forEach(fill); }; fill(m.root); }
  for (const v of Object.values(facts.vars)) if (v) v.name = `${b}/${v.name.split('/').slice(1).join('/')}`;
  const files = arabic ? arabicFiles(brandTheme(brand)) : {}, records = await readRecords(set, (d) => plansFor(d, brand)), host = wholeFile((f) => files[f] ?? json(b)(f));
  const color = host.cols.find((c) => c.name === 'color')!, script = host.cols.find((c) => c.name === 'script'), pin = script && { collection: script, modeId: script.modes.find((m) => m.name === 'arabic')!.modeId };
  const how = { tail: (id: string) => tails.get(id), px };
  await shoot(`${id}-${b}${arabic ? '-rtl' : ''}${last ? '-agents' : ''}`, host, { type: 'sheet-facts', id: 1, facts, records, brand, written: [], ...(rtl ? { turned: { name: rtl.name, members: rtl.children.map((c: Any) => c.name) } } : {}) },
    copySet(host, set, how), rtl && { set: copySet(host, rtl, how, pin), pin }, how.tail, px, color.modes.slice(0, 2).map((m) => [m.name, { collection: color, modeId: m.modeId }] as const), last ? [AGENT_WORDS.title, AGENT_WORDS.data] : arabic ? [RTL_WORDS.title] : undefined);
}
// A component Prism3 didn't make, in a file with no brand.
if (!only.length) {
  const { set, host: names } = foreignChip(), facts = await readFacts(set, names), host = new DocsHost();
  await shoot('someone-elses', host, { type: 'sheet-facts', id: 2, facts, records: await readRecords(set, () => null), brand: null, written: [] }, copySet(host, set, { tail: () => undefined, px: new Map() }), undefined, () => undefined, new Map(), [['light', null]]);
}
await browser.close();
