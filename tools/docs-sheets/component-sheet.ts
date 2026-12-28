/**
 * PICTURES OF A COMPONENT'S SHEET (#4365 PR 3): `npx tsx tools/docs-sheets/component-sheet.ts <out dir>`. A component is built
 * by the plugin's own executor in the component stand-in, read, and planned by the panel's code; the sheet is drawn by the
 * plugin's drawing into `docs-shim.ts`, over a brand's committed emission, and laid out by a browser. The browser's boxes
 * are handed back before the measurements are drawn, as Figma's layout would be. Not a gate: `test-component-sheet.ts` is.
 */
import '../../apps/plugin/fast-yield';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { brandFile, DocsHost } from '../../apps/plugin/docs-shim';
import { buildSet, plansFor } from '../../apps/plugin/sheet-harness';
import { hostOf } from '../../apps/plugin/read-compare';
import { readFacts } from '../../apps/plugin/src/component-facts';
import { readRecords } from '../../apps/plugin/src/component-records';
import { drawSheet } from '../../apps/plugin/src/component-sheet';
import { RTL_WORDS } from '../../apps/plugin/src/component-sheet-plan';
import { planFor } from '../../apps/plugin/src/ui/component-sheet';
import { foreignChip } from '../../apps/plugin/sheet-fixture';
import { htmlOf } from './html';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../packages/engine/out/figma');
const [out = 'component-sheet-out'] = process.argv.slice(2);
const json = (b: string) => (f: string): Any => JSON.parse(readFileSync(join(OUT, b, f), 'utf8'));
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2300, height: 1400 }, deviceScaleFactor: 1 });
const show = async (html: string, name: string): Promise<void> => {
  const file = join(out, `${name}.html`);
  writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@500;700&display=swap"><style>body{margin:0;width:max-content}</style><div id="sheet">${html}</div>`);
  await page.goto(pathToFileURL(resolve(file)).href);
  await page.evaluate(() => document.fonts.ready);
};
const STAND = { 'Clash Display': 'Syne' };
/** A brand's numbers by the tail of their variable's name, to lay the component's copy out with. */
const numbers = (b: string): Map<string, number> => new Map(['core.dimension.json', 'space.json', 'radius.json', 'size.json', 'border-width.json'].flatMap((f) => { try { return (json(b)(f).variables as Any[]).map((v): [string, number] => [String(v.name).split('/').slice(1).join('/'), Number(v.value)]); } catch { return []; } }));

/** `n` and its layers copied into the sheet's file as a component, each bound number at the brand's value and each paint bound there. */
const copyInto = (host: DocsHost, n: Any, tail: (id: string) => string | undefined, px: Map<string, number>, top = true): Any => {
  const c = host.node(top ? 'COMPONENT' : n.type === 'TEXT' ? 'TEXT' : 'FRAME'), o = c._own;
  Object.assign(o, { name: n.name, visible: n.visible !== false, clipsContent: false, fills: [], strokes: [] });
  for (const k of ['layoutMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'itemSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'cornerRadius', 'strokeWeight', 'width', 'height', 'minWidth', 'minHeight', 'layoutPositioning']) if (n[k] !== undefined && typeof n[k] !== 'symbol') o[k] = n[k];
  for (const [k, v] of Object.entries((n.boundVariables ?? {}) as Record<string, { id: string }>)) { const value = v?.id ? px.get(tail(v.id) ?? '') : undefined; if (value !== undefined) o[k === 'topLeftRadius' ? 'cornerRadius' : k === 'strokeTopWeight' ? 'strokeWeight' : k] = value; }
  for (const k of ['fills', 'strokes']) o[k] = (Array.isArray(n[k]) ? n[k] : []).map((p: Any) => { const t = p.boundVariables?.color && tail(p.boundVariables.color.id), v = t && host.vars.find((x) => x.name.endsWith(`/${t}`)); return v ? { ...p, opacity: 1, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } } } : p; });
  if (n.width === undefined) Object.assign(o, { width: 12, height: 12 });
  if (n.type === 'TEXT') Object.assign(o, { characters: n.characters || 'Label', fontName: { family: 'Inter', style: 'Semi Bold' }, fontSize: 16, lineHeight: { unit: 'PIXELS', value: 20 }, textAutoResize: 'WIDTH_AND_HEIGHT' });
  else if (top || n.layoutMode === 'HORIZONTAL') Object.assign(o, { layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' });
  for (const k of n.type === 'INSTANCE' ? [] : n.children ?? []) { const x = copyInto(host, k, tail, px, false); c._kids.push(x); x._setParent(c); }
  return c;
};

const shoot = async (name: string, host: DocsHost, m: Parameters<typeof planFor>[0], members: Any[], ids: (id: string) => string | undefined, px: Map<string, number>, modes: readonly (readonly [string, Any])[], only?: string): Promise<void> => {
  const parts = host.page('↳ File Components'), specs = host.page('Specs'), plan = planFor(m);
  host.current = specs;
  let sheet: Any = null;
  /** The stage's padding once its labels are in: Figma moves the copy as it grows, so the sheet is drawn a second time with it. */
  let pads: Any = null;
  const PADS = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'], stageOf = (n: Any): Any => n.findAll((x: Any) => x.type === 'FRAME' && x.name === 'Surface=default')[0] ?? n.findAll((x: Any) => x._kids.some((k: Any) => k.type === 'INSTANCE' && k.mainComponent === members[0]))[0];
  /** Lay the sheet out in the browser and give every node its box. */
  const layout = async (): Promise<void> => {
    sheet = specs.children[0];
    if (pads) Object.assign(stageOf(sheet)._own, pads);
    await show(htmlOf(host, sheet, STAND, true), name);
    const boxes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-n]')].map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('data-n')!, [r.x, r.y, r.width, r.height]]; })));
    const walk = (n: Any): void => { const b = boxes[n.id]; if (b) { n._own.absoluteBoundingBox = { x: b[0], y: b[1], width: b[2], height: b[3] }; n._own.width = b[2]; n._own.height = b[3]; } for (const k of n._kids) walk(k); };
    walk(sheet);
  };
  const resolved = (node: Any, id: string, hop = 0): Any => { const v = host.vars.find((x) => x.id === id), col = host.cols.find((c) => c.id === v?.variableCollectionId); if (!v || !col || hop > 9) return null; let mode = col.defaultModeId; for (let p = node; p; p = p.parent) if (p.explicitVariableModes?.[col.id]) { mode = p.explicitVariableModes[col.id]; break; } const raw = v.valuesByMode[mode] as Any; return raw?.type === 'VARIABLE_ALIAS' ? resolved(node, raw.id, hop + 1) : raw; };
  const rows = plan.sections.reduce((n, s) => n + s.tables.reduce((k, t) => k + t.rows.length, 0), 0);
  for (const [mode, pin] of modes) for (const pass of [1, 2]) {
    let at = 0;
    for (const n of [...specs.children]) n.remove();
    // A measurement's label, which is made after the layout, at about its real size.
    const api = host.api, createText = (): Any => { const t = host.api.createText(); if (at > rows) { t._own.height = 13; Object.defineProperty(t._own, 'width', { configurable: true, enumerable: true, get: () => String(t._own.characters).length * 5.3, set: () => undefined }); } return t; };
    // The sheet's own mode, set on its page as a person would, so every hex is the one its swatch shows.
    if (pin) specs.setExplicitVariableModeForCollection(pin.collection, pin.modeId);
    const r = await drawSheet({ ...api, createText }, specs, parts, plan, {
      member: () => members[0],
      variable: async (id) => { const t = ids(id), v = host.vars.find((x) => x.id === id || (t && x.name.endsWith(`/${t}`))); return v ? { ...v, resolveForConsumer: (n: Any) => ({ value: resolved(n, v.id) }) } as Any : null; },
      pause: async () => { if (++at === rows + 1) await layout(); },
    });
    if (pass === 1) { const st = stageOf(r.sheet); pads = Object.fromEntries(PADS.map((k) => [k, st[k]])); continue; }
    if (r.misses.length || r.undrawn) console.log(`${name} ${mode}: ${r.undrawn} undrawn; ${r.misses.join('; ')}`);
    await show(htmlOf(host, r.sheet, STAND, !!only), `${name}-${mode}`);
    // `only`: from the section of this name to the end, for a picture somebody can read.
    const from = only && r.sheet!.findAll!((n) => n.name === only && n.type === 'FRAME')[0], whole = (await (await page.$('#sheet'))!.boundingBox())!, box = from ? (await (await page.$(`[data-n="${from.id}"]`))!.boundingBox())! : whole;
    await page.screenshot({ fullPage: true, clip: from ? { x: box.x - 40, y: box.y - 40, width: box.width + 80, height: box.height + 80 } : whole, path: join(out, `${name}-${mode}.png`) });
    console.log(join(out, `${name}-${mode}.png`));
  }
};

/** Our components, each with a brand; `arabic` turns Arabic on and lists the component, and shows the section that adds (#5510). */
for (const [b, id, arabic] of [['aurora', 'button', false], ['aurora', 'text-field', true], ['aurora', 'card-number-field', true], ['aurora', 'button', true]] as const) {
  const own = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[b], px = numbers(b);
  const brand = (arabic ? { ...own, typography: { ...own.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, ...(id === 'button' ? {} : { rtlComponents: [id] }) } : own) as BrandInput;
  const { set, shim } = await buildSet(id, brand, { varPx: Object.fromEntries(px) });
  const names = await hostOf(shim), tails = new Map<string, string>();
  const facts = await readFacts(set, names);
  for (const [id, v] of Object.entries(facts.vars)) if (v) tails.set(id, v.name.split('/').slice(1).join('/'));
  // The stand-in keeps a binding and not the number it gives; Figma's layer holds both.
  for (const m of facts.members) { const fill = (n: Any): void => { for (const [k, id] of Object.entries((n.bound ?? {}) as Record<string, string>)) { const v = px.get(tails.get(id) ?? ''); if (v !== undefined) (n.px ??= {})[k] = v; } (n.kids ?? []).forEach(fill); }; fill(m.root); }
  for (const v of Object.values(facts.vars)) if (v) v.name = `${b}/${v.name.split('/').slice(1).join('/')}`;
  const records = await readRecords(set, (d) => plansFor(d, brand)), host = brandFile(json(b));
  const color = host.cols.find((c) => c.name === 'color')!;
  await shoot(`${id}-${b}${arabic ? '-rtl' : ''}`, host, { type: 'sheet-facts', id: 1, facts, records, brand, written: [] }, [copyInto(host, (set.children as Any[])[0], (id) => tails.get(id), px)], (id) => tails.get(id), px,
    color.modes.slice(0, 2).map((m) => [m.name, { collection: color, modeId: m.modeId }] as const), arabic ? RTL_WORDS.title : undefined);
}
// A component Prism3 didn't make, in a file with no brand.
{
  const { set, host: names } = foreignChip(), facts = await readFacts(set, names), host = new DocsHost();
  await shoot('someone-elses', host, { type: 'sheet-facts', id: 2, facts, records: await readRecords(set, () => null), brand: null, written: [] }, [copyInto(host, (set.children as Any[])[1], () => undefined, new Map())], () => undefined, new Map(), [['light', null]]);
}
await browser.close();
