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
 */
import { boundPaint, chip, foreignHost as host, foreignSet as set, node, varOf, type N } from './sheet-fixture';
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
is(s.anatomy.map((p) => [p.part, p.kind, p.members]), [['root', 'frame', 3], ['icon', 'swap', 3], ['label', 'text', 3], ['label [2]', 'text', 3], ['art', 'glyph', 3], ['badge', 'instance', 3], ['a|b', 'shape', 2]],
  'parts/same names stay apart, a drawing is one part, and a slash in a name is no path');
is(s.anatomy.find((p) => p.part === 'a|b')!.when, { Size: ['L'] }, 'parts/the part only L has says so');
is([s.anatomy[1].shownBy, s.anatomy[1].hidden], ['Show icon', undefined], 'parts/a layer a property hides is not a hidden layer');
is(values(s, 'root', { Size: 'L' }), { paddingRight: { raw: '14', px: 14 }, paddingLeft: { variable: 'Space 2.5/x', id: 'v1', px: 10 }, gap: { raw: '6', px: 6 }, height: { raw: '32', px: 32 }, radiusTopLeft: { raw: '4', px: 4 }, radiusTopRight: { raw: '4', px: 4 } },
  'spacing/a variable by the name the file gives it, a raw number as raw, no width on a layer that hugs, no stroke width where nothing is stroked');
is(roles(s, 'root', { State: 'Rest', Size: 'S' }), { fill: [{ variable: 'Brand/Main', id: 'v2' }, { raw: '#000000 8%' }] }, 'color/both paints of a two-paint fill, in order, with the raw one\'s opacity');
is(roles(s, 'root', { State: 'Hover', Size: 'L' }), { fill: [{ variable: 'Brand/Hover', id: 'v3' }] }, 'color/hover');
is(roles(s, 'art', { State: 'Rest', Size: 'S' }), { icon: [{ raw: '#000000' }] }, 'color/a drawing\'s color, once');
is(s.type[0].parts, [{ part: 'label', type: { style: 'Body/Regular', id: 's1' } }, { part: 'label [2]', type: { raw: 'Inter Medium 11 / 16px' } }], 'type/a style by name, and type with no style as it is set');
is(s.effects, [{ where: {}, parts: [{ part: 'root', effect: [{ style: 'Raised', id: 's2' }] }, { part: 'a|b', effect: [{ raw: 'drop shadow 0 2 4 0 #000000 25%' }] }] }], 'effects/a style by name, and a raw shadow in full');

const gone = roles(s, 'a|b', { State: 'Rest', Size: 'L' }) as { fill: { unread?: string; raw?: string; variable?: string }[] };
ok(!!gone.fill[0].unread && !gone.fill[0].raw && !gone.fill[0].variable, 'unread/a variable with no name is marked, never shown as the raw color beside it');
ok(s.unread.some((u) => u.startsWith('label [2], fills')) && s.unread.some((u) => u === '1 variable has no name Figma will give'), `unread/mixed color and the unnamed variable are both listed (${s.unread.join('; ')})`);

const badge = s.nesting.find((n) => n.part === 'badge')!;
is(badge, { part: 'badge', kind: 'instance', components: [{ name: 'Count', remote: true }], variant: { Tone: 'info' }, key: [], rows: [{ where: {}, component: 'Count', variant: { Tone: 'info' } }], exposed: false, inside: ['number: characters'] },
  'nesting/what it is built from, the variant, that it is from a library, and what is set inside it');
is([values(s, 'badge', { Size: 'S' }), roles(s, 'badge', { State: 'Rest', Size: 'S' })], [undefined, { fill: [{ variable: 'Brand/Hover', id: 'v3' }] }], 'instance/only what is set on it: its component\'s padding, stroke and dot are not this component\'s');
is(s.nesting.find((n) => n.part === 'icon'), { part: 'icon', kind: 'swap', property: 'Icon', shownBy: 'Show icon', components: [{ name: 'Star', remote: false }], inside: [] }, 'nesting/a swap names its property and what shows it');

// A LIBRARY, read through an instance in another file.
const lib = set({ remote: true });
const main = (lib.children as N[])[1];
const inst = node('INSTANCE', 'Chip', { getMainComponentAsync: async () => main });
const t = await targetOf(inst);
ok(typeof t !== 'string' && t.target === lib && t.from === 'instance', 'library/an instance leads to its set');
const l = specOfFacts(await readFacts(lib, host, { from: 'instance' }));
is([l.remote, l.whole, l.members, l.missing], [true, false, 3, null], 'library/says nothing of missing variants: Figma may not hand over the whole list');
is(JSON.stringify(l.colors) === JSON.stringify(s.colors) && JSON.stringify(l.redlines) === JSON.stringify(s.redlines), true, 'library/the values are the ones read beside the set');
const lone = node('COMPONENT', 'Size=S, State=Rest', { ...chip('S', 'Rest'), remote: true, parent: null });
Object.defineProperty(lone, 'componentPropertyDefinitions', { get: () => { throw new Error('Can only get definitions of a set'); } });
const o = await targetOf(node('INSTANCE', 'x', { getMainComponentAsync: async () => lone }));
const one = specOfFacts(await readFacts((o as { target: unknown }).target, host, { from: 'instance' }));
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
const plain = await readSet(node('COMPONENT', 'Card', { layoutMode: 'NONE', width: 200, height: 100, fills: [{ type: 'IMAGE', visible: true }, { type: 'GRADIENT_LINEAR', visible: true, gradientStops: [{ color: { r: 0, g: 0, b: 0, a: 1 }, boundVariables: { color: varOf('v2') } }, { color: { r: 0, g: 0, b: 0, a: 0 } }] }] }));
is([plain.axes, plain.members, plain.missing, values(plain, 'root', {})], [[], 1, { count: 0, pairs: [], some: [] }, { height: { raw: '100', px: 100 }, width: { raw: '200', px: 200 } }], 'single/a component with no variants');
is(roles(plain, 'root', {}), { fill: [{ raw: 'image' }, { gradient: 'linear', stops: [{ variable: 'Brand/Main', id: 'v2' }, { raw: '#000000 0%' }] }] }, 'single/an image is called one, and a gradient names each stop');
ok(Object.keys(CANNOT_KNOW).length === 7 && NOT_READ.length === 7, 'the lists of what a read can\'t know and leaves out are stated');

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
