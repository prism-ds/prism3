/**
 * THE READ COMMANDS' FIXTURE (#3147 Phase 2a): one small file as a `NodeShim` page tree, and what each read command
 * must answer about it, written out by hand.
 *
 * Shared by `test-agent-link.ts` (the mailbox) and `test-agent-bridge.ts` (the desktop bridge), so both transports
 * are held to ONE expectation. INDEPENDENCE (docs/34): every value under `EXPECTED` is a literal typed here from the
 * tree below, never computed by `agent-reads.ts` or derived from the shim; the PNG's base64 is Node's own encoder
 * over the fixture bytes, not the plugin's hand-written one.
 */
import { NodeShim } from './file-shim';
import type { NodeSpec } from './file-shim';

/** A PNG header whose IHDR says 750 × 1624, then four bytes of padding: what `exportAsync` returns for `F1` at 2×. */
export const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // signature
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, // IHDR, 13 bytes
  0x00, 0x00, 0x02, 0xee, 0x00, 0x00, 0x06, 0x58, // 750, 1624
  0x08, 0x06, 0x00, 0x00,
]);
export const PNG_BASE64 = Buffer.from(PNG).toString('base64');

const solid = (variable?: string) => [{ type: 'SOLID', visible: true, ...(variable ? { boundVariables: { color: { type: 'VARIABLE_ALIAS', id: variable } } } : {}) }];

const PAGES: NodeSpec[] = [
  { id: 'P1', type: 'PAGE', name: 'Components', children: [
    { id: 'S1', type: 'COMPONENT_SET', name: 'Button', key: 'k-set-button', publish: 'CURRENT',
      componentPropertyDefinitions: { Size: { type: 'VARIANT', variantOptions: ['sm', 'md'] }, 'Label#1:0': { type: 'TEXT' } },
      children: [
        { id: 'C1', type: 'COMPONENT', name: 'Size=sm', key: 'k-btn-sm' },
        { id: 'C2', type: 'COMPONENT', name: 'Size=md', key: 'k-btn-md' },
      ] },
    { id: 'C3', type: 'COMPONENT', name: 'Icon', key: 'k-icon', publish: 'UNPUBLISHED' },
  ] },
  { id: 'P2', type: 'PAGE', name: 'Screens', children: [
    { id: 'F1', type: 'FRAME', name: 'Checkout', width: 375, height: 812, png: PNG,
      layoutMode: 'VERTICAL', itemSpacing: 16, paddingTop: 24, paddingRight: 16, paddingBottom: 24, paddingLeft: 16,
      layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'HUG',
      boundVariables: { itemSpacing: { type: 'VARIABLE_ALIAS', id: 'V1' } },
      children: [
        { id: 'I1', type: 'INSTANCE', name: 'Button', width: 120, height: 40, locked: true, main: 'C2',
          componentProperties: { Size: { type: 'VARIANT', value: 'md' }, 'Label#1:0': { type: 'TEXT', value: 'Pay' } },
          children: [{ id: 'I1T', type: 'TEXT', name: 'Label', width: 40, height: 20, textStyleId: 'S:title', characters: 'Pay' }] },
        { id: 'T2', type: 'TEXT', name: 'Title', width: 200, height: 32, textStyleId: 'S:title', characters: 'Checkout', fills: solid('V2'),
          boundVariables: { fills: [{ type: 'VARIABLE_ALIAS', id: 'V2' }] } },
        { id: 'X1', type: 'FRAME', name: 'slot body', unreadable: true },
        { id: 'R1', type: 'RECTANGLE', name: 'After', width: 10, height: 10 },
      ] },
    // #3300 B: `context`'s protected nodes. A locked frame (its child is inside it, so not listed apart) and a rebind backup.
    { id: 'L1', type: 'FRAME', name: 'Note', width: 200, height: 80, locked: true, children: [
      { id: 'L1t', type: 'TEXT', name: 'Do not ship', width: 180, height: 20, characters: 'Do not ship', locked: true },
    ] },
    { id: 'O1', type: 'FRAME', name: 'Original · Checkout', width: 375, height: 812, children: [
      { id: 'O1i', type: 'INSTANCE', name: 'Old Button', width: 100, height: 40, main: 'OB', locked: true },
    ] },
  ] },
  { id: 'P3', type: 'PAGE', name: 'Audit', children: [
    { id: 'A1', type: 'FRAME', name: 'Legacy screen', width: 375, height: 200, children: [
      { id: 'A1i', type: 'INSTANCE', name: 'Old Button', width: 100, height: 40, main: 'OB' },
    ] },
    { id: 'A2', type: 'FRAME', name: 'Unstyled screen', width: 375, height: 200, children: [
      { id: 'A2t', type: 'TEXT', name: 'Body', width: 200, height: 20, textStyleId: '', characters: 'Hello', fills: solid('V2') },
    ] },
    { id: 'A3', type: 'FRAME', name: 'Raw fill screen', width: 375, height: 200, children: [
      { id: 'A3r', type: 'RECTANGLE', name: 'Card', width: 40, height: 40, fills: solid() },
    ] },
    { id: 'A4', type: 'FRAME', name: 'Divider screen', width: 375, height: 200, children: [
      { id: 'A4l', type: 'LINE', name: 'Rule', width: 300, height: 0 },
    ] },
    { id: 'A5', type: 'FRAME', name: 'Frame 12', width: 375, height: 200, children: [
      { id: 'A5r', type: 'RECTANGLE', name: 'Card', width: 40, height: 40, fills: solid('V2') },
    ] },
    { id: 'A6', type: 'FRAME', name: 'Clean screen', width: 375, height: 200, children: [
      { id: 'A6t', type: 'TEXT', name: 'Title', width: 200, height: 32, textStyleId: 'S:title', characters: 'Done', fills: solid('V2') },
      { id: 'A6r', type: 'RECTANGLE', name: 'Card', width: 40, height: 40, fills: solid('V2') },
      { id: 'A6i', type: 'INSTANCE', name: 'Button', width: 120, height: 40, main: 'C2' },
    ] },
    // #6156: two things the audit leaves out. A hidden fill isn't drawn, so it isn't raw; an instance's layers are its library's.
    { id: 'A7', type: 'FRAME', name: 'Hidden fill screen', width: 375, height: 200, children: [
      { id: 'A7r', type: 'RECTANGLE', name: 'Card', width: 40, height: 40, fills: [{ type: 'SOLID', visible: false }] },
    ] },
    { id: 'A8', type: 'FRAME', name: 'Instance screen', width: 375, height: 200, children: [
      { id: 'A8i', type: 'INSTANCE', name: 'Button', width: 120, height: 40, main: 'C2', children: [
        { id: 'A8t', type: 'TEXT', name: 'Label', width: 40, height: 20, textStyleId: '', characters: 'Pay', fills: solid('V2') },
      ] },
    ] },
  ] },
  { id: 'P4', type: 'PAGE', name: 'Legacy', children: [
    { id: 'OB', type: 'COMPONENT', name: 'Old Button', key: 'k-old', publish: 'CURRENT' },
  ] },
  // #3300 B: a FINAL page. Everything on it is protected, so `context` lists the page and does not walk it.
  { id: 'P5', type: 'PAGE', name: 'Checkout FINAL', children: [
    { id: 'Z1', type: 'FRAME', name: 'Checkout', width: 375, height: 812, locked: true },
  ] },
];

/** A fresh shim of the fixture file: its write log starts empty. */
export const readFixture = () => new NodeShim(PAGES, {
  styles: { 'S:title': 'Heading/Large' },
  variables: { V1: 'space/16', V2: 'color/ink' },
});

/** The args each arm sends. */
export const ARGS = {
  inspect: { ids: ['F1'] },
  inspectCap: { ids: ['F1'], maxNodes: 2 },
  keys: { sets: true },
  keysNamed: { names: ['Icon', 'Nope'] },
  audit: { ids: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'], legacy: { components: ['Old Button'] } },
  auditLegacyLists: { ids: ['A6'], legacy: { textStyles: ['Heading/Large'], variablePrefixes: ['color/'] } },
  snapshot: { id: 'F1', scale: 2 },
  sizes: { defs: ['button'] },
} as const;

const zero = { legacyInstances: 0, unstyledText: 0, rawFills: 0, standInDividers: 0, badName: 0 };
const none = { legacyInstances: [], unstyledText: [], rawFills: [], standInDividers: [], badName: [] };
const one = (id: string, frame: string, count: keyof typeof zero) => ({ id: frame, counts: { ...zero, [count]: 1 }, layers: { ...none, [count]: [id] } });

/** Each command's `result.data` for its args above, by hand. */
export const EXPECTED = {
  inspect: {
    nodes: [
      { id: 'F1', parentId: null, type: 'FRAME', name: 'Checkout', page: 'Screens', size: { width: 375, height: 812 }, locked: false, mainComponent: null, childCount: 4,
        componentProperties: null, boundVariables: { itemSpacing: 'space/16' }, textStyle: null,
        layout: { mode: 'VERTICAL', itemSpacing: 16, padding: { top: 24, right: 16, bottom: 24, left: 16 }, sizing: { horizontal: 'FIXED', vertical: 'HUG' } }, characters: null },
      { id: 'I1', parentId: 'F1', type: 'INSTANCE', name: 'Button', page: 'Screens', size: { width: 120, height: 40 }, locked: true,
        mainComponent: { key: 'k-btn-md', name: 'Size=md', remote: false, set: 'Button' }, childCount: 1,
        componentProperties: { Size: { type: 'VARIANT', value: 'md' }, 'Label#1:0': { type: 'TEXT', value: 'Pay' } }, boundVariables: null, textStyle: null, layout: null, characters: null },
      { id: 'T2', parentId: 'F1', type: 'TEXT', name: 'Title', page: 'Screens', size: { width: 200, height: 32 }, locked: false, mainComponent: null, childCount: 0,
        componentProperties: null, boundVariables: { fills: ['color/ink'] }, textStyle: 'Heading/Large', layout: null, characters: 'Checkout' },
      { id: 'R1', parentId: 'F1', type: 'RECTANGLE', name: 'After', page: 'Screens', size: { width: 10, height: 10 }, locked: false, mainComponent: null, childCount: 0,
        componentProperties: null, boundVariables: null, textStyle: null, layout: null, characters: null },
    ],
    unreadable: [{ id: 'X1', error: 'node X1 could not be read' }],
    truncated: false,
  },
  inspectCap: { nodeIds: ['F1', 'I1'], truncated: true },
  keys: {
    components: [
      { name: 'Button', key: 'k-set-button', kind: 'set', published: true, variantProperties: { Size: ['sm', 'md'] }, members: [{ name: 'Size=sm', key: 'k-btn-sm' }, { name: 'Size=md', key: 'k-btn-md' }] },
      { name: 'Icon', key: 'k-icon', kind: 'component', published: false, variantProperties: null },
      { name: 'Old Button', key: 'k-old', kind: 'component', published: true, variantProperties: null },
    ],
    missing: [],
    unreadable: [],
  },
  keysNamed: {
    components: [{ name: 'Icon', key: 'k-icon', kind: 'component', published: false, variantProperties: null }],
    missing: ['Nope'],
    unreadable: [],
  },
  audit: {
    frames: [
      one('A1i', 'A1', 'legacyInstances'),
      one('A2t', 'A2', 'unstyledText'),
      one('A3r', 'A3', 'rawFills'),
      one('A4l', 'A4', 'standInDividers'),
      one('A5', 'A5', 'badName'),
      { id: 'A6', counts: zero, layers: none },
    ],
    unreadable: [],
    truncated: false,
  },
  auditLegacyLists: {
    frames: [{ id: 'A6', counts: { ...zero, unstyledText: 1, rawFills: 2 }, layers: { ...none, unstyledText: ['A6t'], rawFills: ['A6t', 'A6r'] } }],
    unreadable: [],
    truncated: false,
  },
  snapshot: { png: PNG_BASE64, width: 750, height: 1624, local: true },
  // #5556: this file's `Button` is not one Prism3 names (its set would be `button`), so it is missing, never counted. What a
  // Prism3 set answers is `SIZES_EXPECTED` below.
  sizes: { components: [], missing: ['button'], unreadable: [], otherFiles: 'Files that use this library are not counted: Prism3 can only see the open file.' },
} as const;

/**
 * #5556 — `size-usage`'s OWN FILE: Prism3's sets by their ids, and every kind of place an instance can be. The expected
 * counts are typed by hand from the tree. A layer of an instance has the id Figma gives it, `I<instance>;<layer in the main>`.
 *   button   small: one on a screen, one in a designer's own component, one a layer of a placed Toast. Medium: one on a
 *            screen. Large: nothing uses its one plain variant; another's instances can't be listed.
 *   toast    (no size axis, so not counted itself) holds a small Button: a layer of a component Prism3 built.
 *   switch-control   not in this file, so it is missing.
 */
/** What Prism3 writes on a component it builds: its stamp, and an as-built record that names the node (`id`). */
const built = (id: string): Record<string, string> => ({ 'prism3/memberStamp': '0.1.0|0123456789abcdef|1', 'prism3/memberAsBuilt': JSON.stringify({ v: 3, id, nodes: {} }) });
const sizePages = (): NodeSpec[] => [
  { id: 'SP1', type: 'PAGE', name: 'Buttons', children: [
    { id: 'BS', type: 'COMPONENT_SET', name: 'button', key: 'k-b', publish: 'CURRENT', children: [
      { id: 'BM', type: 'COMPONENT', name: 'appearance=filled, size=medium', key: 'k-bm', data: built('BM') },
      { id: 'BSm', type: 'COMPONENT', name: 'appearance=filled, size=small', key: 'k-bs', data: built('BSm') },
      { id: 'BL', type: 'COMPONENT', name: 'appearance=filled, size=large', key: 'k-bl', data: built('BL') },
      { id: 'BL2', type: 'COMPONENT', name: 'appearance=text, size=large', key: 'k-bl2', data: built('BL2'), noInstances: true },
    ] },
    { id: 'PANEL', type: 'FRAME', name: 'usage', data: { 'prism3/docPanel': '{"v":1,"def":"button","set":"BS","state":"live"}' }, children: [
      { id: 'PBLK', type: 'INSTANCE', name: 'Specimen block', main: 'CARD', children: [{ id: 'IPBLK;CARDb', type: 'INSTANCE', name: 'specimen', main: 'BM' }] },
    ] },
    { id: 'TS', type: 'COMPONENT_SET', name: 'toast', key: 'k-t', children: [
      { id: 'TN', type: 'COMPONENT', name: 'tone=neutral', key: 'k-tn', data: built('TN'), children: [{ id: 'TNB', type: 'INSTANCE', name: 'action', main: 'BSm' }] },
    ] },
  ] },
  { id: 'SP2', type: 'PAGE', name: 'Screens', children: [
    { id: 'SF', type: 'FRAME', name: 'Checkout', children: [
      { id: 'SF1', type: 'INSTANCE', name: 'Pay', main: 'BSm' },
      { id: 'SF2', type: 'INSTANCE', name: 'Cancel', main: 'BM' },
      { id: 'SF3', type: 'INSTANCE', name: 'Saved', main: 'TN', children: [{ id: 'ISF3;TNB', type: 'INSTANCE', name: 'action', main: 'BSm' }] },
    ] },
    { id: 'CARD', type: 'COMPONENT', name: 'Card', key: 'k-card', children: [
      { id: 'CARDb', type: 'INSTANCE', name: 'action', main: 'BSm' },
    ] },
  ] },
];
const specIn = (l: readonly NodeSpec[], id: string): NodeSpec | undefined => { for (const n of l) { const hit = n.id === id ? n : specIn(n.children ?? [], id); if (hit) return hit; } return undefined; };
/** The file, its panel carrying the print Prism3 leaves on one it drew. `add` puts nodes under others, by id, before the
 *  print is taken; `byHand` after it, as a person would; `set` changes a node's own fields. */
export const sizesFixture = async (o: { add?: Record<string, NodeSpec[]>; byHand?: Record<string, NodeSpec[]>; set?: Record<string, Partial<NodeSpec>>; print?: (n: any) => Promise<string> } = {}): Promise<NodeShim> => {
  const pages = sizePages();
  const put = (to: Record<string, NodeSpec[]> = {}): void => { for (const [id, l] of Object.entries(to)) { const n = specIn(pages, id)!; n.children = [...(n.children ?? []), ...l]; } };
  put(o.add);
  for (const [id, f] of Object.entries(o.set ?? {})) Object.assign(specIn(pages, id)!, f);
  if (o.print) { const panel = specIn(pages, 'PANEL')!; panel.data = { ...panel.data, 'prism3/docPanelPrint': await o.print(await new NodeShim(pages).getNodeByIdAsync('PANEL')) }; }
  put(o.byHand);
  return new NodeShim(pages);
};
export const SIZES_ARGS = { defs: ['button', 'switch-control'] };
export const SIZES_EXPECTED = {
  components: [{
    def: 'button', name: 'Button', id: 'BS', page: 'Buttons', canTurnOff: ['small', 'large'],
    nestedBy: { small: ['Banner', 'PasswordField', 'Toast'], medium: ['Button.Group'] },
    sizes: [
      { size: 'small', variants: 1, placed: 2, inPrism3: 1, inInstances: 1, where: [{ place: 'Checkout on Screens', instances: 1 }, { place: 'Card on Screens', instances: 1 }] },
      { size: 'medium', variants: 1, placed: 1, inPrism3: 1, inInstances: 0, where: [{ place: 'Checkout on Screens', instances: 1 }] },
      { size: 'large', incomplete: true, variants: 2, placed: 0, inPrism3: 0, inInstances: 0, uncounted: 1 },
    ],
  }],
  missing: ['switch-control'],
  unreadable: [],
  otherFiles: 'Files that use this library are not counted: Prism3 can only see the open file.',
};

/**
 * #5556 (PR #5845's review) — A PERSON'S USE THAT READ AS NONE. Each case puts one more use of Button into the file above;
 * `want` is the size's counts, `[placed, inPrism3, inInstances]`, typed by hand, and `where` the first place named.
 * Without the case, large is [0, 0, 0] and small [2, 1, 1].
 */
const inst = (id: string, main: string, children: NodeSpec[] = [], name = 'layer'): NodeSpec => ({ id, type: 'INSTANCE', name, main, children });
/** A component with a slot, holding `items` as it was built. */
const dialog = (items: NodeSpec[] = [], data?: Record<string, string>): NodeSpec => ({ id: 'DLG', type: 'COMPONENT', name: 'dialog', key: 'k-dlg', ...(data ? { data } : {}), children: [{ id: 'DLGs', type: 'SLOT', name: 'body', children: items }] });
const onScreen = (l: NodeSpec[]): NodeSpec[] => [{ id: 'CASE', type: 'FRAME', name: 'Case', children: l }];
export const SIZE_USES: { id: string; says: string; size: string; want: [number, number, number]; where?: string; file: Parameters<typeof sizesFixture>[0] }[] = [
  { id: 'slot/placed', says: 'a Button a person put in the slot of a placed instance is placed', size: 'large', want: [1, 0, 0], where: 'Case on Screens',
    file: { add: { SP1: [dialog([], built('DLG'))], SP2: onScreen([inst('D1', 'DLG', [{ id: 'ID1;DLGs', type: 'SLOT', name: 'body', children: [inst('D1b', 'BL')] }])]) } } },
  { id: 'slot/default', says: 'one the slot holds by default in a placed instance is placed too, since the two look alike', size: 'large', want: [1, 1, 0], where: 'Case on Screens',
    file: { add: { SP1: [dialog([inst('DLGb', 'BL')], built('DLG'))], SP2: onScreen([inst('D1', 'DLG', [{ id: 'ID1;DLGs', type: 'SLOT', name: 'body', children: [inst('ID1;DLGb', 'BL')] }])]) } } },
  { id: 'slot/layer', says: 'a layer of a Toast in a slot follows the Toast', size: 'small', want: [2, 1, 2],
    file: { add: { SP1: [dialog([], built('DLG'))], SP2: onScreen([inst('D1', 'DLG', [{ id: 'ID1;DLGs', type: 'SLOT', name: 'body', children: [inst('D1t', 'TN', [inst('ID1t;TNB', 'BSm')])] }])]) } } },
  { id: 'nested/changed', says: 'a nested Button whose size was changed on a placed Card is placed', size: 'large', want: [1, 0, 0], where: 'Case on Screens',
    file: { add: { SP2: onScreen([inst('C1', 'CARD', [inst('IC1;CARDb', 'BL')])]) } } },
  { id: 'nested/same', says: 'one left as its component has it follows the Card', size: 'small', want: [2, 1, 2],
    file: { add: { SP2: onScreen([inst('C1', 'CARD', [inst('IC1;CARDb', 'BSm')])]) } } },
  { id: 'nested/set back', says: 'one a designer’s component changed, and a person set back on a placed copy, is placed', size: 'small', want: [3, 1, 1], where: 'Checkout on Screens',
    file: { add: { SP2: [{ id: 'PG', type: 'COMPONENT', name: 'Page', key: 'k-pg', children: [inst('PGt', 'TN', [inst('IPGt;TNB', 'BM')])] }, ...onScreen([inst('P1', 'PG', [inst('IP1;PGt', 'TN', [inst('IP1;PGt;TNB', 'BSm')])])])] } } },
  { id: 'nested/two deep', says: 'a layer two instances down that is as the outer component has it follows it', size: 'small', want: [2, 1, 3],
    file: { add: { SP2: [{ id: 'PG', type: 'COMPONENT', name: 'Page', key: 'k-pg', children: [inst('PGt', 'TN', [inst('IPGt;TNB', 'BSm')])] }, ...onScreen([inst('P1', 'PG', [inst('IP1;PGt', 'TN', [inst('IP1;PGt;TNB', 'BSm')])])])] } } },
  { id: 'nested/no twin', says: 'a layer its component no longer holds is placed, never guessed at', size: 'large', want: [1, 0, 0], where: 'Case on Screens',
    file: { add: { SP2: onScreen([inst('C1', 'CARD', [inst('IC1;gone', 'BL')])]) } } },
  { id: 'copy/set', says: 'a duplicate of a Prism3 component keeps its stamp and is still the designer’s', size: 'large', want: [1, 0, 0], where: 'toast on Screens',
    file: { add: { SP2: [{ id: 'TS2', type: 'COMPONENT_SET', name: 'toast', key: 'k-t2', children: [{ id: 'TN2', type: 'COMPONENT', name: 'tone=neutral', key: 'k-tn2', data: built('TN'), children: [inst('TN2b', 'BL')] }] }] } } },
  { id: 'copy/variant', says: 'so is a duplicate of one variant inside Prism3’s own set', size: 'large', want: [1, 0, 0], where: 'toast on Buttons',
    file: { add: { TS: [{ id: 'TN2', type: 'COMPONENT', name: 'tone=mine', key: 'k-tn2', data: built('TN'), children: [inst('TN2b', 'BL')] }] } } },
  { id: 'copy/original', says: 'and the original is still Prism3’s', size: 'large', want: [0, 1, 0],
    file: { add: { TS: [{ id: 'TN3', type: 'COMPONENT', name: 'tone=other', key: 'k-tn3', data: built('TN3'), children: [inst('TN3b', 'BL')] }] } } },
  { id: 'updates off', says: 'a Prism3 set whose updates are off is the designer’s', size: 'small', want: [3, 0, 1], where: 'Checkout on Screens',
    file: { set: { TS: { data: { 'prism3/updatesOff': 'designer' } } } } },
  { id: 'panel/edited', says: 'a Button a person added to a usage panel is placed, since Prism3 never removes an edited panel', size: 'large', want: [1, 0, 0], where: 'usage on Buttons',
    file: { byHand: { PANEL: [inst('PH', 'BL')] } } },
];

/** Key-order-free JSON, so a check compares what an envelope says and not how its keys happen to be ordered. */
export const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));

/**
 * #3309 — THE `activity` ARM, shared by the mailbox and bridge suites. Each suite posts `ACTIVITY_NOTES` as the panel
 * would (`activity-note`, a multi-set build's summary and Update file's run), reads `activity { since }` from the run
 * before them, and compares the answer with `activityExpected`, typed here. `at` is the main thread's clock: `atRead`
 * checks each is ISO 8601 and reads it as `AT`, so the rest is compared whole. `total` is the log's size, which the suite
 * reads before posting (the log keeps every run of the session up to its cap).
 */
export const ACTIVITY_NOTES = [
  { type: 'activity-note', op: 'components', ok: false, headline: 'Built 2 sets · 1 with problems', lines: ['Built Badge, Link on ↳ Badge.', 'Link: built with problems.'] },
  { type: 'activity-note', op: 'update', ok: false, headline: 'Stopped at To add', lines: ['0:42', 'Built 2 sets · 1 with problems. Details in Activity.', 'sets: not ok, Built 2 sets · 1 with problems'] },
] as const;
export const AT = '<iso>';
export const atRead = (data: unknown): unknown => {
  const d = data as { runs?: Array<Record<string, unknown>> } | undefined;
  if (!d || !Array.isArray(d.runs)) return data;
  return { ...d, runs: d.runs.map((r) => ({ ...r, at: typeof r.at === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(r.at) ? AT : r.at })) };
};
export const activityExpected = (since: number, total: number, build: string) => ({
  runs: [
    { seq: since + 2, op: 'update', by: 'panel', cmd: null, at: AT, verdict: { type: 'activity-note', ok: false }, headline: 'Stopped at To add',
      summary: '0:42 Built 2 sets · 1 with problems. Details in Activity. sets: not ok, Built 2 sets · 1 with problems',
      lines: ['0:42', 'Built 2 sets · 1 with problems. Details in Activity.', 'sets: not ok, Built 2 sets · 1 with problems'], problems: [], causes: [], publish: null, steps: [], built: { commit: null, build } },
    { seq: since + 1, op: 'components', by: 'panel', cmd: null, at: AT, verdict: { type: 'activity-note', ok: false }, headline: 'Built 2 sets · 1 with problems',
      summary: 'Built Badge, Link on ↳ Badge. Link: built with problems.', lines: ['Built Badge, Link on ↳ Badge.', 'Link: built with problems.'], problems: [], causes: [], publish: null, steps: [], built: { commit: null, build } },
  ],
  total,
  latest: since + 2,
  // #4875: nothing runs while the suite reads (the drawer's running rows, posted by the panel; none in these suites).
  running: [],
  // #5343: the History the file keeps (#5176). These suites' files keep none: the panel posts each run to keep
  // (`history-keep`), and no panel runs here. `activity/kept` in `test-agent-link.ts` stores a History and reads it back.
  kept: [],
});

/**
 * #3300 B — THE `context` ARM, shared by the mailbox and bridge suites: what the fixture file is, typed here by hand.
 * The suites' host model holds no brand, no variables and no ledger, so the facts read empty; `context/brand` in the
 * mailbox suite stores a brand and reads it back. The protected nodes are the fixture's: the FINAL page `P5` (listed, not
 * walked, so its locked frame is not listed apart), the locked instance `I1` inside `F1`, the locked frame `L1` (its
 * locked child is inside it, so not listed apart), the backup `O1` (its locked instance likewise), and `X1`, which
 * throws on read and is listed unreadable while the walk goes on. The suites run a dev build, so `run-code` is listed, and `scan-facts` (#2853; every build since #2075 S2), which writes nothing, as a read.
 */
export const contextExpected = (fileName: string, engineVersion: string) => ({
  file: { name: fileName, currentPage: 'Page 1', pages: 5 },
  prism3: { source: 'none', brand: null, engine: { plugin: engineVersion, lastBuilt: null }, collections: [], themed: false },
  sets: { present: 0, due: [], queued: [], partial: true },
  protected: {
    finalPages: [{ id: 'P5', name: 'Checkout FINAL' }],
    locked: [{ id: 'I1', name: 'Button', page: 'Screens' }, { id: 'L1', name: 'Note', page: 'Screens' }],
    originals: [{ id: 'O1', name: 'Original · Checkout', page: 'Screens' }],
    counts: { finalPages: 1, locked: 2, originals: 1 },
    note: 'Read-only: leave these, and anything inside them, unchanged.',
  },
  commands: {
    read: [
      'activity',
      'audit-frames',
      'component-keys',
      'context',
      'inspect',
      'readback',
      'size-usage',
      'snapshot',
      'status',
      'stop-run',
      'scan-facts',
    ],
    write: [
      'add-queue',
      'adopt-members',
      'annotate',
      'apply-theme',
      'build-components',
      'capture-baseline',
      'docs-select',
      'draw-specs',
      'file-setup',
      'panels-add',
      'panels-clean',
      'prune',
      'rename-layers',
      'restyle-text',
      'set-layout',
      'set-override',
      'set-properties',
      'set-text',
      'style-guide',
      'style-guide-select',
      'swap-instances',
      'update-components',
      'update-file',
      'updates-off',
      'run-code',
    ],
  },
  readFirst: ['prism3://skills/prism3-rebind', 'prism3://skills/prism3-build-ui', 'prism3://commands'],
  engineMcp: { server: 'prism3-engine', for: 'validate or change the brand input', tools: ['validate_brand', 'theme_brand', 'export_theme'] },
  unreadable: [{ id: 'X1', error: 'node X1 could not be read' }],
  truncated: false,
});
