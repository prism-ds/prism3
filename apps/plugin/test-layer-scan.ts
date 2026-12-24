/**
 * The layer scan (#5563, #5631): which layers hold each value, where, and with what around them.
 *
 *   npx tsx apps/plugin/test-layer-scan.ts
 *
 * INDEPENDENCE (docs/34). The expected rows, marks and modes are written by hand from the fixture. The counts are also
 * held against the facts scan's over the same file: two walks, written apart, that must agree on every visible layer.
 * The pauses are held on a clock that counts property reads, not on time, so a slow runner moves nothing.
 *
 * READ-ONLY. `NodeShim` logs every write to a layer; the suite fails if a scan leaves one.
 *
 * Mutations this fails by name (each applied to the file named, then restored):
 *   · `layer-scan.ts`: the pause taken only at a root (`root ? tick() : null`) → `20,000/no stretch …`, `stop/…`;
 *   · `layer-scan.ts`: hidden layers skipped (`if (node.visible === false) continue`) → `marks/…`;
 *   · `layer-scan.ts`: `| ownMarks(n)` dropped from `childCtx` → `marks/…`;
 *   · `layer-scan.ts`: `withModes` returning the modes it was given → `modes/…`;
 *   · `layer-scan.ts`: the stroke width read whether or not a stroke is drawn → `stroke width/a layer with no stroke …`;
 *   · `layer-scan.ts`: a chosen layer inside another kept as a root → `scope/a layer inside a chosen one is read once`;
 *   · `file-facts.ts`: `opts.tick` not offered in the walk or in the inventory → `Start 20,000/…`;
 *   · `file-facts.ts`: `missingSome()` always true in `scopePages` → `Start 20,000/…`.
 */
import { NodeShim, type NodeSpec } from './file-shim';
import { scanOpenFile, type FactsHost, type ScopeChoice } from './src/file-facts-figma';
import { scanLayers, type LayerScan, type LayerScanHost, type ValueRow } from './src/layer-scan';
import { scanForPanel } from './src/panel-scan';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)}`}`); }
};
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const section = (s: string): void => console.log(`\n${s}`);

const solid = (r: number, g: number, b: number, extra: Record<string, unknown> = {}) => ({ type: 'SOLID', visible: true, opacity: 1, color: { r, g, b }, ...extra });
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
const MIXED = Symbol('mixed');
const VARS = ['ink', 'gap'].map((n) => ({ id: `V:${n}`, name: `old/${n}`, variableCollectionId: 'C:old', remote: true, valuesByMode: {} }));
const STYLES = [{ id: 'S:body', name: 'Old/Body', type: 'TEXT' }];

type Host = LayerScanHost & FactsHost;
const hostOf = (nodes: NodeShim, selection: string[] = [], current = 0): Host => ({
  root: { children: nodes.pages },
  currentPage: { id: nodes.pages[current].id, name: nodes.pages[current].name, children: nodes.pages[current].children, selection: selection.map((id) => ({ id })) },
  getNodeByIdAsync: (id: string) => nodes.getNodeByIdAsync(id),
  getStyleByIdAsync: async (id: string) => STYLES.find((s) => s.id === id) ?? null,
  getLocalPaintStylesAsync: async () => [], getLocalTextStylesAsync: async () => [], getLocalEffectStylesAsync: async () => [], getLocalGridStylesAsync: async () => [],
  variables: {
    getLocalVariableCollectionsAsync: async () => [], getLocalVariablesAsync: async () => [],
    getVariableByIdAsync: async (id: string) => VARS.find((v) => v.id === id) ?? null,
    getVariableCollectionByIdAsync: async (id: string) => (id === 'C:old' ? { id, name: 'old', modes: [], remote: true } : null),
  },
} as unknown as Host);

const text = (id: string, extra: Record<string, unknown> = {}): NodeSpec => ({
  id, type: 'TEXT', name: id, fills: [solid(0.1, 0.1, 0.1)], fontName: { family: 'Inter', style: 'Regular' }, fontWeight: 400, fontSize: 14,
  lineHeight: { unit: 'PIXELS', value: 20 }, letterSpacing: { unit: 'PERCENT', value: 0 }, textStyleId: '', fillStyleId: '', ...extra,
});
const SHADOW = { type: 'DROP_SHADOW', visible: true, color: { r: 0, g: 0, b: 0, a: 0.25 }, offset: { x: 0, y: 2 }, radius: 8, spread: 0 };
const fixture = (): NodeShim => new NodeShim([
  { id: 'p1', type: 'PAGE', name: 'Screens', explicitVariableModes: { 'C:color': 'm:light' }, children: [
    { id: 'card', type: 'FRAME', name: 'Card', fills: [solid(1, 1, 1)], strokes: [solid(0.8, 0.8, 0.8)],
      strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 2, strokeLeftWeight: 1, strokeWeight: MIXED,
      cornerRadius: 8, topLeftRadius: 8, topRightRadius: 8, bottomRightRadius: 8, bottomLeftRadius: 8,
      layoutMode: 'VERTICAL', itemSpacing: 12, paddingTop: 16, paddingRight: 16, paddingBottom: 16, paddingLeft: 16, boundVariables: { itemSpacing: alias('V:gap') },
      effects: [SHADOW, { ...SHADOW, visible: false, radius: 99 }], effectStyleId: '',
      children: [
        text('title', { fills: [solid(0.1, 0.1, 0.1, { boundVariables: { color: alias('V:ink') } })], textStyleId: 'S:body' }),
        text('note', { fills: MIXED, runs: [
          { start: 0, end: 4, fills: [solid(1, 0, 0)], fontName: { family: 'Inter', style: 'Regular' }, fontSize: 14, lineHeight: { unit: 'PIXELS', value: 20 }, letterSpacing: { unit: 'PERCENT', value: 0 } },
          { start: 4, end: 9, fills: [solid(0.1, 0.1, 0.1)], fontName: { family: 'Inter', style: 'Regular' }, fontSize: 14, lineHeight: { unit: 'PIXELS', value: 20 }, letterSpacing: { unit: 'PERCENT', value: 0 } }] }),
        { id: 'icon', type: 'FRAME', name: 'Icon / search', fills: [], children: [{ id: 'glyph', type: 'VECTOR', name: 'Vector', fills: [solid(0.1, 0.1, 0.1)] }] },
        { id: 'cta', type: 'FRAME', name: 'Primary button', fills: [solid(0, 0.4, 1)], children: [text('label', { fills: [solid(1, 1, 1)] })] },
        { id: 'rule', type: 'RECTANGLE', name: 'Rule', fills: [solid(0.8, 0.8, 0.8)], strokes: [], strokeWeight: 3, cornerRadius: 0 },
        { id: 'photo', type: 'RECTANGLE', name: 'Photo', fills: [{ type: 'IMAGE', visible: true, opacity: 1 }, solid(0, 0, 0, { opacity: 0.5 })] },
      ] },
    { id: 'dark', type: 'FRAME', name: 'Card, dark', explicitVariableModes: { 'C:color': 'm:dark' }, fills: [solid(0.1, 0.1, 0.1)], children: [
      { id: 'brandb', type: 'FRAME', name: 'Brand B', explicitVariableModes: { 'C:brand': 'b:two' }, fills: [], children: [text('dark-text', { fills: [solid(1, 1, 1)] })] },
    ] },
    { id: 'inst', type: 'INSTANCE', name: 'Chip', main: 'none', fills: [solid(1, 1, 1)], children: [text('inst-text')] },
    { id: 'off', type: 'FRAME', name: 'Hidden', visible: false, fills: [solid(1, 1, 1)], children: [text('off-text')] },
    { id: 'shut', type: 'FRAME', name: 'Locked', locked: true, fills: [solid(1, 1, 1)], children: [{ id: 'shut-off', type: 'RECTANGLE', name: 'x', visible: false, fills: [solid(1, 1, 1)] }] },
    { id: 'copy', type: 'FRAME', name: 'Original · Card', fills: [solid(1, 1, 1)], children: [text('copy-text')] },
    { id: 'bad', type: 'FRAME', name: 'Unreadable', unreadable: true },
  ] },
  { id: 'p2', type: 'PAGE', name: 'Checkout FINAL', children: [text('signed-off')] },
  { id: 'p3', type: 'PAGE', name: 'Broken', noLoad: true, children: [text('never')] },
]);

const idsIn = (s: LayerScan, row: ValueRow | undefined): string[] | null => row?.refs.map((r) => s.layers[r.layer].id) ?? null;
const find = (s: LayerScan, category: string, use: string, value: unknown, kind = 'raw'): ValueRow | undefined => {
  const hits = s.values.filter((r) => r.category === category && r.use === use && eq(r.value, value) && r.binding.kind === kind);
  return hits.length === 1 ? hits[0] : undefined;
};
const placeOf = (s: LayerScan, id: string) => { const l = s.layers.find((x) => x.id === id); return l ? s.places[l.place] : null; };
const nodes = fixture();
const whole = await scanLayers(hostOf(nodes), { from: 'whole-file' });

section('values — each one with the layers and fields that hold it');
{
  const at = (id: string) => whole.layers.findIndex((l) => l.id === id);
  ok(eq(idsIn(whole, find(whole, 'color', 'text', '#1a1a1a')), ['note', 'inst-text', 'off-text', 'copy-text', 'signed-off']), 'values/a raw text color names its layers, marked ones too', idsIn(whole, find(whole, 'color', 'text', '#1a1a1a')));
  ok(eq(find(whole, 'color', 'text', '#ff0000')?.refs, [{ layer: at('note'), fields: ['fills'], at: [0, 4] }]), 'values/a color on part of a text layer names which part', find(whole, 'color', 'text', '#ff0000'));
  ok(eq(idsIn(whole, find(whole, 'color', 'icon', '#1a1a1a')), ['glyph']) && eq(idsIn(whole, find(whole, 'color', 'button', '#0066ff')), ['cta'])
    && eq(idsIn(whole, find(whole, 'color', 'stroke', '#cccccc')), ['card']) && eq(idsIn(whole, find(whole, 'color', 'shape', '#cccccc')), ['rule'])
    && eq(idsIn(whole, find(whole, 'color', 'frame', '#1a1a1a')), ['dark']), 'values/one color is a row per use: icon, button, stroke, shape, frame');
  ok(eq(find(whole, 'color', 'text', '#1a1a1a', 'variable')?.binding, { kind: 'variable', id: 'V:ink', name: 'old/ink', collection: 'old', remote: true }), 'values/a bound color keeps the variable it was bound to, by name', find(whole, 'color', 'text', '#1a1a1a', 'variable'));
  ok(eq(find(whole, 'space', 'padding', 16)?.refs, [{ layer: at('card'), fields: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] }]), 'values/four equal paddings are one layer and four fields', find(whole, 'space', 'padding', 16));
  ok(find(whole, 'space', 'gap', 12, 'variable')?.binding.kind === 'variable' && find(whole, 'radius', 'corner', 8)?.refs[0].fields.length === 4, 'values/a bound gap and a corner radius');
  const body = { family: 'Inter', style: 'Regular', size: 14, lineHeight: '20px', letterSpacing: '0%' };
  ok(find(whole, 'text', 'type', body, 'style')?.binding.kind === 'style' && find(whole, 'text', 'type', body)?.refs.filter((r) => whole.layers[r.layer].id === 'note').length === 2, 'values/text is one whole setting, styled or raw, a part at a time when it is mixed');
  ok(eq(idsIn(whole, find(whole, 'paint', 'shape', 'IMAGE')), ['photo']) && eq(idsIn(whole, find(whole, 'color', 'shape', '#00000080')), ['photo']), 'values/an image is listed as a paint, and the see-through color over it keeps its alpha');
  ok(whole.values.every((v, i) => i === 0 || v.layers <= whole.values[i - 1].layers) && whole.values.every((v) => v.layers === new Set(v.refs.map((r) => r.layer)).size), 'values/most layers first, a layer counted once');
}

section('stroke width and shadows (#5631)');
ok(eq(find(whole, 'stroke-width', 'stroke', 1)?.refs[0].fields, ['strokeTopWeight', 'strokeRightWeight', 'strokeLeftWeight']) && eq(find(whole, 'stroke-width', 'stroke', 2)?.refs[0].fields, ['strokeBottomWeight']), 'stroke width/each side with its own width');
ok(!whole.values.some((v) => v.category === 'stroke-width' && v.value === 3), 'stroke width/a layer with no stroke drawn has no width');
{
  const e = whole.values.filter((v) => v.category === 'effect');
  ok(e.length === 1 && e[0].use === 'shadow' && eq((e[0].value as { radius: number; color: string }[]).map((x) => [x.radius, x.color]), [[8, '#00000040']]) && eq(idsIn(whole, e[0]), ['card']), 'shadow/the visible effects as one value, the hidden one left out', e);
}

section('marks — a layer a remap may leave alone is read, counted and marked');
{
  const want: [string, string[]][] = [['card', []], ['inst', ['instance']], ['inst-text', ['instance']], ['off', ['hidden']], ['off-text', ['hidden']], ['shut', ['locked']], ['shut-off', ['hidden', 'locked']], ['copy', ['original']], ['copy-text', ['original']], ['signed-off', ['final']]];
  for (const [id, m] of want) ok(eq(placeOf(whole, id)?.marks, m), `marks/${id}: ${m.join(' and ') || 'none'}`, placeOf(whole, id));
  ok(eq(whole.coverage, { pages: 3, pagesRead: 2, layers: 21, open: 12, marks: { instance: 2, hidden: 3, locked: 2, original: 2, final: 1 } }), 'marks/the counts', whole.coverage);
  ok(eq(whole.unreadable, ['bad']) && eq(whole.unreadPages, ['p3']), 'marks/a layer that can\'t be read and a page that can\'t load are named', [whole.unreadable, whole.unreadPages]);
}

section('modes — each layer with the modes in force on it');
ok(eq(placeOf(whole, 'title')?.modes, { 'C:color': 'm:light' }), 'modes/the page\'s own mode reaches its layers', placeOf(whole, 'title'));
ok(eq(placeOf(whole, 'dark-text')?.modes, { 'C:color': 'm:dark', 'C:brand': 'b:two' }), 'modes/a frame\'s mode replaces it, and a second collection\'s joins it', placeOf(whole, 'dark-text'));

section('scope');
{
  const read = async (choice: ScopeChoice, sel: string[] = []) => scanLayers(hostOf(nodes, sel), choice);
  const ids = (s: LayerScan) => s.layers.map((l) => l.id);
  const inner = await read({ from: 'ids', ids: ['off-text'] });
  ok(eq(ids(inner), ['off-text']) && eq(placeOf(inner, 'off-text'), { page: 'p1', modes: { 'C:color': 'm:light' }, marks: ['hidden'] }), 'scope/a chosen layer takes the marks and modes of what it is in', inner.places);
  ok(eq(ids(await read({ from: 'selection' }, ['cta', 'dark'])), ['cta', 'label', 'dark', 'brandb', 'dark-text']), 'scope/several frames, from the selection');
  ok(eq(ids(await read({ from: 'ids', ids: ['label', 'cta', 'cta'] })), ['cta', 'label']), 'scope/a layer inside a chosen one is read once');
  const label = await read({ from: 'ids', ids: ['glyph'] });
  ok(label.values.some((v) => v.use === 'icon'), 'scope/a chosen layer inside an icon is still an icon\'s');
  const page = await read({ from: 'selection' });
  ok(page.scope.from === 'current-page' && page.coverage.layers === 20 && !page.partial, 'scope/nothing selected reads the current page', page.scope);
  ok(eq(ids(await read({ from: 'ids', ids: ['p2'] })), ['signed-off']), 'scope/a page by id');
  const gone = await read({ from: 'ids', ids: ['9:9'] }).then(() => '', (e: Error) => e.message);
  ok(/9:9/.test(gone), 'scope/an id the file does not hold is refused by name', gone);
}

section('agreement — the facts scan\'s counts, over the layers it reads');
{
  const visible = new NodeShim([(fixture().pages[0].__spec as NodeSpec)]);
  const facts = await scanOpenFile(hostOf(visible));
  const layers = await scanLayers(hostOf(visible), { from: 'whole-file' });
  const seen = (r: ValueRow) => new Set(r.refs.map((x) => x.layer).filter((l) => !layers.places[layers.layers[l].place].marks.includes('hidden'))).size;
  const sum = (list: [string, number][]) => { const m = new Map<string, number>(); for (const [k, n] of list) if (n) m.set(k, (m.get(k) ?? 0) + n); return [...m].sort(([a], [b]) => (a < b ? -1 : 1)); };
  const who = (b: { kind: string; id?: string }) => `${b.kind}:${b.id ?? ''}`;
  const mine = (c: string[], k: (r: ValueRow) => string) => sum(layers.values.filter((r) => c.includes(r.category)).map((r) => [`${k(r)}|${who(r.binding)}`, seen(r)]));
  const paints = sum(facts.usage.paints.map((r) => [`${r.property}|${r.color ?? r.paint}|${who(r.binding)}`, r.layers]));
  ok(paints.length >= 8 && eq(mine(['color', 'paint'], (r) => `${r.use === 'stroke' ? 'stroke' : 'fill'}|${r.value}`), paints), 'agreement/paints', [mine(['color', 'paint'], (r) => `${r.use}|${r.value}`), paints]);
  ok(eq(mine(['radius'], (r) => `${r.value}`), sum(facts.usage.radii.map((r) => [`${r.value}|${who(r.binding)}`, r.layers]))), 'agreement/corner radii');
  ok(eq(mine(['space'], (r) => `${r.use}|${r.value}`), sum(facts.usage.spacing.map((r) => [`${r.property}|${r.value}|${who(r.binding)}`, r.layers]))), 'agreement/spacing');
}

/* ── one very large frame ──────────────────────────────────────────────────────────────────────────────────────────── */

const COUNT = 20_000;
let made = 0;
const row = (i: number): NodeSpec => ({
  id: `row${i}`, type: 'FRAME', name: 'Row', fills: [solid(1, 1, 1)], layoutMode: 'HORIZONTAL', itemSpacing: i % 24, paddingTop: 4, paddingRight: 8, paddingBottom: 4, paddingLeft: 8,
  children: Array.from({ length: 9 }, (_, j): NodeSpec => (j % 3 ? text(`n${++made}`, { fontSize: 12 + j })
    : { id: `n${++made}`, type: 'RECTANGLE', name: 'Cell', fills: [solid(0.1, 0.1, (i % 50) / 50)], strokes: [solid(0, 0, 0)], strokeWeight: 1, cornerRadius: 4 })),
});
const bigNodes = new NodeShim([{ id: 'p', type: 'PAGE', name: 'Big', children: [{ id: 'big', type: 'FRAME', name: 'Big', fills: [], children: Array.from({ length: (COUNT - 10) / 10 }, (_, i) => row(i)).concat(Array.from({ length: 9 }, (_, i) => text(`t${i}`))) }] }]);
/** Every property read of a layer costs 10 µs on this clock, so a stretch of work is a number of reads, not a time. */
const READ_MS = 0.01;
const clocked = () => {
  let reads = 0;
  const seen = new WeakMap<object, unknown>();
  const cost = (n: any): any => {
    if (!n || typeof n !== 'object') return n;
    let p = seen.get(n);
    let kids: unknown[] | undefined;
    if (!p) seen.set(n, p = new Proxy(n, { get(t, k) { reads++; const v = Reflect.get(t, k); return k === 'children' ? (kids ??= (v as unknown[]).map(cost)) : k === 'parent' ? cost(v) : v; } }));
    return p;
  };
  const h = hostOf(bigNodes, ['big']) as any;
  const page = cost(bigNodes.pages[0]);
  const host = { ...h, root: { children: [page] }, currentPage: { ...h.currentPage, get children() { return page.children; } }, getNodeByIdAsync: async (id: string) => cost(await h.getNodeByIdAsync(id)) } as Host;
  let last = 0, longest = 0, pauses = 0;
  return {
    host, now: () => reads * READ_MS, yieldToHost: async () => { longest = Math.max(longest, reads - last); last = reads; pauses++; },
    result: () => ({ longestMs: Math.round(Math.max(longest, reads - last) * READ_MS), pauses, reads }),
  };
};

section('20,000 — one frame, read in pauses');
{
  const c = clocked();
  const s = await scanLayers(c.host, { from: 'selection' }, c);
  const m = c.result();
  const t0 = performance.now();
  await scanLayers(hostOf(bigNodes, ['big']), { from: 'selection' });
  console.log(`  measured, not asserted: ${(performance.now() - t0).toFixed(0)} ms on this machine, ${JSON.stringify(s).length} B as a message, ${m.reads} reads`);
  ok(s.coverage.layers === COUNT && !s.partial, `20,000/all ${COUNT} layers of one frame are read`, s.coverage);
  ok(m.pauses > 50 && m.longestMs <= 60, `20,000/no stretch without a pause passes 60 ms at 10 µs a read (${m.longestMs} ms, ${m.pauses} pauses)`);
}
{
  const c = clocked();
  let pauses = 0;
  const seen: number[] = [];
  const s = await scanLayers(c.host, { from: 'selection' }, { ...c, stopped: () => pauses > 5, yieldToHost: async () => { pauses++; }, progress: (p) => seen.push(p.layers) });
  ok(s.partial && s.coverage.layers > 100 && s.coverage.layers < COUNT / 4 && s.coverage.pagesRead === 0, `stop/stopped inside the frame, it keeps the ${s.coverage.layers} layers read and says partial`, s.coverage);
  ok(s.values.length > 5 && s.values.every((v) => v.refs.every((r) => !!s.layers[r.layer])), 'stop/every value it gives names layers it read');
  ok(seen.length > 5 && seen.every((n, i) => i === 0 || n >= seen[i - 1]), 'progress/a reading at each pause, never falling', seen);
}

section('Start 20,000 — Start\'s own scan pauses inside a frame and can be stopped, to the same report');
{
  const c = clocked();
  const got = await scanForPanel(c.host, () => undefined, c);
  const m = c.result();
  ok(JSON.stringify(got.report) === JSON.stringify(await scanOpenFile(hostOf(bigNodes, ['big']), { from: 'selection' })) && !got.partial, 'Start 20,000/the report is the one-pass scan, byte for byte');
  ok(m.longestMs <= 60, `Start 20,000/no stretch without a pause passes 60 ms at 10 µs a read (${m.longestMs} ms, ${m.pauses} pauses)`);
  let pauses = 0;
  const cut = clocked();
  const part = await scanForPanel(cut.host, () => undefined, { now: cut.now, yieldToHost: async () => { pauses++; }, stopped: () => pauses > 5 });
  const layers = part.report.coverage.layers;
  ok(part.partial && layers > 100 && layers < COUNT / 4 && part.report.usage.paints.length > 0 && part.report.inventory.length === 0, `Start stop/it keeps the ${layers} layers read, says partial, and lists no frame it did not finish`, part.report.coverage);
  const other = await scanForPanel(hostOf(nodes), () => undefined, { choice: { from: 'ids', ids: ['p2'] } });
  ok(other.report.coverage.layers === 1 && other.report.scope.ids[0] === 'p2', 'Start scope/a caller can name another page', other.report.scope);
}

ok(nodes.writes.length === 0 && bigNodes.writes.length === 0, 'read-only/no scan wrote to a layer', nodes.writes.concat(bigNodes.writes));

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
