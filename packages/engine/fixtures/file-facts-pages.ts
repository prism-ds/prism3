/**
 * A multi-page file facts snapshot (#2853): the fixture for the resumable scan's merge. Every case that crosses a
 * page or a batch boundary has a layer on each side of it:
 *   · one local variable bound on pages 1 and 2 (its `boundLayers` sum), one never bound (it appears only through the
 *     definitions part);
 *   · a library variable reached only by a binding on page 2, and a second library variable reached only through the
 *     first one's alias (both join from a usage part);
 *   · a local paint style used on pages 1 and 3, and a library text style used only on page 3;
 *   · a local component used on pages 1 and 2, and a library component in a set used on page 2;
 *   · the same raw fill, radius and padding on three pages (one usage row each, counts summed);
 *   · an icon and a button by name, a hidden layer, a mixed-run-free text layer, a section holding two frames, a frame
 *     with an explicit mode, an empty page, and names and text with quotes, backslashes, control characters and
 *     non-Latin script, so a byte-bounded slice of the report has escapes and multibyte characters to cut around.
 * Plain data: `sourceFromSnapshot` serves it, so the engine test and the capture script's self-test scan the same file.
 */
import type { FactsNode, FactsSnapshot } from '../file-facts';

const rgb = (r: number, g: number, b: number) => ({ r, g, b });
const solid = (c: { r: number; g: number; b: number }, extra: Record<string, unknown> = {}) => ({ type: 'SOLID', color: c, visible: true, ...extra });
const bound = (id: string) => ({ type: 'VARIABLE_ALIAS', id });

const node = (id: string, type: string, name: string, more: Record<string, unknown> = {}, children?: FactsNode[]): FactsNode =>
  ({ id, type, name, ...(children ? { children } : {}), ...more }) as FactsNode;

const card = (p: string, n: number): FactsNode => node(`${p}:card${n}`, 'FRAME', `Card ${n}`, {
  x: n * 400, y: 0, width: 360, height: 240, fills: [solid(rgb(1, 1, 1))], cornerRadius: 8,
  layoutMode: 'VERTICAL', itemSpacing: 12, paddingTop: 16, paddingRight: 16, paddingBottom: 16, paddingLeft: 16,
}, [
  node(`${p}:title${n}`, 'TEXT', 'Title', { fills: [solid(rgb(0.1, 0.1, 0.1))], fontName: { family: 'Inter', style: 'Bold' }, fontSize: 20, fontWeight: 700, lineHeight: { unit: 'PIXELS', value: 28 } }),
  node(`${p}:icon${n}`, 'VECTOR', 'chevron', { fills: [solid(rgb(0.2, 0.2, 0.2))] }),
]);

export const factsPagesSnapshot = (): FactsSnapshot => ({
  collections: [
    { id: 'c:prim', name: 'Primitives', modes: [{ modeId: 'm:p', name: 'Value' }], defaultModeId: 'm:p' },
    { id: 'c:sem', name: 'Semantic', modes: [{ modeId: 'm:l', name: 'Light' }, { modeId: 'm:d', name: 'Dark' }], defaultModeId: 'm:l' },
  ],
  variables: [
    { id: 'v:blue', name: 'blue/500', variableCollectionId: 'c:prim', resolvedType: 'COLOR', valuesByMode: { 'm:p': rgb(0, 0.4, 1) }, scopes: ['ALL_FILLS'] },
    { id: 'v:ink', name: 'ink/900', variableCollectionId: 'c:prim', resolvedType: 'COLOR', valuesByMode: { 'm:p': rgb(0.05, 0.05, 0.05) } },
    { id: 'v:action', name: 'action/bg', variableCollectionId: 'c:sem', resolvedType: 'COLOR', valuesByMode: { 'm:l': bound('v:blue'), 'm:d': bound('v:ink') }, description: 'Primary "action" fill \\ both modes' },
    { id: 'v:unused', name: 'space/unused', variableCollectionId: 'c:prim', resolvedType: 'FLOAT', valuesByMode: { 'm:p': 24 } },
    { id: 'v:radius', name: 'radius/md', variableCollectionId: 'c:prim', resolvedType: 'FLOAT', valuesByMode: { 'm:p': 8 } },
  ],
  styles: {
    paint: [{ id: 's:surface', name: 'Surface/Raised', paints: [solid(rgb(0.98, 0.98, 0.98))], description: 'Tab\there, newline\nthere' }],
    text: [{ id: 's:body', name: 'Body/Regular', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16, lineHeight: { unit: 'PERCENT', value: 150 }, letterSpacing: { unit: 'PIXELS', value: 0 } }],
    effect: [], grid: [],
  },
  components: [
    { id: 'k:badge', name: 'Badge', remote: false },
    { id: 'k:btn', name: 'Size=Large', key: 'lib-btn', remote: true, setName: 'Button', setKey: 'lib-btn-set' },
  ],
  library: {
    collections: [{ id: 'c:lib', name: 'Library tokens', key: 'lib-coll', remote: true, modes: [{ modeId: 'm:x', name: 'Mode 1' }], defaultModeId: 'm:x' }],
    variables: [
      { id: 'v:libaccent', name: 'accent', key: 'lib-accent', remote: true, variableCollectionId: 'c:lib', resolvedType: 'COLOR', valuesByMode: { 'm:x': bound('v:libbase') } },
      { id: 'v:libbase', name: 'base/accent', key: 'lib-base', remote: true, variableCollectionId: 'c:lib', resolvedType: 'COLOR', valuesByMode: { 'm:x': rgb(0.9, 0.2, 0.5) } },
    ],
    styles: [{ id: 's:libhead', name: 'Heading/Display', type: 'TEXT', key: 'lib-head', remote: true, fontName: { family: 'Noto Sans JP', style: 'Black' }, fontSize: 48 }],
  },
  pages: [
    { id: 'p:1', name: 'Cover "one" \\ 表紙', children: [
      card('p1', 1),
      node('p1:cta', 'FRAME', 'CTA', { width: 200, height: 48, fills: [{ ...solid(rgb(0, 0.4, 1)), boundVariables: { color: bound('v:action') } }], cornerRadius: 8, boundVariables: { topLeftRadius: bound('v:radius') } }, [
        node('p1:cta-label', 'TEXT', 'Label', { fills: [solid(rgb(1, 1, 1))], fontName: { family: 'Inter', style: 'Medium' }, fontSize: 16, fontWeight: 500, lineHeight: { unit: 'AUTO' } }),
      ]),
      node('p1:surface', 'RECTANGLE', 'Panel', { fills: [solid(rgb(0.98, 0.98, 0.98))], fillStyleId: 's:surface' }),
      node('p1:badge', 'INSTANCE', 'Badge', { mainComponentId: 'k:badge', fills: [solid(rgb(1, 0.8, 0))] }, [
        node('p1:badge-dot', 'ELLIPSE', 'dot', { fills: [solid(rgb(1, 0, 0))] }),
      ]),
      node('p1:hidden', 'FRAME', 'Old draft', { visible: false, fills: [solid(rgb(1, 0, 1))] }, [node('p1:hidden-kid', 'TEXT', 'never read', { fontSize: 99 })]),
      node('p1:sec', 'SECTION', 'Flows   «ünïcödé» \u{1F600}', { x: 0, y: 600, width: 2000, height: 900, fills: [] }, [card('p1s', 5), card('p1s', 6)]),
    ] },
    { id: 'p:2', name: 'Screens\tdark', children: [
      card('p2', 2),
      node('p2:dark', 'FRAME', 'Home — dark', { width: 390, height: 844, fills: [solid(rgb(0.05, 0.05, 0.05))], explicitVariableModes: { 'c:sem': 'm:d' } }, [
        node('p2:fab', 'FRAME', 'button primary', { fills: [{ ...solid(rgb(0.9, 0.2, 0.5)), boundVariables: { color: bound('v:libaccent') } }], cornerRadius: 24 }),
        node('p2:btn', 'INSTANCE', 'Button', { mainComponentId: 'k:btn', fills: [{ ...solid(rgb(0, 0.4, 1)), boundVariables: { color: bound('v:action') } }] }),
        node('p2:badge', 'INSTANCE', 'Badge', { mainComponentId: 'k:badge', fills: [solid(rgb(1, 0.8, 0))] }),
        node('p2:missing', 'INSTANCE', 'Detached?', { mainComponentId: 'k:gone' }),
      ]),
    ] },
    { id: 'p:3', name: 'Type 書体 "\\u0000"', children: [
      card('p3', 3),
      node('p3:head', 'TEXT', 'Display', { fills: [solid(rgb(0.1, 0.1, 0.1))], textStyleId: 's:libhead', fontName: { family: 'Noto Sans JP', style: 'Black' }, fontSize: 48 }),
      node('p3:body', 'TEXT', 'Body \u0001\u001f', { fills: [solid(rgb(0.98, 0.98, 0.98))], fillStyleId: 's:surface', textStyleId: 's:body', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16 }),
      node('p3:icons', 'FRAME', 'Icons', { fills: [solid(rgb(1, 1, 1))], strokes: [solid(rgb(0.8, 0.8, 0.8))] }, [node('p3:star', 'STAR', 'rating', { fills: [solid(rgb(1, 0.7, 0))] })]),
    ] },
    { id: 'p:4', name: 'Empty', children: [] },
  ],
});
