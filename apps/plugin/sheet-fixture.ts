/**
 * A COMPONENT PRISM3 DIDN'T MAKE, typed by hand (#4365): names with spaces, a dot and a slash, raw and mixed values, a variable
 * from a library and one that is gone, two layers of one name, and a missing variant. `test-component-read.ts` reads it,
 * `test-component-sheet.ts` draws it, and `tools/docs-sheets/component-sheet.ts` takes its picture.
 */
import type { FactsHost } from './src/component-facts';

export type N = Record<string, unknown> & { children?: N[]; parent?: unknown };
export const MIXED = Symbol('figma.mixed');
/** A node with its children's `parent` set, as Figma's have. */
export const node = (type: string, name: string, more: N = {}): N => {
  const n: N = { id: `${type}:${name}`, type, name, visible: true, ...more };
  for (const c of n.children ?? []) c.parent = n;
  return n;
};
export const varOf = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
export const solid = (r: number, g: number, b: number, more: N = {}) => ({ type: 'SOLID', visible: true, opacity: 1, color: { r, g, b }, ...more });
export const boundPaint = (id: string) => solid(1, 1, 1, { boundVariables: { color: varOf(id) } });

// Someone else's file: names with spaces, a dot and a slash, a variable from a library, and one that is gone.
export const VARS: Record<string, unknown> = {
  v1: { name: 'Space 2.5/x', variableCollectionId: 'c1', remote: false },
  v2: { name: 'Brand/Main', variableCollectionId: 'c2', remote: true },
  v3: { name: 'Brand/Hover', variableCollectionId: 'c2', remote: true },
};
const STYLES: Record<string, unknown> = { s1: { name: 'Body/Regular', remote: false }, s2: { name: 'Raised', remote: true } };
export const foreignHost: FactsHost = {
  variables: { getVariableByIdAsync: async (id) => VARS[id] ?? null, getVariableCollectionByIdAsync: async (id) => ({ name: id === 'c1' ? 'Sizes' : 'Colors' }) },
  getStyleByIdAsync: async (id) => STYLES[id] ?? null,
  getNodeByIdAsync: async (id) => (id === 'star' ? { name: 'Star', parent: { type: 'PAGE' } } : null),
};

const frame = { layoutMode: 'HORIZONTAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'FIXED', itemSpacing: 6, primaryAxisAlignItems: 'MIN', layoutWrap: 'NO_WRAP', counterAxisSpacing: 0,
  paddingTop: 0, paddingBottom: 0, topLeftRadius: 4, topRightRadius: 4, bottomRightRadius: 0, bottomLeftRadius: 0, opacity: 1 };
export const chip = (size: string, state: string): N => {
  const art = node('FRAME', 'art', { layoutMode: 'NONE', width: 12, height: 12, children: [node('GROUP', 'g', { children: [node('VECTOR', 'v', { fills: [solid(0, 0, 0)] }), node('VECTOR', 'v', { fills: [solid(0, 0, 0)] })] })] });
  const badgeMain = node('COMPONENT', 'Tone=info', { remote: true, width: 20, height: 20, boundVariables: { paddingLeft: varOf('v2') }, parent: { type: 'COMPONENT_SET', name: 'Count' } });
  // An instance hands its main's binding on; the only thing set here is the fill, and one text inside.
  const badge = node('INSTANCE', 'badge', { getMainComponentAsync: async () => badgeMain, width: 20, height: 20, layoutMode: 'HORIZONTAL', paddingLeft: 9, paddingRight: 9, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG',
    boundVariables: { paddingLeft: varOf('v2') }, fills: [boundPaint('v3')], strokes: [solid(1, 0, 0)],
    overrides: [{ id: 'INSTANCE:badge', overriddenFields: ['fills'] }, { id: 'deep', overriddenFields: ['characters'] }],
    findAll: (f: (x: unknown) => boolean) => [node('TEXT', 'number', { id: 'deep' }), node('VECTOR', 'dot', { id: 'other', fills: [solid(0, 1, 0)] })].filter(f) });
  const swap = node('INSTANCE', 'icon', { visible: false, componentPropertyReferences: { mainComponent: 'Icon#1:2', visible: 'Show icon#1:3' }, overrides: [], getMainComponentAsync: async () => node('COMPONENT', 'Star', { parent: { type: 'PAGE' } }) });
  return node('COMPONENT', `Size=${size}, State=${state}`, { ...frame, height: size === 'S' ? 24 : 32, paddingLeft: 10, paddingRight: size === 'S' ? 10 : 14,
    boundVariables: { paddingLeft: varOf('v1') },
    fills: state === 'Hover' ? [boundPaint('v3')] : [boundPaint('v2'), solid(0, 0, 0, { opacity: 0.08 })],
    strokes: [], strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1,
    effectStyleId: 's2',
    children: [swap,
      node('TEXT', 'label', { textStyleId: 's1', fills: [solid(1, 1, 1)], componentPropertyReferences: { characters: 'Label#1:1' }, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' }),
      node('TEXT', 'label', { textStyleId: '', fontName: { family: 'Inter', style: 'Medium' }, fontSize: 11, lineHeight: { unit: 'PIXELS', value: 16 }, fills: MIXED, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' }),
      art, badge,
      ...(size === 'L' ? [node('ELLIPSE', 'a/b', { width: 6, height: 6, fills: [boundPaint('gone')], effects: [{ type: 'DROP_SHADOW', visible: true, offset: { x: 0, y: 2 }, radius: 4, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.25 } }] })] : [])] });
};
const PROPS = {
  Size: { type: 'VARIANT', defaultValue: 'S', variantOptions: ['S', 'L'] }, State: { type: 'VARIANT', defaultValue: 'Rest', variantOptions: ['Rest', 'Hover'] },
  'Label#1:1': { type: 'TEXT', defaultValue: 'Chip' }, 'Icon#1:2': { type: 'INSTANCE_SWAP', defaultValue: 'star', preferredValues: [{ type: 'COMPONENT', key: 'x' }] }, 'Show icon#1:3': { type: 'BOOLEAN', defaultValue: false },
  'Mark#1:4': { type: 'INSTANCE_SWAP', defaultValue: 'nobody' },
};
/** Dragged about: the last size first, and one variant missing. */
export const foreignSet = (more: N = {}): N => node('COMPONENT_SET', 'Chip', { key: 'k', remote: false, componentPropertyDefinitions: PROPS, children: [chip('L', 'Hover'), chip('S', 'Rest'), chip('L', 'Rest')], ...more });
export const foreignChip = (): { set: N; host: FactsHost } => ({ set: foreignSet(), host: foreignHost });
