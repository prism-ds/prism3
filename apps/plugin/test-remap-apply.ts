/**
 * Remap's Apply (#5563): the matches somebody made, on the layers, and nothing else.
 *
 *   npx tsx apps/plugin/test-remap-apply.ts
 *
 * INDEPENDENCE (docs/34). The file, the matches and every expected value are typed here. Each run starts from a real scan of the
 * file, so a match names its layers as the panel's would. `NodeShim` logs every write in order; it does not model that Figma
 * lets a style go when a paint is set over it, or that a see-through paint loses its opacity on its first write (#2774), so those
 * two are held by which writes are made.
 *
 * Mutations this fails by name (`remap-apply.ts`): the version saved after the writes → `version/…`; the values not read again
 * (`still = all`) → `changed/…`; the marks not read again → `changed/a layer moved …`; paints written one by one → `paint/two …`;
 * the style rule dropped → `style/…`; `ref.at` ignored → `part/…`; the font not loaded → `font/…`; a refusal not caught →
 * `refused/…`; Stop not read → `stop/…`; a see-through color written once → `paint/a see-through …`; a role or a font waited for after the layer is
 * read → `wait/…`; `losesText` or `losesEffect` dropped → `loses/…`.
 */
import { NodeShim, type NodeSpec } from './file-shim';
import { scanLayers, type LayerScan, type LayerScanHost } from './src/layer-scan';
import type { RemapEdit } from './src/layer-scan-types';
import { applyRemap, remapVerdict, type RemapHost } from './src/remap-apply';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
const WHITE = { r: 1, g: 1, b: 1 }, RED = { r: 1, g: 0, b: 0 }, BLUE = { r: 0, g: 0, b: 1 };
const solid = (color: object, extra: object = {}) => ({ type: 'SOLID', visible: true, opacity: 1, color, ...extra });
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
const INTER = { family: 'Inter', style: 'Regular' };
const text = (id: string, extra: Record<string, unknown> = {}): NodeSpec => ({ id, type: 'TEXT', name: id, fills: [solid(RED)], fontName: INTER, fontSize: 14, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 }, textStyleId: '', fillStyleId: '', ...extra });
const box = (id: string, extra: Record<string, unknown> = {}): NodeSpec => ({ id, type: 'FRAME', name: id, fills: [solid(WHITE)], fillStyleId: '', ...extra });
const KIT = 'Brand Sans';
/** The colors and lengths the roles hold. */
const COLORS: Record<string, { r: number; g: number; b: number; a?: number }> = { paper: WHITE, danger: { r: 0.9, g: 0, b: 0 }, link: BLUE, veil: { r: 0, g: 0, b: 0, a: 0.5 } };
const fileOf = (children: NodeSpec[], fonts?: string[], page = 'Screens') => {
  const nodes = new NodeShim([{ id: 'p', type: 'PAGE', name: page, children }], {
    numbers: [{ id: 'space', name: 'space', value: 16 }], ...(fonts ? { fonts } : {}),
    textStyles: [{ id: 'body', name: 'body', fontName: { family: KIT, style: 'Bold' }, fontSize: 16 }, { id: 'caps', name: 'caps', fontName: { family: KIT, style: 'Bold' }, fontSize: 16, textCase: 'UPPER' } as never],
  });
  const host = {
    getNodeByIdAsync: (id: string) => nodes.getNodeByIdAsync(id), loadFontAsync: (f: typeof INTER) => nodes.loadFontAsync(f),
    saveVersionHistoryAsync: (t: string, d?: string) => nodes.saveVersionHistoryAsync(t, d),
    getStyleByIdAsync: async (id: string) => (id === 'shadow' ? { id } : nodes.getStyleByIdAsync(id)),
    root: { children: nodes.pages }, currentPage: { id: 'p', selection: [] },
    variables: {
      getVariableByIdAsync: async (id: string) => (COLORS[id] ? { id, resolveForConsumer: () => ({ value: COLORS[id] }) } : id === 'space' ? { id, name: id } : null),
      getVariableCollectionByIdAsync: async () => null,
      setBoundVariableForPaint: (p: object, _: string, v: { id: string }) => ({ ...p, boundVariables: { color: alias(v.id) } }),
    },
  } as unknown as RemapHost & LayerScanHost;
  return { nodes, host };
};
/** A match for every layer the scan found holding `value`: what the panel sends for one row. */
const match = (scan: LayerScan, category: RemapEdit['category'], value: unknown, to: string, only?: string[]): RemapEdit => {
  const rows = scan.values.filter((r) => r.category === category && (value === null || JSON.stringify(r.value) === JSON.stringify(value)));
  const r = rows[0]!;
  return { category, value: r.value, was: r.binding.kind === 'raw' ? null : r.binding.id, to, refs: rows.flatMap((x) => x.refs.map((ref) => ({ id: scan.layers[ref.layer]!.id, fields: ref.fields, ...(ref.at ? { at: ref.at } : {}) }))).filter((x) => !only || only.includes(x.id)) };
};
const ALL = { hidden: false, locked: false };
const scanned = async (f: ReturnType<typeof fileOf>): Promise<LayerScan> => scanLayers(f.host, { from: 'whole-file' });
const node = (f: ReturnType<typeof fileOf>, id: string): any => f.nodes.byId.get(id);
const boundTo = (p: any): string | null => p?.boundVariables?.color?.id ?? null;

{
  const f = fileOf([box('card', { layoutMode: 'VERTICAL', itemSpacing: 16, paddingTop: 16, paddingRight: 16, paddingBottom: 16, paddingLeft: 8, strokes: [solid(RED)], strokeWeight: 1 }), text('title'), box('other')]);
  const s = await scanned(f);
  const got = await applyRemap(f.host, [match(s, 'color', '#ffffff', 'paper', ['card']), match(s, 'color', '#ff0000', 'danger'), match(s, 'space', 16, 'space'), match(s, 'text', null, 'body')], ALL, { name: 'Checkout' });
  const card = node(f, 'card');
  eq([boundTo(card.fills[0]), boundTo(card.strokes[0]), boundTo(node(f, 'title').fills[0]), node(f, 'title').textStyleId], ['paper', 'danger', 'danger', 'body'], '#5563 apply/fills, borders and text go onto their variables, and a text layer onto its style');
  eq(Object.fromEntries(Object.entries(card.boundVariables).map(([k, v]) => [k, (v as { id: string }).id])), { itemSpacing: 'space', paddingTop: 'space', paddingRight: 'space', paddingBottom: 'space' }, '#5563 apply/a length binds every side that has the value, and no other');
  eq(boundTo(node(f, 'other').fills[0]), null, '#5563 apply/a layer no match names is not written');
  eq([got.changed, got.unchanged, got.partly, got.notReached, got.stopped, got.misses], [2, 0, 0, 0, false, []], '#5563 count/a layer with several matches is counted once');
  eq([f.nodes.writes[0], got.version, f.nodes.versions[0]?.description?.split('. ').pop()], ['version Saved before Prism3 remapped Checkout', 'Saved before Prism3 remapped Checkout', '4 matches.'], '#5563 version/a named version is saved before the first write');
  const after = await scanned(f);
  eq(after.values.filter((r) => r.binding.kind === 'raw').map((r) => [r.category, r.value]), [['color', '#ffffff'], ['space', 8]].concat([['stroke-width', 1]] as never).sort(), '#5563 apply/a second scan finds what was not matched, and nothing that was');
}
{
  const f = fileOf([box('a')]);
  const s = await scanned(f);
  f.host.saveVersionHistoryAsync = async () => { throw new Error('no versions here'); };
  const threw = await applyRemap(f.host, [match(s, 'color', '#ffffff', 'paper')], ALL, { name: 'x' }).then(() => null, (e: Error) => e.message);
  eq([threw, f.nodes.writes], ['no versions here', []], '#5563 version/with no version saved, nothing is written');
}
{
  // Edited, rebound, deleted, moved into an instance, locked and left alone, in that order.
  const f = fileOf([box('edited'), box('rebound'), box('gone'), box('moved'), box('locked'), box('as-was'), { id: 'inst', type: 'INSTANCE', name: 'inst', children: [] }]);
  const s = await scanned(f);
  node(f, 'edited').fills = [solid(BLUE)];
  node(f, 'rebound').fills = [solid(WHITE, { boundVariables: { color: alias('theirs') } })];
  f.nodes.byId.delete('gone');
  node(f, 'moved').parent = node(f, 'inst');
  node(f, 'locked').locked = true;
  f.nodes.writes.length = 0;
  const m = match(s, 'color', '#ffffff', 'paper');
  const got = await applyRemap(f.host, [m], ALL, { name: 'x' });
  eq(f.nodes.writes.slice(1), ['set as-was.fills'], '#5563 changed/a layer edited, rebound, deleted, moved into an instance or locked since the scan is left alone');
  eq([got.changed, got.unchanged, got.misses], [1, 5, [{ why: 'changed', detail: null, layers: 5 }]], '#5563 changed/and each is counted, with why');
  await applyRemap(f.host, [{ ...m, refs: m.refs.filter((r) => r.id === 'locked') }], { hidden: false, locked: true }, { name: 'x' });
  eq(boundTo(node(f, 'locked').fills[0]), 'paper', '#5563 changed/a locked layer is written when locked layers were let in');
}
{
  const two = [solid(WHITE), solid(RED), { type: 'IMAGE', visible: true, opacity: 1 }];
  const f = fileOf([box('stack', { fills: two }), box('styled', { fills: [solid(WHITE), solid(RED)], fillStyleId: 'S:old' }), box('half', { fills: [solid(WHITE), solid(BLUE)], fillStyleId: 'S:old' }), box('veil', { fills: [solid({ r: 0, g: 0, b: 0 }, { opacity: 0.5 })] })]);
  const s = await scanned(f);
  const raw = (id: string, value: string, to: string, was: string | null): RemapEdit => ({ category: 'color', value, was, to, refs: [{ id, fields: ['fills'] }] });
  eq(s.values.filter((r) => r.binding.kind === 'style').length, 3, '#5563 style/premise: the scan names the style that holds the color');
  f.nodes.writes.length = 0;
  const got = await applyRemap(f.host, [raw('stack', '#ffffff', 'paper', null), raw('stack', '#ff0000', 'danger', null), raw('styled', '#ffffff', 'paper', 'S:old'), raw('styled', '#ff0000', 'danger', 'S:old'), raw('half', '#ffffff', 'paper', 'S:old'), raw('veil', '#00000080', 'veil', null)], ALL, { name: 'x' });
  eq([node(f, 'stack').fills.map(boundTo), node(f, 'stack').fills[2].type, f.nodes.writes.filter((w) => w === 'set stack.fills').length], [['paper', 'danger', null], 'IMAGE', 1], '#5563 paint/two colors on one layer are written together, and the image over them stays');
  eq([node(f, 'styled').fills.map(boundTo), node(f, 'half').fills.map(boundTo), got.misses], [['paper', 'danger'], [null, null], [{ why: 'style', detail: null, layers: 1 }]], '#5563 style/a style is let go only when every color in it has a match');
  eq([node(f, 'veil').fills[0].opacity, f.nodes.writes.filter((w) => w === 'set veil.fills').length], [0.5, 2], '#5563 paint/a see-through color takes the role’s opacity, written over its own binding');
}
{
  const MIXED = Symbol('mixed');
  const run = (start: number, end: number, color: object) => ({ start, end, fills: [solid(color)], fillStyleId: '', textStyleId: '', fontName: INTER, fontSize: 14, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 } });
  const calls: unknown[] = [];
  const f = fileOf([text('mix', { fills: MIXED, textStyleId: MIXED, runs: [run(0, 5, RED), run(5, 9, BLUE)], setRangeFills: (a: number, b: number, p: any[]) => { calls.push([a, b, boundTo(p[0])]); }, setRangeTextStyleIdAsync: async (a: number, b: number, id: string) => { calls.push([a, b, id]); } })]);
  const s = await scanned(f);
  const type = match(s, 'text', null, 'body');
  const got = await applyRemap(f.host, [match(s, 'color', '#0000ff', 'link'), { ...type, refs: type.refs.slice(0, 1) }], ALL, { name: 'x' });
  eq([calls, got.changed], [[[5, 9, 'link'], [0, 5, 'body']], 1], '#5563 part/a value on part of a text layer is written to that part');
}
{
  const f = fileOf([text('a'), text('b'), box('c')], ['Inter|Regular']);
  const s = await scanned(f);
  const got = await applyRemap(f.host, [match(s, 'text', null, 'body'), match(s, 'color', '#ff0000', 'danger', ['a']), match(s, 'color', '#ffffff', 'missing')], ALL, { name: 'x' });
  eq([node(f, 'a').textStyleId, boundTo(node(f, 'a').fills[0]), got.changed, got.partly, got.unchanged], ['', 'danger', 1, 1, 2], '#5563 font/a style whose font will not load is not set, and the layer’s color still is');
  eq(got.misses, [{ why: 'font', detail: 'Brand Sans Bold', layers: 2 }, { why: 'gone', detail: null, layers: 1 }], '#5563 font/the font is named, and a role that has left the file is said');
  const v = remapVerdict(got, 'Checkout', 10);
  eq([v.ok, v.summary, v.causes.map((c) => [c.what, ...c.reasons])], [true, 'Checkout · 1 layer changed, 7 left, 2 not changed', [['Font will not load: 2 layers', 'Brand Sans Bold is not on this computer'], ['The role is no longer in this file: 1 layer', 'Scan again to match it']]], '#5563 words/the verdict adds up to the layers read');
}
{
  // Somebody edits while Figma is slow to answer: for a word's font, then for the variable.
  const late = async (ms = 20): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
  const calls: unknown[] = [];
  const run = (start: number, end: number, color: object) => ({ start, end, fills: [solid(color)], fillStyleId: '', textStyleId: '', fontName: INTER, fontSize: 14, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 } });
  const runs = [run(0, 5, RED), run(5, 9, BLUE)];
  const f = fileOf([text('mix', { fills: Symbol('mixed'), runs, setRangeFills: (...a: unknown[]) => { calls.push(a); } }), box('card')]);
  const s = await scanned(f);
  f.host.loadFontAsync = async (x) => { runs[0] = run(0, 5, WHITE); await late(); await f.nodes.loadFontAsync(x); };
  const one = await applyRemap(f.host, [match(s, 'color', '#ff0000', 'danger')], ALL, { name: 'x' });
  eq([calls, one.changed, one.misses.map((m) => m.why)], [[], 0, ['changed']], '#5563 wait/a word recolored while its font loads is left alone');
  const get = f.host.variables.getVariableByIdAsync;
  f.host.variables.getVariableByIdAsync = async (id) => { await late(); node(f, 'card').fills = [solid(RED), solid(BLUE)]; return get(id); };
  const two = await applyRemap(f.host, [match(s, 'color', '#ffffff', 'paper', ['card'])], ALL, { name: 'x' });
  eq([node(f, 'card').fills.map((p: any) => [p.color, boundTo(p)]), two.changed, two.misses.map((m) => m.why)], [[[RED, null], [BLUE, null]], 0, ['changed']], '#5563 wait/a fill edited while the variable is looked up keeps both edits');
}
{
  // The part that held the value is no longer where it was: the same color, two letters on.
  const calls: unknown[] = [];
  const run = (start: number, end: number, color: object) => ({ start, end, fills: [solid(color)], fillStyleId: '', textStyleId: '', fontName: INTER, fontSize: 14, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 } });
  const runs = [run(0, 5, RED), run(5, 9, BLUE)];
  const f = fileOf([text('mix', { fills: Symbol('mixed'), runs, setRangeFills: (...a: unknown[]) => { calls.push(a); } })]);
  const s = await scanned(f);
  runs[0] = run(0, 7, RED); runs[1] = run(7, 11, BLUE);
  const got = await applyRemap(f.host, [match(s, 'color', '#0000ff', 'link')], ALL, { name: 'x' });
  eq([calls, got.misses.map((m) => m.why)], [[], ['changed']], '#5563 changed/text typed before a colored word moves the word, and it is left alone');
  // The colored part grew on both sides, so the old place is still inside it.
  runs[0] = run(0, 3, RED); runs[1] = run(3, 11, BLUE);
  const grown = await applyRemap(f.host, [match(s, 'color', '#0000ff', 'link')], ALL, { name: 'x' });
  eq([calls, grown.misses.map((m) => m.why)], [[], ['changed']], '#5563 changed/a colored part that has grown is not written halfway');
}
{
  const runs = (...xs: object[]) => ({ runs: xs.map((x, i) => ({ start: i * 5, end: i * 5 + 5, textCase: 'ORIGINAL', textDecoration: 'NONE', paragraphSpacing: 0, paragraphIndent: 0, listSpacing: 0, ...x })) });
  const f = fileOf([text('plain', runs({})), text('underlined', runs({ textDecoration: 'UNDERLINE' })), text('one-word', runs({}, { textDecoration: 'UNDERLINE' })), text('capitals', runs({ textCase: 'UPPER' })), text('spaced', runs({ paragraphSpacing: 12, textDecoration: 'STRIKETHROUGH' })), text('trimmed', { ...runs({}), leadingTrim: 'CAP_HEIGHT' })]);
  const s = await scanned(f);
  const got = await applyRemap(f.host, [match(s, 'text', null, 'body')], ALL, { name: 'x' });
  eq(['plain', 'underlined', 'one-word', 'capitals', 'spaced', 'trimmed'].map((id) => node(f, id).textStyleId), ['body', '', '', '', '', ''], '#5563 loses/text with an underline, capitals, paragraph spacing or a trim the style would remove keeps it');
  eq([got.changed, got.misses], [1, [{ why: 'loses', detail: 'Underline or strikethrough', layers: 2 }, { why: 'loses', detail: 'Letter case', layers: 1 }, { why: 'loses', detail: 'Underline or strikethrough, Paragraph spacing', layers: 1 }, { why: 'loses', detail: 'Vertical trim', layers: 1 }]], '#5563 loses/and the result says what each holds');
  await applyRemap(f.host, [match(s, 'text', null, 'caps', ['capitals'])], ALL, { name: 'x' });
  eq(node(f, 'capitals').textStyleId, 'caps', '#5563 loses/capitals that the style has too are not lost');
}
{
  const shadow = (visible: boolean) => ({ type: 'DROP_SHADOW', visible, color: { r: 0, g: 0, b: 0, a: 0.2 }, offset: { x: 0, y: 2 }, radius: 4, spread: 0 });
  const set: string[] = [];
  const card = (id: string, extra: object = {}) => box(id, { effects: [shadow(true)], effectStyleId: '', setEffectStyleIdAsync: async (to: string) => { set.push(`${id} ${to}`); }, ...extra });
  const f = fileOf([card('plain'), card('kept', { effects: [shadow(true), shadow(false)] }), card('styled', { effects: [shadow(true), shadow(false)], effectStyleId: 'S:old' })]);
  const s = await scanned(f);
  const rows = s.values.filter((r) => r.category === 'effect');
  const edits: RemapEdit[] = rows.map((r) => ({ category: 'effect', value: r.value, was: r.binding.kind === 'raw' ? null : r.binding.id, to: 'shadow', refs: r.refs.map((x) => ({ id: s.layers[x.layer]!.id, fields: x.fields })) }));
  const got = await applyRemap(f.host, edits, ALL, { name: 'x' });
  eq([set.sort(), got.misses], [['plain shadow', 'styled shadow'], [{ why: 'loses', detail: 'A hidden effect', layers: 1 }]], '#5563 loses/a hidden effect somebody made is not removed; one an old style holds goes with that style');
}
{
  const f = fileOf([box('styled', { fills: [solid(WHITE), solid(RED, { visible: false })], fillStyleId: 'S:old' })]);
  await scanned(f);
  await applyRemap(f.host, [{ category: 'color', value: '#ffffff', was: 'S:old', to: 'paper', refs: [{ id: 'styled', fields: ['fills'] }] }], ALL, { name: 'x' });
  eq(node(f, 'styled').fills.map((p: any) => [boundTo(p), p.visible]), [['paper', true], [null, false]], '#5563 style/a hidden color in the style does not hold its layer back, and stays');
}
{
  const f = fileOf([box('no', { hostRefuses: 'fills' }), box('yes')]);
  const s = await scanned(f);
  const got = await applyRemap(f.host, [match(s, 'color', '#ffffff', 'paper')], ALL, { name: 'x' });
  eq([boundTo(node(f, 'yes').fills[0]), got.changed, got.misses.map((m) => [m.why, m.layers])], ['paper', 1, [['refused', 1]]], '#5563 refused/a layer Figma refuses ends only itself');
}
{
  const f = fileOf(Array.from({ length: 40 }, (_, i) => box(`n${i}`)));
  const s = await scanned(f);
  f.nodes.writes.length = 0;
  let t = 0, stop = false;
  const seen: number[] = [];
  // Each look at the clock is 10 ms, so the run hands back every few layers; Stop is pressed at the second one.
  const got = await applyRemap(f.host, [match(s, 'color', '#ffffff', 'paper')], ALL, { name: 'x', now: () => (t += 10), yieldToHost: async () => { if (seen.length > 2) stop = true; }, stopped: () => stop, progress: (p) => seen.push(p.done) });
  const wrote = f.nodes.writes.length - 1;
  eq([got.stopped, wrote > 0 && wrote < 40, got.changed === wrote, got.notReached === 40 - wrote, seen[0], seen[seen.length - 1] === wrote], [true, true, true, true, 0, true], '#5563 stop/a stopped run keeps what it changed and says how many layers it did not reach');
  eq(remapVerdict(got, 'x', 41).headline.startsWith('Stopped · x · '), true, '#5563 stop/the verdict says it was stopped');
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
