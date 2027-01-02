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
 *   call a library's set part of one                        → `library/one copy gives the whole set`
 *   name a variant's lost set by its values                 → `library/no set in reach`
 *   drop the repeat number of a same-named layer            → `parts/same names stay apart`
 *   sort by layer order                                     → `order/rows follow the properties`
 *   read a hidden paint as shown, or a hidden outline       → `paint/a hidden outline and a hidden paint`
 *   report the gap of a spread row, or a grid's old gap     → `spacing/a grid gives its own two gaps`
 *   drop a gradient's opacity, or a bound paint's           → `paint/a gradient keeps`, `paint/one variable at 100%`
 *   call a bound shadow raw                                 → `effects/a shadow with variables`
 *   keep one kind for a part                                → `parts/a name that is text in one variant`
 *   list a hidden text's raw size                           → `#7262 spacing/a hidden text`
 *   list every variable a layer inside has as set here      → `#7262 nesting/a variable set inside`
 */
import { VARS, boundPaint, chip, foreignHost as host, foreignSet as set, node, solid, varOf, type N } from './sheet-fixture';
import { readFacts, targetOf } from './src/component-facts';
import { CANNOT_KNOW, NOT_READ, specOfFacts, type ReadSpec } from './src/component-read';

let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4365 ${label}`); else { failed++; console.error(`  ✗ #4365 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${g}`); };

const readSet = async (n: N): Promise<ReadSpec> => specOfFacts(await readFacts(n, host));
const values = (s: ReadSpec, part: string, where: Record<string, string>): unknown => s.redlines.find((r) => Object.entries(r.where).every(([a, v]) => where[a] === v))?.parts.find((p) => p.part === part)?.values;
const roles = (s: ReadSpec, part: string, where: Record<string, string>): unknown => s.colors.find((r) => Object.entries(r.where).every(([a, v]) => where[a] === v))?.parts.find((p) => p.part === part)?.roles;

console.log("a component Prism3 didn't make\n");
const s = await readSet(set());
is(s.axes, [{ name: 'Size', values: ['S', 'L'], kind: 'size', default: 'S' }, { name: 'State', values: ['Rest', 'Hover'], kind: 'state', default: 'Rest' }], 'properties/the variant properties, their values and defaults, as the panel lists them');
is(s.properties, [{ name: 'Label', type: 'TEXT', default: 'Chip' }, { name: 'Icon', type: 'INSTANCE_SWAP', default: 'Star', preferred: 1 }, { name: 'Show icon', type: 'BOOLEAN', default: false }, { name: 'Mark', type: 'INSTANCE_SWAP', unread: true }],
  'properties/a swap whose default Figma can\'t find is marked, not left blank');
is([s.members, s.missing], [3, { count: 1, pairs: [], some: [{ Size: 'S', State: 'Hover' }] }], 'missing/the one combination with no variant is named');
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
ok(s.unread.some((u) => u.startsWith('label [2], fills')) && s.unread.some((u) => u === '1 variable has no name Figma will give'), `unread/mixed color and the unnamed variable are both listed (${s.unread.join('; ')})`);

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
ok(typeof t !== 'string' && t.target === lib && t.from === 'instance', 'library/an instance leads to its set');
const l = specOfFacts(await readFacts(lib, host, { from: 'instance' }));
is([l.remote, l.whole, l.members, l.missing], [true, true, 3, s.missing], 'library/one copy gives the whole set, so the variant it lacks is named as it is beside the set');
is(JSON.stringify(l.colors) === JSON.stringify(s.colors) && JSON.stringify(l.redlines) === JSON.stringify(s.redlines), true, 'library/the values are the ones read beside the set');
const lone = node('COMPONENT', 'Size=S, State=Rest', { ...chip('S', 'Rest'), remote: true, parent: null });
Object.defineProperty(lone, 'componentPropertyDefinitions', { get: () => { throw new Error('Can only get definitions of a set'); } });
const o = await targetOf(node('INSTANCE', 'x', { getMainComponentAsync: async () => lone }));
const one = specOfFacts(await readFacts((o as { target: unknown }).target, host, { from: 'instance' }));
is([one.kind, one.whole, one.members, one.missing, one.axes.map((a) => `${a.name}=${a.values}`)], ['component', false, 1, null, ['Size=S', 'State=Rest']], 'library/no set in reach: one variant, and it says so');
ok(one.unread.some((u) => u.includes("can’t list this component’s properties")), 'library/no set in reach: the properties are marked unread');
const orphan = await readSet(node('COMPONENT', 'Card', { children: [node('INSTANCE', 'x', { overrides: [], getMainComponentAsync: async () => node('COMPONENT', 'Tone=info', { remote: true, parent: null }) })] }));
ok(orphan.unread.some((u) => u.includes('gives the variant and not its set')), 'nesting/a nested variant whose set is out of reach is marked, not named by its values');

// Where the selection isn't the component.
is([typeof (await targetOf(node('FRAME', 'f', { parent: { type: 'PAGE' } }))), ((await targetOf(main.children![0].type === 'INSTANCE' ? main.children![1] : main)) as { from?: string }).from, (await targetOf(node('INSTANCE', 'x', { getMainComponentAsync: async () => null })))],
  ['string', 'layer', 'Figma gives no main component for this instance'], 'target/a plain frame is refused, a layer inside leads to the component, and an instance with no main says why');

// Damage Figma allows.
const broken = set({ children: [chip('S', 'Rest'), chip('S', 'Rest')] });
Object.defineProperty(broken, 'componentPropertyDefinitions', { get: () => { throw new Error('Component set has existing errors'); } });
const twice = await readSet(broken);
ok(twice.members === 1 && twice.unread.some((u) => u.startsWith('Two variants are named "Size=S, State=Rest"')) && twice.unread.some((u) => u.startsWith("Figma can’t list") && !u.includes('existing errors')), 'damage/two variants of one name: the second is named and left out, and the refused property list is named');
const plain = await readSet(node('COMPONENT', 'Card', { layoutMode: 'NONE', width: 200, height: 100, fills: [{ type: 'IMAGE', visible: true }, { type: 'GRADIENT_LINEAR', visible: true, gradientStops: [{ position: 0, color: { r: 0, g: 0, b: 0, a: 1 }, boundVariables: { color: varOf('v2') } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 0 } }] }] }));
is([plain.axes, plain.members, plain.missing, values(plain, 'root', {})], [[], 1, { count: 0, pairs: [], some: [] }, { height: { raw: '100', px: 100 }, width: { raw: '200', px: 200 } }], 'single/a component with no variants');
is(roles(plain, 'root', {}), { fill: [{ raw: 'image' }, { gradient: 'linear', stops: [{ at: 0, color: { variable: 'Brand/Main', id: 'v2' } }, { at: 1, color: { raw: '#000000 0%' } }] }] }, 'single/an image is called one, and a gradient names each stop');
{
  // A HIDDEN TEXT (#7262). Figma says FIXED of every side of one, as it gave Dialog's description at 52 by 112; the older fields tell a size
  // somebody set from one the row or the words gave.
  const said = { textStyleId: 's1', layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED' }, off = { ...said, visible: false, componentPropertyReferences: { visible: 'Show#1:1' } };
  const kids = (shown: boolean): N[] => [
    node('TEXT', 'stretched', { ...off, layoutAlign: 'STRETCH', textAutoResize: 'HEIGHT', width: 52, height: 112 }), node('TEXT', 'hugging', { ...off, textAutoResize: 'WIDTH_AND_HEIGHT', width: 52, height: 20 }),
    node('TEXT', 'boxed', { ...off, textAutoResize: 'NONE', width: 240, height: 48 }), node('TEXT', 'wide', { ...off, textAutoResize: 'HEIGHT', width: 240, height: 40 }),
    node('TEXT', 'two', { ...(shown ? { ...said, layoutSizingVertical: 'HUG' } : off), textAutoResize: 'HEIGHT', width: shown ? 300 : 240, height: 40 }),
    node('TEXT', 'held', { ...off, layoutAlign: 'STRETCH', textAutoResize: 'HEIGHT', width: 52, height: 112, boundVariables: { width: varOf('v1') } }),
    node('FRAME', 'box', { layoutMode: 'VERTICAL', visible: false, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', children: [node('TEXT', 'inner', { ...said, layoutAlign: 'STRETCH', textAutoResize: 'HEIGHT', width: 31, height: 9 })] }),
    node('FRAME', 'cell', { layoutMode: 'NONE', visible: false, width: 16, height: 16, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED' })];
  const read = await readSet(node('COMPONENT_SET', 'Dialog', { key: 'd', remote: false, componentPropertyDefinitions: { Size: { type: 'VARIANT', defaultValue: 'S', variantOptions: ['S', 'L'] } }, children: [['S', false], ['L', true]].map(([z, shown]) => node('COMPONENT', `Size=${z}`, { layoutMode: 'VERTICAL', children: kids(shown as boolean) })) }));
  const px = (part: string, size = 'S'): unknown => { const x = values(read, part, { Size: size }) as Record<string, { px?: number }> | undefined; return x && Object.fromEntries(Object.entries(x).map(([k, y]) => [k, y.px])); };
  is([px('stretched'), px('hugging'), px('box/inner')], [undefined, undefined, undefined], '#7262 spacing/a hidden text stretched to its row, or as wide as its words, has no size of its own, in a hidden frame too');
  is([px('boxed'), px('wide'), px('two'), px('two', 'L'), px('cell')], [{ height: 48, width: 240 }, { width: 240 }, { width: 240 }, { width: 300 }, { height: 16, width: 16 }], '#7262 spacing/a size somebody set is kept while it is hidden, beside another where it shows');
  is((values(read, 'held', { Size: 'S' }) as Record<string, { id?: string }>)?.width?.id, 'v1', '#7262 spacing/a hidden text held to a variable keeps it');
}
{
  // What Figma lists as `boundVariables` on a layer inside: only the ones that aren't its component's are set here. The second layer is two copies deep.
  const own = { boundVariables: { width: varOf('v1') }, strokes: [boundPaint('v2')], fills: [boundPaint('v2')] }, twins = [node('INSTANCE', 'icon', { id: '3:3', ...own }), node('VECTOR', 'deep', { id: 'I3:3;9:9', ...own })];
  const inside = async (more: N, found = true, deep = false): Promise<unknown> => {
    const main = node('COMPONENT', 'Close', { id: '3:1', parent: { type: 'PAGE' }, findOne: (f: (x: unknown) => boolean) => (found ? twins.find((x) => f(x)) ?? null : null) }), id = deep ? 'I7:1;3:3;9:9' : 'I7:1;3:3';
    const card = await readSet(node('COMPONENT', 'Card', { layoutMode: 'NONE', children: [node('INSTANCE', 'close', { id: '7:1', getMainComponentAsync: async () => main, overrides: [{ id, overriddenFields: ['boundVariables', 'name'] }], findAll: (f: (x: unknown) => boolean) => [node('VECTOR', deep ? 'deep' : 'icon', { ...own, id, ...more })].filter(f) })] }));
    return [(card.nesting[0] as { inside: string[] }).inside[0], !!(roles(card, 'close', {}) as { icon?: unknown } | undefined)?.icon];
  };
  is([await inside({ strokes: [boundPaint('v3')] }), await inside({ strokes: [boundPaint('v3')] }, false), await inside({ strokes: [boundPaint('v3')] }, true, true)], [['icon: strokes variable, name', false], ['icon: width variable, strokes variable, name', true], ['deep: strokes variable, name', false]], '#7262 nesting/a variable set inside is named by its field, and not one the component itself has, two copies deep too');
  is([await inside({ boundVariables: { width: varOf('v3') } }), await inside({ fills: [boundPaint('v3')] })], [['icon: width variable, name', false], ['icon: name', true]], '#7262 nesting/a width set inside is said where the color is the component’s own, and a color set there is listed as one');
}
ok(Object.keys(CANNOT_KNOW).length === 7 && NOT_READ.length === 9, 'the lists of what a read can\'t know and leaves out are stated');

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
const round = await readSet(two([], [], [{ fills: [{ ...(gradient(1, [[0, 1, 0], [-1, 0, 1]]) as object), type: 'GRADIENT_RADIAL' }] }, {}]));
ok(JSON.stringify(roles(round, 'root', { State: 'Rest' })).includes('"gradient":"radial"') && JSON.stringify(roles(round, 'root', { State: 'Rest' })).includes('"turn":"transform 0 1 0 -1 0 1"'), 'paint/a turned radial gradient runs outward, so it is never called top to bottom');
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
