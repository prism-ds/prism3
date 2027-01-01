/**
 * #5556 PR 2 (review of #5862 @ beab3c7) — WHAT A PERSON CAN CHANGE ON A VARIANT, AND WHAT A TICKED REMOVAL DOES WITH IT.
 *
 *   npx tsx apps/plugin/test-size-removal-table.ts            # each row, through the real `main.ts`
 *   npx tsx apps/plugin/test-size-removal-table.ts --table    # the same, then the table as markdown, for a PR body
 *
 * THE TABLE IS `ROWS`, and nothing else says it. Each row names the changes it covers, and each change is made on a variant
 * of its own, a size is turned off, and the removal is ticked. A `kept` row passes when the result names every one of them
 * and the size is whole; a `removed` row when the size went, with every change on it. So a row can't say one thing and the
 * code do another. Two rows said "kept" where the size went (bold over a text style, and a description on a Spinner)
 * because the walk before this one read the record's fields and never the row.
 *
 * INDEPENDENCE (docs/34): whether a row is kept is typed here, the variants left are counted on the page, and the count in
 * the result's line has to be the number of changes made. What the record can't see is held to the guide's words as well.
 *
 * Mutations this fails by name:
 *   · the overrides over a text style not read (`overStyle` in `theirsOn`) → `row/Text style, and font…`;
 *   · a description or a link read only on a set's variants → `spinner/description`, `spinner/documentation link`;
 *   · an accepted edit not marked (`markUnproven` in `applySet`), an adopted one not marked, or the mark not read
 *     (`unproven` in `recordKeeps`) → `row/An edit accepted as baseline`, `row/A variant a person made…`;
 *   · an upgrade's unproven paths, a record silent on links, or an unfinished update's differences passed over →
 *     `row/A record upgraded…`;
 *   · a field dropped from the record → its row; an unnoticed one missing from the guide → `guide/…`;
 *   · a row whose last column says otherwise than its second → `columns/agree`;
 *   · an edit made as the size is counted, on what only `theirsOn` reads → `counted/bold`, `counted/documentation link`.
 */
import { readFileSync } from 'node:fs';
import { componentDefs } from '@prism3/engine/components';
import { STAMP_KEY, writeDescription } from './src/write-components';
import { NS } from './src/persist-figma';
import { BASELINE_KEY, UNPROVEN_KEY, UPDATING_KEY, writeBaseline } from './src/member-baseline';
import { DEPRECATED_MARK, adoptMembers, captureBaselines, recordKeepsNow } from './src/update-plan';
import { textStyleOverrides } from './text-override-shape';
import { check, count, drop, finish, flat, j, keep, kids, offer, ofSize, ok, project, row, says, send, set, update, w, make } from './size-removal-world';

const T = ['tag', 'tag-group'];
const large = (): any[] => ofSize('tag', 'large');
const EDITED = 'edited by hand', EARLY = 'its record can’t show whether it was edited';

/** One change: what it is, and how it is made on the large Tag `m`. `on`: the variants that can take it. */
type Change = { name: string; make: (m: any) => void | Promise<void>; on?: (m: any) => boolean; why?: string; guide?: string };
type Row = { what: string; noticed: 'Yes' | 'No'; happens: string; changes: Change[]; alone?: true; untested?: string };

const text = (m: any): any => flat(m).find((n: any) => n.type === 'TEXT');
const frame = (m: any): any => flat(m).find((n: any) => n.name === 'content');
const inst = (m: any): any => flat(m).find((n: any) => n.type === 'INSTANCE');
const root = (m: any): any => m;
/** `k` reads `v` on the node `of` picks. A value typed over a bound one takes its binding off, as in Figma. */
const put = (of: (m: any) => any, k: string, v: unknown | ((n: any, m: any) => unknown), guide?: string): Change => ({
  name: `${of === root ? 'variant' : of === text ? 'text' : of === frame ? 'frame' : 'nested'}.${k}`,
  on: (m) => !!of(m) && (k !== 'reactions' || of !== root || !!m.reactions?.length),
  guide,
  make: (m) => {
    const n = of(m), value = typeof v === 'function' ? (v as any)(n, m) : v;
    const set1 = (f: string, x: unknown): void => { Object.defineProperty(n, f, { configurable: true, enumerable: true, writable: true, value: x }); };
    if (n.boundVariables && k in n.boundVariables) { const { [k]: _, ...rest } = n.boundVariables; set1('boundVariables', rest); }
    set1(k, value);
  },
});
const solid = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
/** A bold, italic or underline over a text style, as Figma lists it: the style stays. */
const over = (type: Parameters<typeof textStyleOverrides>[number], guide?: string): Change => ({ name: `text ${type} over its style`, guide, make: (m) => {
  const t = text(m);
  if (!t.textStyleId) throw new Error('premise: the label has a text style');
  t.getStyledTextSegments = () => [{ characters: 'La', start: 0, end: 2, textStyleOverrides: textStyleOverrides() }, { characters: 'bel', start: 2, end: 5, textStyleOverrides: textStyleOverrides(type) }];
} });
/** A value typed on a styled text takes its style off, as Figma does. */
const typed = (k: string, v: unknown, guide?: string): Change => ({ name: `text.${k}, style off`, guide, make: (m) => { put(text, 'textStyleId', '').make(m); put(text, k, v).make(m); } });
/** `k` on a text that never had a text style, as built. */
const plainText = (k: string, v: unknown, guide: string): Change => ({ name: `text.${k}, no style`, guide, make: async (m) => { put(text, 'textStyleId', '').make(m); await writeBaseline(m); put(text, k, v).make(m); } });
const paint = (n: any): any => (n.fills ?? [])[0] ?? { type: 'SOLID', color: { r: 0, g: 0, b: 0 } };
const bound = (m: any): any => flat(m).find((n: any) => n.type !== 'INSTANCE' && (n.fills ?? []).some?.((p: any) => p.boundVariables?.color));
const raw = (m: any): any => JSON.parse(m.getSharedPluginData(NS, BASELINE_KEY));
const store = (m: any, b: unknown): void => m.setSharedPluginData(NS, BASELINE_KEY, j(b));
const stale = (m: any): void => m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
const target = async () => [{ def: 'tag', plans: project(componentDefs.find((d) => d.id === 'tag')!) }];
const resolve = async (handEdits: string): Promise<void> => { await send({ type: 'update-sets', defs: T, previewHash: (await check(T)).previewHash, handEdits }, 'component-update-result'); w.arm(); };
const accept = async (m: any): Promise<void> => { m.opacity = 0.5; stale(m); await resolve('accept'); if (m.opacity !== 0.5 || row(await check(T), 'tag').handEdited !== 0) throw new Error('premise: the edit is there and accepted'); };
const unrecorded = async (m: any): Promise<void> => { m.setSharedPluginData(NS, BASELINE_KEY, ''); stale(m); await update(await check(T), null, T); if (!m.getSharedPluginData(NS, BASELINE_KEY)) throw new Error('premise: the update recorded it'); };
const adopt = async (m: any): Promise<void> => {
  for (const k of [STAMP_KEY, BASELINE_KEY]) m.setSharedPluginData(NS, k, '');
  m.opacity = 0.5;
  if ((await adoptMembers(w.shim as never, await target())).sets[0]?.adopted !== 1) throw new Error('premise: one variant is adopted');
};
const unmarked = (m: any): void => { if (!m.getSharedPluginData(NS, UNPROVEN_KEY)) throw new Error('premise: it was marked'); m.setSharedPluginData(NS, UNPROVEN_KEY, ''); };
const link = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'URL', url: 'https://example.com' }] }];
const action = (f: (a: any) => any) => (n: any): any => n.reactions.map((r: any) => ({ ...r, actions: r.actions.map(f) }));
const KEPT = 'Kept', GONE = 'Removed with the size';

/* ── the table ─────────────────────────────────────────────────────────────────────────────────────────────── */
const ROWS: Row[] = [
  { what: 'Visibility, opacity, corner radius, clipping', noticed: 'Yes', happens: KEPT, changes: [
    put(root, 'visible', false), put(root, 'opacity', 0.5), put(frame, 'opacity', 0.5), put(root, 'cornerRadius', 3), put(root, 'topLeftRadius', 3), put(root, 'clipsContent', (n: any) => !n.clipsContent)] },
  { what: 'Auto layout: direction, wrap, gaps, padding, alignment, hug/fill/fixed, absolute position, constraints, min/max size, locked aspect ratio', noticed: 'Yes', happens: KEPT, changes: [
    put(frame, 'layoutMode', 'VERTICAL'), put(frame, 'layoutWrap', 'WRAP'), put(frame, 'itemSpacing', 77), put(frame, 'counterAxisSpacing', 77), put(frame, 'paddingTop', 77), put(frame, 'paddingRight', 77), put(frame, 'paddingBottom', 77), put(frame, 'paddingLeft', 77),
    put(frame, 'primaryAxisAlignItems', 'MAX'), put(frame, 'counterAxisAlignItems', 'MAX'), put(frame, 'layoutSizingHorizontal', 'FILL'), put(frame, 'layoutSizingVertical', 'FILL'), put(frame, 'layoutGrow', 5), put(frame, 'layoutPositioning', 'ABSOLUTE'),
    put(frame, 'constraints', { horizontal: 'MAX', vertical: 'MAX' }), put(root, 'minWidth', 7), put(root, 'maxWidth', 7), put(root, 'minHeight', 7), put(root, 'maxHeight', 7), put(frame, 'targetAspectRatio', { x: 3, y: 1 })] },
  { what: 'Scrolling (#7099)', noticed: 'Yes', happens: KEPT, changes: [put(root, 'overflowDirection', 'VERTICAL'), put(frame, 'overflowDirection', 'HORIZONTAL')] },
  { what: 'Strokes counted in layout', noticed: 'Yes', happens: KEPT, changes: [put(frame, 'strokesIncludedInLayout', (n: any) => !n.strokesIncludedInLayout)] },
  { what: 'Rotated, flipped, masked or locked; corner smoothing, layout guides, stacking order, or "space between" on wrapped rows', noticed: 'Yes', happens: KEPT, changes: [
    put(frame, 'rotation', 45), { ...put(frame, 'relativeTransform', [[-1, 0, 9], [0, 1, 0]]), name: 'flipped' }, put(frame, 'isMask', true), put(frame, 'locked', true), put(root, 'cornerSmoothing', 0.6),
    put(root, 'layoutGrids', [{ pattern: 'GRID' }]), put(frame, 'itemReverseZIndex', true), put(frame, 'counterAxisAlignContent', 'SPACE_BETWEEN')] },
  { what: 'Blend mode of a layer; a color style with the same colors; stroke dashes, caps, joins; a brush or variable-width stroke', noticed: 'Yes', happens: KEPT, changes: [
    put(frame, 'blendMode', 'MULTIPLY'), put(root, 'fillStyleId', 'S:mine'), put(root, 'dashPattern', [2, 2]), put(root, 'strokeCap', 'ROUND'), put(root, 'strokeJoin', 'ROUND'),
    put(frame, 'complexStrokeProperties', { type: 'BRUSH', brushType: 'STRETCH', brushName: 'HEIST' }), put(frame, 'variableWidthStrokeProperties', { widthProfile: 'WEDGE' })] },
  { what: 'Text link, truncation, OpenType features or trimmed line height; case, underline, paragraph spacing or list on text with no text style', noticed: 'Yes', happens: KEPT, changes: [
    put(text, 'hyperlink', { type: 'URL', value: 'x' }), { ...put(text, 'hyperlink', Symbol('mixed')), name: 'a link on part of a text' }, put(text, 'textTruncation', 'ENDING'), put(text, 'openTypeFeatures', { TNUM: true }), put(text, 'leadingTrim', 'CAP_HEIGHT'),
    plainText('textCase', 'UPPER'), plainText('textDecoration', 'UNDERLINE'), plainText('paragraphSpacing', 9), plainText('listSpacing', 9)] },
  { what: 'A prototype link on a layer inside the variant; an animation or an animation style', noticed: 'Yes', happens: KEPT, changes: [
    put(frame, 'reactions', link), put(frame, 'animations', { opacity: { keyframes: [] } }), put(frame, 'animationStyles', [{ id: 'mine' }])] },
  { what: 'Annotation, dev status, export setting; a variable mode; a variable bound to visibility or text', noticed: 'Yes', happens: KEPT, changes: [
    put(frame, 'annotations', [{ label: 'x' }]), put(root, 'devStatus', { type: 'READY_FOR_DEV' }), put(root, 'exportSettings', [{ format: 'PNG' }]),
    put(root, 'explicitVariableModes', { a: 'b' }), { ...put(frame, 'explicitVariableModes', { a: 'b' }), name: 'mode on a layer' },
    { name: 'variable bound to visibility', make: (m) => { const n = frame(m); n.boundVariables = { ...n.boundVariables, visible: alias('mine') }; } },
    { name: 'variable bound to text', make: (m) => { const n = text(m); n.boundVariables = { ...n.boundVariables, characters: alias('mine') }; } }] },
  { what: 'Fills and strokes: color, variable, opacity of an unbound color, a paint’s own blend mode, weight, alignment', noticed: 'Yes', happens: KEPT, changes: [
    put(root, 'fills', solid), put(root, 'strokes', solid), put(text, 'fills', solid),
    { name: 'a fill bound to another variable', on: (m) => !!bound(m), make: (m) => { const n = bound(m); n.fills = [{ ...paint(n), boundVariables: { color: alias('mine') } }]; } },
    { name: 'opacity of an unbound color', make: async (m) => { m.fills = solid; await writeBaseline(m); m.fills = [{ ...solid[0], opacity: 0.4 }]; } },
    { name: 'a paint’s blend mode', on: (m) => !!bound(m), make: (m) => { const n = bound(m); n.fills = [{ ...paint(n), blendMode: 'MULTIPLY' }]; } },
    put(root, 'strokeWeight', 7), put(root, 'strokeAlign', 'OUTSIDE')] },
  { what: 'Effects, effect style, text style, and font, size, line height or letter spacing', noticed: 'Yes', happens: KEPT, changes: [
    put(root, 'effects', [{ type: 'LAYER_BLUR', radius: 4 }]), put(frame, 'effectStyleId', 'S:mine'), put(text, 'textStyleId', 'S:mine'),
    typed('fontName', { family: 'Mine', style: 'Bold' }), typed('fontSize', 77), typed('lineHeight', { unit: 'PIXELS', value: 77 }), typed('letterSpacing', { unit: 'PIXELS', value: 7 })] },
  { what: 'Text alignment and auto-resize', noticed: 'Yes', happens: KEPT, changes: [
    put(text, 'textAlignHorizontal', 'RIGHT'), put(text, 'textAlignVertical', 'BOTTOM'), put(text, 'textAutoResize', 'TRUNCATE')] },
  { what: 'Bold, italic or underline over a text style, on all of a text or part of it', noticed: 'Yes', happens: KEPT, changes: [over('SEMANTIC_WEIGHT'), over('SEMANTIC_ITALIC'), over('TEXT_DECORATION')] },
  { what: 'Text, unless a text property holds it', noticed: 'Yes', happens: KEPT, changes: [
    { name: 'characters no property holds', make: async (m) => { put(text, 'componentPropertyReferences', {}).make(m); await writeBaseline(m); put(text, 'characters', 'Mine').make(m); } }] },
  { what: 'Text a property holds', noticed: 'No', happens: 'It is the property’s, not the variant’s, so the size is removed. The update puts Prism3’s own default back', alone: true, changes: [
    { name: 'the default of the text property', make: (m) => { if (!text(m).componentPropertyReferences?.characters) throw new Error('premise: a property holds the label');
      drop(ofSize('tag-group', 'large')[0]); // the stand-in's nested Tags keep their old text where Figma's follow it, and would read as edited
      text(m).characters = 'Mine';
    } }] },
  { what: 'A layer added, deleted, renamed or reordered; vector artwork redrawn', noticed: 'Yes', happens: KEPT, changes: [
    { name: 'layer added', make: (m) => { const f = w.shim.createFrame(); f.name = 'Mine'; m.appendChild(f); } },
    { name: 'layer deleted', make: (m) => drop(text(m)) },
    put(frame, 'name', 'Mine'),
    { name: 'layers reordered', on: (m) => flat(m).some((n: any) => n.type !== 'INSTANCE' && new Set((n.children ?? []).map((c: any) => c.name)).size > 1), make: (m) => { (flat(m).find((n: any) => n.type !== 'INSTANCE' && new Set((n.children ?? []).map((c: any) => c.name)).size > 1) as any).children.reverse(); } },
    { name: 'vector redrawn', make: async (m) => { const v = w.shim.createFrame(); v.name = 'art'; Object.defineProperty(v, 'type', { value: 'VECTOR' }); m.appendChild(v); v.vectorPaths = [{ data: 'M0 0L1 1' }]; await writeBaseline(m); v.vectorPaths = [{ data: 'M0 0L9 9' }]; } }] },
  { what: 'A nested component swapped, exposed, or given a property value or override of its own', noticed: 'Yes', happens: KEPT, changes: [
    put(inst, 'mainComponent', { name: 'mine', type: 'COMPONENT', parent: null }), put(inst, 'isExposedInstance', (n: any) => !n.isExposedInstance), put(inst, 'componentProperties', { 'mine#1:1': { type: 'TEXT', value: 'x' } }), put(inst, 'opacity', 0.5)] },
  { what: 'Which component property a layer uses, including one this update adds, wired by a person elsewhere', noticed: 'Yes', happens: KEPT, changes: [put(frame, 'componentPropertyReferences', { visible: 'mine#1:1' })] },
  { what: 'The variant’s own prototype links: trigger, target, transition type', noticed: 'Yes', happens: KEPT, changes: [
    put(root, 'reactions', []), { ...put(root, 'reactions', (n: any) => n.reactions.map((r: any) => ({ ...r, trigger: { type: 'ON_DRAG' } }))), name: 'trigger' },
    { ...put(root, 'reactions', (_n: any, m: any) => action((a) => ({ ...a, destinationId: large().find((x) => x !== m && x.id !== a.destinationId)!.id }))(m)), name: 'target' },
    { ...put(root, 'reactions', action((a) => ({ ...a, transition: { ...a.transition, type: 'PUSH', direction: 'LEFT' } }))), name: 'transition type' }] },
  { what: 'The variant’s description or documentation link', noticed: 'Yes', happens: KEPT, changes: [
    put(root, 'description', 'Use on hero cards.'), put(root, 'documentationLinks', [{ uri: 'https://example.com' }])] },
  { what: 'An edit accepted as baseline', noticed: 'Yes', happens: 'Kept. The mark stays, after Overwrite too', alone: true, changes: [
    { name: 'accepted', why: EARLY, make: accept },
    { name: 'accepted, then overwritten', why: EARLY, make: async (m) => { await accept(m); m.opacity = 0.3; stale(m); await resolve('overwrite'); if (m.opacity === 0.3) throw new Error('premise: overwritten'); } }] },
  { what: 'A variant a person made and Prism3 adopted, one recorded only after it was built, or one with no record that an update wrote', noticed: 'Yes', happens: KEPT, alone: true, changes: [
    { name: 'no record, then updated', why: EARLY, make: unrecorded }, { name: 'adopted', why: EARLY, make: adopt },
    { name: 'adopted, then updated', why: EARLY, make: async (m) => { await adopt(m); await update(await check(T), null, T); } },
    { name: 'captured', why: EARLY, make: async (m) => { m.setSharedPluginData(NS, BASELINE_KEY, ''); if ((await captureBaselines(w.shim as never, await target())).sets[0]?.recorded !== 1) throw new Error('premise: one variant is recorded'); } },
    { name: 'no record', why: 'Prism3 has no record of how it was built', make: (m) => m.setSharedPluginData(NS, BASELINE_KEY, '') }] },
  { what: 'A record upgraded over something it never held, silent on links, or on a variant an unfinished update was writing', noticed: 'Yes', happens: KEPT, changes: [
    { name: 'upgraded', why: EARLY, make: (m) => store(m, { ...raw(m), unproven: ['.'] }) },
    { name: 'silent on links', why: EARLY, on: (m) => !!m.reactions?.length, make: (m) => { const { reactions, ...b } = raw(m); if (!reactions) throw new Error('premise: its links are recorded'); store(m, b); } },
    { name: 'unfinished', why: EARLY, make: (m) => { m.setSharedPluginData(NS, UPDATING_KEY, '[]'); m.opacity = 0.5; } }] },
  { what: 'An edit the person chose to overwrite', noticed: 'No', happens: 'They chose to discard it. A trace can stay in a field Prism3 doesn’t set', alone: true, changes: [
    { name: 'overwritten', guide: 'an edit you chose to overwrite', make: async (m) => { m.opacity = 0.3; stale(m); await resolve('overwrite'); if (m.opacity === 0.3) throw new Error('premise: overwritten'); } }] },
  { what: 'A layer moved or resized (fixed size)', noticed: 'No', happens: GONE, changes: [
    put(frame, 'x', 77, 'a layer moved'), put(frame, 'width', 77, 'resized')] },
  { what: 'Opacity of a color bound to a variable; a gradient’s angle', noticed: 'No', happens: GONE, changes: [
    { name: 'opacity of a bound color', guide: 'the opacity of a color bound to a variable', on: (m) => !!bound(m), make: (m) => { const n = bound(m); n.fills = n.fills.map((p: any) => ({ ...p, opacity: 0.4 })); } },
    { name: 'a gradient’s angle', guide: 'a gradient\'s angle', make: async (m) => { const g = { type: 'GRADIENT_LINEAR', gradientStops: [{ position: 0, color: { r: 0, g: 0, b: 0, a: 1 } }, { position: 1, color: { r: 1, g: 1, b: 1, a: 1 } }] }; m.fills = [{ ...g, gradientTransform: [[1, 0, 0], [0, 1, 0]] }]; await writeBaseline(m); m.fills = [{ ...g, gradientTransform: [[0, 1, 0], [1, 0, 0]] }]; } }] },
  { what: 'A change made directly on a layer inside a nested component, such as text typed there', noticed: 'No', happens: GONE, changes: [
    put(inst, 'children', [{ id: 'typed', name: 'typed', type: 'TEXT', characters: 'Mine' }], 'such as text typed there')] },
  { what: 'Timing or web address of the variant’s own prototype link', noticed: 'No', happens: GONE, changes: [
    { ...put(root, 'reactions', action((a) => ({ ...a, transition: { ...a.transition, duration: 9 } })), 'the timing'), name: 'timing' },
    { name: 'web address', guide: 'web address of the variant\'s own link', make: async (m) => { put(root, 'reactions', link).make(m); await writeBaseline(m); put(root, 'reactions', [{ ...link[0], actions: [{ type: 'URL', url: 'https://example.org' }] }]).make(m); } }] },
  { what: 'A timeline', noticed: 'No', happens: GONE, changes: [put(frame, 'timelines', [{ id: 'mine' }], 'a timeline')] },
  { what: 'Dev resource, another plugin’s data', noticed: 'No', happens: GONE, changes: [
    put(root, 'getDevResourcesAsync', async () => [{ name: 'Mine', url: 'https://example.com' }], 'a dev resource'), { name: 'another plugin’s data', guide: 'another plugin\'s data', make: (m) => m.setSharedPluginData('another_plugin', 'note', 'mine') }] },
  { what: 'A comment', noticed: 'No', happens: 'Prism3 can’t read comments. What Figma does with one when its layer goes isn’t checked', changes: [], untested: 'a plugin has no way to read a comment, so there is nothing to run' },
  { what: 'A variable bound to a font', noticed: 'No', happens: GONE, changes: [
    { name: 'variable bound to a font', guide: 'a variable bound to a font', make: (m) => { const n = text(m); n.boundVariables = { ...n.boundVariables, fontFamily: [alias('mine')] }; } }] },
  { what: 'An edit accepted, or a variant updated with no record or after being adopted, before this version', noticed: 'No', happens: 'Not marked then, so removed with the size', alone: true, changes: [
    { name: 'accepted before', guide: 'an edit you stopped listing', make: async (m) => { await accept(m); unmarked(m); } },
    { name: 'updated with no record before', guide: 'a variant updated with no record', make: async (m) => { await unrecorded(m); unmarked(m); } },
    { name: 'adopted and updated before', guide: 'after Prism3 adopted it', make: async (m) => { await adopt(m); await update(await check(T), null, T); unmarked(m); } }] },
];

/* ── running it ────────────────────────────────────────────────────────────────────────────────────────────── */
const reset = async (): Promise<void> => {
  for (const d of T) for (const x of ofSize(d, 'large')) drop(x);
  keep();
  await update(await check(T), null, T);
  if (j([count().tag, count()['tag-group']]) !== j([[15, 15, 15], [1, 1, 1]])) throw new Error(`premise: every size is back (${j(count())})`);
};
await reset();
{
  keep(['small', 'medium'], T);
  const c = await check(T), u = await update(c, T, T);
  ok(count().tag[2] === 0 && !u.lines.some((l: string) => l.startsWith('tag large')), `row/untouched: a size nobody changed is removed (${count().tag})`);
  await reset();
}
/** `list`, each on a variant of its own: as many at once as there are variants to take them, the pickiest first. */
const batches = (list: Change[], alone?: true): Change[][] => {
  const out: Change[][] = [];
  let free: any[] = [];
  for (const x of [...list].sort((a, b) => large().filter((m) => !a.on || a.on(m)).length - large().filter((m) => !b.on || b.on(m)).length)) {
    let i = free.findIndex((m) => !x.on || x.on(m));
    if (alone || i < 0) { out.push([]); free = large(); i = free.findIndex((m) => !x.on || x.on(m)); }
    if (i < 0) throw new Error(`premise: no large Tag can take ${x.name}`);
    free.splice(i, 1);
    out.at(-1)!.push(x);
  }
  return out;
};
const guide = readFileSync(new URL('../../docs/public/guides/update-a-file-safely.md', import.meta.url), 'utf8');
const said = guide.slice(guide.indexOf('Some changes leave no trace in that record.'), guide.indexOf("A prototype link isn't counted"));
for (const r of ROWS) {
  if (r.untested) { console.log(`  – row/${r.what}: not run, because ${r.untested}`); continue; }
  const bad: string[] = [];
  for (const list of batches(r.changes, r.alone)) {
    const free = large(), on: [Change, any][] = [];
    for (const x of list) { const i = free.findIndex((m) => !x.on || x.on(m)); const m = free.splice(i, 1)[0]; await x.make(m); on.push([x, m]); }
    keep(['small', 'medium'], T);
    const c = await check(T), wrong: string[] = [];
    // Which change it was, for the failure's own line; the row is judged on the result below.
    for (const [x, m] of on) if (!!(await recordKeepsNow(m, m.name, { def: 'tag' })) !== (r.noticed === 'Yes')) wrong.push(x.name);
    const u = await update(c, T, T), line = u.lines.find((l: string) => l.startsWith('tag large')) ?? '';
    if (r.noticed === 'Yes') {
      const want = `tag large kept (15 variants): ${list[0].why ?? EDITED} (${list.length} variant${list.length === 1 ? '' : 's'}).`;
      if (offer(c).includes('"def":"tag"') || j(c.sizes?.kept) !== j([want]) || !says(u, want) || on.some(([, m]) => !kids('tag').includes(m)) || large().length !== 15) bad.push(`${wrong.join(', ') || list.map((x) => x.name).join(', ')} (${count().tag}; ${line || 'no line'}; check: ${j(c.sizes)})`);
    } else if (count().tag[2] !== 0 || line) bad.push(`${wrong.join(', ') || list.map((x) => x.name).join(', ')} (${count().tag}; ${line}; check: ${j(c.sizes)}; ${j(u.lines)})`);
    await reset();
  }
  ok(!bad.length, `row/${r.what}: ${r.noticed === 'Yes' ? 'kept, and named' : 'removed with its size'}, each of ${r.changes.length} (${bad.join('; ') || 'all'})`);
  if (r.noticed === 'No' && r.changes.some((x) => x.guide)) {
    const missing = r.changes.filter((x) => !x.guide || !said.includes(x.guide)).map((x) => x.name);
    ok(said.length > 0 && !missing.length, `guide/${r.what}: the guide names each (${missing.join(', ') || 'all'})`);
  }
}
// #6921: the record holds it since, so the guide's list of what leaves no trace mustn't.
ok(said.length > 0 && !/strokes/i.test(said), 'guide/Strokes counted in layout: the guide no longer lists it as leaving no trace');

/* A variant renamed, duplicated or added: each has a line of its own, and what stays differs. */
const NAMED: Row = { what: 'A variant renamed, duplicated or added', noticed: 'Yes', happens: 'Kept. A copy under the same name holds back the whole set, so nothing in it is written or removed. One renamed to another size isn’t part of the size any more, and stays', changes: [] };
ROWS.splice(ROWS.findIndex((r) => r.what.startsWith('An edit accepted as')), 0, NAMED);
for (const [label, name] of [['added', 'type=select, selection=unselected, size=large, state=custom'], ['duplicated, and named by Figma', 'type=select, selection=unselected, size=large, state=default2'], ['unreadable name', 'size=large, large copy']] as const) {
  const m = large()[3], c = w.shim.createComponentFromNode(w.shim.createFrame());
  c.name = name;
  // Figma's duplicate carries the shared data of the one it copies, its record's node id included.
  if (label.startsWith('dup')) for (const k of [STAMP_KEY, BASELINE_KEY]) c.setSharedPluginData(NS, k, m.getSharedPluginData(NS, k));
  set('tag').appendChild(c);
  keep(['small', 'medium'], T);
  const u = await update(await check(T), T, T), line = u.lines.find((l: string) => l.startsWith('tag large')) ?? '';
  ok(kids('tag').includes(c) && large().length === 16 && line.includes(`“${c.name}” isn’t one Prism3 built, or its name can’t be read`), `named/${label}: a variant Prism3 didn't build keeps the size whole, and is named (${count().tag}; ${line})`);
  await reset();
}
{
  const m = large()[3], c = w.shim.createComponentFromNode(w.shim.createFrame());
  c.name = m.name;
  for (const k of [STAMP_KEY, BASELINE_KEY]) c.setSharedPluginData(NS, k, m.getSharedPluginData(NS, k));
  set('tag').appendChild(c);
  keep(['small', 'medium'], T);
  const u = await update(await check(T), T, T);
  ok(large().length === 16 && u.lines.some((l: string) => l.startsWith('tag: not updated. 2 variants share the coordinate')), `named/duplicated under one name: the set is held back whole, and says so (${count().tag}; ${u.headline})`);
  await reset();
}
{
  const m = large()[3];
  m.name = m.name.replace('size=large', 'size=huge');
  keep(['small', 'medium'], T);
  const u = await update(await check(T), T, T);
  ok(kids('tag').includes(m) && large().length === 0, `named/renamed to another size: it stays, and the size it left is removed (${count().tag}; ${u.headline})`);
  drop(m);
  await reset();
}

/* ── the last moment: what only `theirsOn` reads, changed as the size is counted ── */
for (const [label, change] of [['bold', over('SEMANTIC_WEIGHT')], ['documentation link', put(root, 'documentationLinks', [{ uri: 'https://example.com' }])]] as const) {
  keep(['small', 'medium'], T);
  const c = await check(T), l = large(), real = l[14].getInstancesAsync, saved = w.shim._versions as unknown[];
  let k = 0;
  saved.push = (...a: unknown[]) => { delete (saved as { push?: unknown }).push; l[14].getInstancesAsync = async () => { if (++k === 2) await change.make(l[2]); return real(); }; return Array.prototype.push.apply(saved, a); };
  const u = await update(c, T, T);
  l[14].getInstancesAsync = real;
  ok(k >= 2 && large().length === 15 && says(u, 'tag large kept (15 variants): it changed since the check (1 variant).'), `counted/${label}: one changed while its size is counted keeps the size (${count().tag}; ${u.lines.find((x: string) => x.startsWith('tag large'))})`);
  await reset();
}

/* ── a component with no set: Spinner, whose sizes follow the buttons' ── */
{
  const B = ['button', 'button-destructive', 'button-neutral', 'icon-button', 'icon-button-destructive', 'icon-button-neutral'], S = ['spinner'];
  const def = componentDefs.find((d) => d.id === 'spinner')!;
  keep();
  await make(def);
  w.arm();
  const spinners = (): any[] => w.every().filter((n) => n.type === 'COMPONENT' && String(n.name).startsWith('spinner/'));
  const big = (): any => spinners().find((c) => c.name === 'spinner/large');
  const WORDS = 'Shows that something is loading.';
  const again = async (): Promise<void> => {
    if (big()) drop(big());
    keep();
    await update(await check(S), null, S);
    if (!big()) throw new Error('premise: large Spinner is back');
    writeDescription(big(), WORDS); // as the build writes and records it
  };
  await again();
  for (const [label, why, change] of [
    ['untouched', '', () => {}],
    ['description', EDITED, (m: any) => { m.description = 'Use on hero cards.'; }],
    ['description, no record of one', EDITED, (m: any) => { m.setSharedPluginData(NS, 'description', ''); m.description = 'Use on hero cards.'; }],
    ['description, already deprecated', EDITED, (m: any) => { m.description = `${DEPRECATED_MARK} Use on hero cards.`; }],
    ['documentation link', EDITED, (m: any) => { m.documentationLinks = [{ uri: 'https://example.com' }]; }],
    ['opacity', EDITED, (m: any) => { m.opacity = 0.5; }],
  ] as [string, string, (m: any) => void][]) {
    const m = big(), n = spinners().length;
    change(m);
    keep(['small', 'medium'], B);
    const c = await check(S), u = await update(c, S, S), line = `spinner large kept (1 variant): ${why} (1 variant).`;
    const quiet = label.endsWith('deprecated'); // kept and marked already, so the result has nothing to say of it
    ok(why ? spinners().includes(m) && j(c.sizes?.kept) === j([line]) && (quiet || says(u, line)) : !spinners().includes(m) && spinners().length === n - 1,
      `spinner/${label}: ${why ? 'keeps it, and is named' : 'one nobody changed is removed'} (${spinners().map((x) => x.name)}; ${j(c.sizes?.kept)}; ${u.headline})`);
    await again();
  }
}

{
  const odd = ROWS.filter((r) => (r.noticed === 'Yes') !== r.happens.startsWith('Kept')).map((r) => r.what);
  ok(!odd.length, `columns/agree: a row says "Kept" exactly where the change is noticed (${odd.join('; ') || 'all'})`);
}

if (process.argv.includes('--table')) console.log(['', '| What a person changes | Noticed? | What happens |', '|---|---|---|', ...ROWS.map((r) => `| ${r.what} | ${r.noticed} | ${r.happens} |`)].join('\n'));
finish();
