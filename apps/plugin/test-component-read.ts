/**
 * THE COMPONENT READER ON A COMPONENT PRISM3 DIDN'T MAKE (#4365 PR 1). `test-roundtrip.ts` holds the reader to all of our own
 * definitions; nothing there is raw, mixed, missing, unnamed or from a library. Here every node and every expected value is
 * typed by hand, so the reader is checked against what a person would say of the layers, not against its own reading.
 *
 *   npx tsx apps/plugin/test-component-read.ts
 *
 * Mutations, each failing the line named:
 *   show a bound value's px when its variable has no name   → `unread/a variable with no name`
 *   read an instance's fields without `ownOverrides`         → `instance/only what is set on it`
 *   list missing variants for a library's set               → `library/says nothing of missing variants`
 *   name a variant's lost set by its values                 → `library/no set in reach`
 *   drop the repeat number of a same-named layer            → `parts/same names stay apart`
 *   sort by layer order                                     → `order/rows follow the properties`
 *   read a hidden paint as shown, or a hidden outline       → `paint/a hidden outline and a hidden paint`
 *   report the gap of a spread row, or a grid's old gap     → `spacing/a grid gives its own two gaps`
 *   drop a gradient's opacity, or a bound paint's           → `paint/a gradient keeps`, `paint/one variable at 100%`
 *   call a bound shadow raw                                 → `effects/a shadow with variables`
 *   keep one kind for a part                                → `parts/a name that is text in one variant`
 */
import { readFacts, targetOf, type FactsHost } from './src/component-facts';
import { CANNOT_KNOW, NOT_READ, specOfFacts, type ReadSpec } from './src/component-read';

let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4365 ${label}`); else { failed++; console.error(`  ✗ #4365 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${g}`); };

type N = Record<string, unknown> & { children?: N[]; parent?: unknown };
const MIXED = Symbol('figma.mixed');
/** A node with its children's `parent` set, as Figma's have. */
const node = (type: string, name: string, more: N = {}): N => {
  const n: N = { id: `${type}:${name}`, type, name, visible: true, ...more };
  for (const c of n.children ?? []) c.parent = n;
  return n;
};
const varOf = (id: string) => ({ type: 'VARIABLE_ALIAS', id });
const solid = (r: number, g: number, b: number, more: N = {}) => ({ type: 'SOLID', visible: true, opacity: 1, color: { r, g, b }, ...more });
const boundPaint = (id: string) => solid(1, 1, 1, { boundVariables: { color: varOf(id) } });

// Someone else's file: names with spaces, a dot and a slash, a variable from a library, and one that is gone.
const VARS: Record<string, unknown> = {
  v1: { name: 'Space 2.5/x', variableCollectionId: 'c1', remote: false },
  v2: { name: 'Brand/Main', variableCollectionId: 'c2', remote: true },
  v3: { name: 'Brand/Hover', variableCollectionId: 'c2', remote: true },
};
const STYLES: Record<string, unknown> = { s1: { name: 'Body/Regular', remote: false }, s2: { name: 'Raised', remote: true } };
const host: FactsHost = {
  variables: { getVariableByIdAsync: async (id) => VARS[id] ?? null, getVariableCollectionByIdAsync: async (id) => ({ name: id === 'c1' ? 'Sizes' : 'Colors' }) },
  getStyleByIdAsync: async (id) => STYLES[id] ?? null,
  getNodeByIdAsync: async (id) => (id === 'star' ? { name: 'Star', parent: { type: 'PAGE' } } : null),
};

const frame = { layoutMode: 'HORIZONTAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'FIXED', itemSpacing: 6, primaryAxisAlignItems: 'MIN', layoutWrap: 'NO_WRAP', counterAxisSpacing: 0,
  paddingTop: 0, paddingBottom: 0, topLeftRadius: 4, topRightRadius: 4, bottomRightRadius: 0, bottomLeftRadius: 0, opacity: 1 };
const chip = (size: string, state: string): N => {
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
const set = (more: N = {}): N => node('COMPONENT_SET', 'Chip', { key: 'k', remote: false, componentPropertyDefinitions: PROPS, children: [chip('L', 'Hover'), chip('S', 'Rest'), chip('L', 'Rest')], ...more });
const readSet = async (n: N): Promise<ReadSpec> => specOfFacts(await readFacts(n, host));
const values = (s: ReadSpec, part: string, where: Record<string, string>): unknown => s.redlines.find((r) => Object.entries(r.where).every(([a, v]) => where[a] === v))?.parts.find((p) => p.part === part)?.values;
const roles = (s: ReadSpec, part: string, where: Record<string, string>): unknown => s.colors.find((r) => Object.entries(r.where).every(([a, v]) => where[a] === v))?.parts.find((p) => p.part === part)?.roles;

console.log("a component Prism3 didn't make\n");
const s = await readSet(set());
is(s.axes, [{ name: 'Size', values: ['S', 'L'], kind: 'size', default: 'S' }, { name: 'State', values: ['Rest', 'Hover'], kind: 'state', default: 'Rest' }], 'properties/the variant properties, their values and defaults, as the panel lists them');
is(s.properties, [{ name: 'Label', type: 'TEXT', default: 'Chip' }, { name: 'Icon', type: 'INSTANCE_SWAP', default: 'Star', preferred: 1 }, { name: 'Show icon', type: 'BOOLEAN', default: false }, { name: 'Mark', type: 'INSTANCE_SWAP', unread: true }],
  'properties/a swap whose default Figma can\'t find is marked, not left blank');
is([s.members, s.missing], [3, { count: 1, some: [{ Size: 'S', State: 'Hover' }] }], 'missing/the one combination with no variant is named');
is(s.redlines.map((r) => r.where), [{ Size: 'S' }, { Size: 'L' }], 'order/rows follow the properties, not the layers, which start at L');
is(s.anatomy.map((p) => [p.part, p.kind, p.members]), [['root', 'frame', 3], ['icon', 'swap', 3], ['label', 'text', 3], ['label [2]', 'text', 3], ['art', 'glyph', 3], ['badge', 'instance', 3], ['a\\|b', 'shape', 2]],
  'parts/same names stay apart, a drawing is one part, and a slash in a name is no path');
is(s.anatomy.find((p) => p.part === 'a\\|b')!.when, { Size: ['L'] }, 'parts/the part only L has says so');
is([s.anatomy[1].shownBy, s.anatomy[1].hidden, s.anatomy[2].filledBy], [[{ property: 'Show icon', members: 3 }], undefined, [{ property: 'Label', members: 3 }]], 'parts/a layer a property hides is not a hidden layer');
is(values(s, 'root', { Size: 'L' }), { paddingRight: { raw: '14', px: 14 }, paddingLeft: { variable: 'Space 2.5/x', id: 'v1', px: 10 }, gap: { raw: '6', px: 6 }, height: { raw: '32', px: 32 }, radiusTopLeft: { raw: '4', px: 4 }, radiusTopRight: { raw: '4', px: 4 } },
  'spacing/a variable by the name the file gives it, a raw number as raw, no width on a layer that hugs, no stroke width where nothing is stroked');
is(roles(s, 'root', { State: 'Rest', Size: 'S' }), { fill: [{ variable: 'Brand/Main', id: 'v2' }, { raw: '#000000 8%' }] }, 'color/both paints of a two-paint fill, in order, with the raw one\'s opacity');
is(roles(s, 'root', { State: 'Hover', Size: 'L' }), { fill: [{ variable: 'Brand/Hover', id: 'v3' }] }, 'color/hover');
is(roles(s, 'art', { State: 'Rest', Size: 'S' }), { icon: [{ raw: '#000000' }] }, 'color/a drawing\'s color, once');
is(s.type[0].parts, [{ part: 'label', type: { style: 'Body/Regular', id: 's1' } }, { part: 'label [2]', type: { raw: 'Inter Medium 11 / 16px' } }], 'type/a style by name, and type with no style as it is set');
is(s.effects, [{ where: {}, parts: [{ part: 'root', effect: [{ style: 'Raised', id: 's2' }] }, { part: 'a\\|b', effect: [{ raw: 'drop shadow 0 2 4 0 #000000 25%' }] }] }], 'effects/a style by name, and a raw shadow in full');

const gone = roles(s, 'a\\|b', { State: 'Rest', Size: 'L' }) as { fill: { unread?: string; raw?: string; variable?: string }[] };
ok(!!gone.fill[0].unread && !gone.fill[0].raw && !gone.fill[0].variable, 'unread/a variable with no name is marked, never shown as the raw color beside it');
ok(s.unread.some((u) => u.startsWith('label, fills')) && s.unread.some((u) => u === '1 variable has no name Figma will give'), `unread/mixed color and the unnamed variable are both listed (${s.unread.join('; ')})`);

const badge = s.nesting.find((n) => n.part === 'badge')!;
is(badge, { part: 'badge', kind: 'instance', components: [{ name: 'Count', remote: true }], variant: { Tone: 'info' }, key: [], rows: [{ where: {}, component: 'Count', variant: { Tone: 'info' } }], exposed: false, inside: ['number: characters'] },
  'nesting/what it is built from, the variant, that it is from a library, and what is set inside it');
is([values(s, 'badge', { Size: 'S' }), roles(s, 'badge', { State: 'Rest', Size: 'S' })], [undefined, { fill: [{ variable: 'Brand/Hover', id: 'v3' }] }], 'instance/only what is set on it: its component\'s padding, stroke and dot are not this component\'s');
is(s.nesting.find((n) => n.part === 'icon'), { part: 'icon', kind: 'swap', properties: [{ property: 'Icon', members: 3 }], shownBy: [{ property: 'Show icon', members: 3 }], components: [{ name: 'Star', remote: false }], inside: [] }, 'nesting/a swap names its property and what shows it');

// A LIBRARY, read through an instance in another file.
const lib = set({ remote: true });
const main = (lib.children as N[])[1];
const inst = node('INSTANCE', 'Chip', { getMainComponentAsync: async () => main });
const t = await targetOf(inst);
ok(typeof t !== 'string' && t.node === lib && t.from === 'instance', 'library/an instance leads to its set');
const l = specOfFacts(await readFacts(lib, host, { from: 'instance' }));
is([l.remote, l.whole, l.members, l.missing], [true, false, 3, null], 'library/says nothing of missing variants: Figma may not hand over the whole list');
is(JSON.stringify(l.colors) === JSON.stringify(s.colors) && JSON.stringify(l.redlines) === JSON.stringify(s.redlines), true, 'library/the values are the ones read beside the set');
const lone = node('COMPONENT', 'Size=S, State=Rest', { ...chip('S', 'Rest'), remote: true, parent: null });
Object.defineProperty(lone, 'componentPropertyDefinitions', { get: () => { throw new Error('Can only get definitions of a set'); } });
const o = await targetOf(node('INSTANCE', 'x', { getMainComponentAsync: async () => lone }));
const one = specOfFacts(await readFacts((o as { node: unknown }).node, host, { from: 'instance' }));
is([one.kind, one.whole, one.members, one.missing, one.axes.map((a) => `${a.name}=${a.values}`)], ['component', false, 1, null, ['Size=S', 'State=Rest']], 'library/no set in reach: one variant, and it says so');
ok(one.unread.some((u) => u.includes("can't list this component's properties")), 'library/no set in reach: the properties are marked unread');
const orphan = await readSet(node('COMPONENT', 'Card', { children: [node('INSTANCE', 'x', { overrides: [], getMainComponentAsync: async () => node('COMPONENT', 'Tone=info', { remote: true, parent: null }) })] }));
ok(orphan.unread.some((u) => u.includes('gives the variant and not its set')), 'nesting/a nested variant whose set is out of reach is marked, not named by its values');

// Where the selection isn't the component.
is([typeof (await targetOf(node('FRAME', 'f', { parent: { type: 'PAGE' } }))), ((await targetOf(main.children![0].type === 'INSTANCE' ? main.children![1] : main)) as { from?: string }).from, (await targetOf(node('INSTANCE', 'x', { getMainComponentAsync: async () => null })))],
  ['string', 'layer', 'Figma gives no main component for this instance'], 'target/a plain frame is refused, a layer inside leads to the component, and an instance with no main says why');

// Damage Figma allows.
const broken = set({ children: [chip('S', 'Rest'), chip('S', 'Rest')] });
Object.defineProperty(broken, 'componentPropertyDefinitions', { get: () => { throw new Error('Component set has existing errors'); } });
const twice = await readSet(broken);
ok(twice.members === 1 && twice.unread.some((u) => u.startsWith('Two variants are named "Size=S, State=Rest"')) && twice.unread.some((u) => u.startsWith("Figma can't list") && !u.includes('existing errors')), 'damage/two variants of one name: the second is named and left out, and the refused property list is named');
const plain = await readSet(node('COMPONENT', 'Card', { layoutMode: 'NONE', width: 200, height: 100, fills: [{ type: 'IMAGE', visible: true }, { type: 'GRADIENT_LINEAR', visible: true, gradientStops: [{ position: 0, color: { r: 0, g: 0, b: 0, a: 1 }, boundVariables: { color: varOf('v2') } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0 } }] }] }));
is([plain.axes, plain.members, plain.missing, values(plain, 'root', {})], [[], 1, { count: 0, some: [] }, { height: { raw: '100', px: 100 }, width: { raw: '200', px: 200 } }], 'single/a component with no variants');
is(roles(plain, 'root', {}), { fill: [{ raw: 'image' }, { gradient: 'linear', stops: [{ at: 0, color: { variable: 'Brand/Main', id: 'v2' } }, { at: 1, color: { raw: '#000000 0%' } }] }] }, 'single/an image is called one, and a gradient names each stop');
ok(Object.keys(CANNOT_KNOW).length === 7 && NOT_READ.length === 8, 'the lists of what a read can\'t know and leaves out are stated');

// #6222's review: a component whose variants differ in ways a first reading missed. Each was a wrong value with nothing marked.
console.log('\nvariants that differ in kind, and values a layer adds to\n');
const two = (rest: N[], hover: N[], more: [N, N] = [{}, {}]): N => node('COMPONENT_SET', 'T', { key: 't', remote: false, componentPropertyDefinitions: { State: { type: 'VARIANT', defaultValue: 'Rest', variantOptions: ['Rest', 'Hover'] } },
  children: [node('COMPONENT', 'State=Rest', { layoutMode: 'NONE', ...more[0], children: rest }), node('COMPONENT', 'State=Hover', { layoutMode: 'NONE', ...more[1], children: hover })] });
const gradient = (opacity: number, t: number[][] = [[1, 0, 0], [0, 1, 0]]): unknown => ({ type: 'GRADIENT_LINEAR', visible: true, opacity, gradientTransform: t, gradientStops: [{ position: 0, color: { r: 0, g: 0, b: 0, a: 1 } }, { position: 0.4, color: { r: 1, g: 1, b: 1, a: 1 } }] });
const STOPS = [{ at: 0, color: { raw: '#000000' } }, { at: 0.4, color: { raw: '#FFFFFF' } }];
const g = await readSet(two([], [], [{ fills: [gradient(1)] }, { fills: [gradient(0.2, [[0, 1, 0], [-1, 0, 1]])] }]));
is([roles(g, 'root', { State: 'Rest' }), roles(g, 'root', { State: 'Hover' })], [{ fill: [{ gradient: 'linear', stops: STOPS }] }, { fill: [{ gradient: 'linear', stops: STOPS, turn: 'top to bottom', opacity: 0.2 }] }], 'paint/a gradient keeps its own opacity, its stops\' places and which way it runs');
const odd = await readSet(two([], [], [{ fills: [gradient(1, [[0.7, 0.7, -0.2], [-0.7, 0.7, 0.5]])] }, {}]));
ok(JSON.stringify(roles(odd, 'root', { State: 'Rest' })).includes('"turn":"transform 0.7 0.7 -0.2 -0.7 0.7 0.5"'), 'paint/a gradient at any other turn gives Figma\'s own transform, never a worked-out angle');
const wash = (opacity: number): unknown => ({ ...boundPaint('v2'), opacity });
const w = await readSet(two([], [], [{ fills: [wash(1)] }, { fills: [wash(0.1)] }]));
is(roles(w, 'root', { State: 'Hover' }), { fill: [{ variable: 'Brand/Main', id: 'v2', opacity: 0.1 }] }, 'paint/one variable at 100% and at 10% is two values');
const own = specOfFacts(await readFacts(two([], [], [{ fills: [wash(0.1)] }, {}]), { ...host, variables: { ...host.variables, getVariableByIdAsync: async (id) => ({ ...(VARS[id] as object), resolveForConsumer: () => ({ value: { r: 0, g: 0, b: 0, a: 0.1 } }) }) } }));
is(roles(own, 'root', { State: 'Rest' }), { fill: [{ variable: 'Brand/Main', id: 'v2' }] }, 'paint/an opacity that is the variable\'s own color\'s is not the layer\'s');
const hid = await readSet(two([node('FRAME', 'mark', { layoutMode: 'NONE', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', children: [node('VECTOR', 'v', { visible: false, fills: [solid(1, 0, 0)] }), node('VECTOR', 'v', { fills: [solid(0, 0, 1)] })] })], [], [{ fills: [solid(1, 0, 0, { visible: false }), solid(0, 1, 0)] }, {}]));
is([roles(hid, 'mark', { State: 'Rest' }), roles(hid, 'root', { State: 'Rest' })], [{ icon: [{ raw: '#0000FF' }] }, { fill: [{ raw: '#00FF00' }] }], 'paint/a hidden outline and a hidden paint give no color');
const shadow = { type: 'DROP_SHADOW', visible: true, offset: { x: 0, y: 2 }, radius: 4, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.2 }, boundVariables: { color: varOf('v2'), radius: varOf('v1') } };
const sh = await readSet(two([], [], [{ effects: [shadow], strokes: [solid(0, 0, 0)], strokeWeight: 1, dashPattern: [4, 2] }, {}]));
is(sh.effects[0].parts[0].effect, [{ held: 'drop shadow 0 2 4 0 #000000 20%', variables: { color: { variable: 'Brand/Main', id: 'v2' }, radius: { variable: 'Space 2.5/x', id: 'v1' } } }], 'effects/a shadow with variables names them, and is not raw');
is((values(sh, 'root', { State: 'Rest' }) as { strokeDash: unknown }).strokeDash, { raw: '4 2' }, 'spacing/a stroke\'s dashes');
const ty = await readSet(two([node('TEXT', 't', { textStyleId: '', fontName: { family: 'Inter', style: 'Medium' }, fontSize: 11, boundVariables: { fontSize: [varOf('v1')] }, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' })], []));
is(ty.type[0].parts[0].type, { held: 'Inter Medium 11', variables: { fontSize: { variable: 'Space 2.5/x', id: 'v1' } } }, 'type/a font with a variable for its size names it, and is not raw');
const lead = [node('TEXT', 'lead', { textStyleId: 's1' })], icon = [node('INSTANCE', 'lead', { overrides: [], getMainComponentAsync: async () => node('COMPONENT', 'Star', { parent: { type: 'PAGE' } }) })];
const kind = await readSet(two(lead, icon));
is([kind.anatomy.slice(1).map((p) => [p.part, p.kind, p.members, p.when]), kind.nesting.map((n) => [n.part, n.kind])], [[['lead', 'text', 1, { State: ['Rest'] }], ['lead (instance)', 'instance', 1, { State: ['Hover'] }]], [['lead (instance)', 'instance']]], 'parts/a name that is text in one variant and a component in another is two parts, and the component is not lost');
const tag = (p?: string): N => node('TEXT', 'tag', { textStyleId: 's1', ...(p ? { componentPropertyReferences: { visible: p } } : {}) });
is([(await readSet(two([tag('Show tag#1:1')], [tag('Show alert#1:2')]))).anatomy[1].shownBy, (await readSet(two([tag('Show tag#1:1')], [tag()]))).anatomy[1].shownBy],
  [[{ property: 'Show tag', members: 1 }, { property: 'Show alert', members: 1 }], [{ property: 'Show tag', members: 1 }]], 'parts/two properties that show one layer are both named, and one that only some variants follow says how many');
const pair = await readSet(two([node('RECTANGLE', 'a/b', { fills: [solid(1, 0, 0)] }), node('RECTANGLE', 'a|b', { fills: [solid(0, 0, 1)] }), node('RECTANGLE', 'x [2]', {}), node('RECTANGLE', 'x', {}), node('RECTANGLE', 'x', {})], []));
is([pair.anatomy.length, roles(pair, 'a\\|b', { State: 'Rest' }), roles(pair, 'a|b', { State: 'Rest' })], [6, { fill: [{ raw: '#FF0000' }] }, { fill: [{ raw: '#0000FF' }] }], 'parts/no two names write one path, whatever is in them');
const less = await readSet(two([node('RECTANGLE', 'Icon', { fills: [solid(1, 0, 0)] }), node('RECTANGLE', 'Icon', { fills: [solid(0, 0, 1)] })], [node('RECTANGLE', 'Icon', { fills: [solid(0, 0, 1)] })]));
ok(less.anatomy.slice(1).every((p) => p.unsure) && less.unread.some((u) => u.startsWith('Icon: 2 layers have this name')) && !s.anatomy.some((p) => p.unsure), 'parts/same-named layers whose count changes are marked: order can\'t say which is gone');
const gaps = await readSet(two([], [], [{ layoutMode: 'GRID', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', itemSpacing: 99, gridRowGap: 8, gridColumnGap: 12, boundVariables: { gridColumnGap: varOf('v1') } }, { layoutMode: 'HORIZONTAL', layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', primaryAxisAlignItems: 'SPACE_BETWEEN', itemSpacing: 40 }]));
is([values(gaps, 'root', { State: 'Rest' }), values(gaps, 'root', { State: 'Hover' })], [{ rowGap: { raw: '8', px: 8 }, columnGap: { variable: 'Space 2.5/x', id: 'v1', px: 12 } }, undefined], 'spacing/a grid gives its own two gaps and not a row\'s, and a spread row gives none');

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
