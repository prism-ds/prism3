/**
 * THE COMPONENT READER (#4365 PR 1; Q4365.1 A, Q4365.2 A, which reverses Q2996.1's "no second extractor"): the spec data of
 * any component in Figma, from `component-facts.ts`'s plain read of it. It has the engine's spec model's own blocks
 * (`ComponentSpec`): axes, anatomy, spacing keyed by size, type, color keyed by state, nesting, properties. Pure, and run
 * in the PANEL, so it costs `main.js` nothing.
 *
 * SAME BLOCKS, THE FILE'S OWN NAMES. The model holds a token ref (`space.200`), which maps to a Figma name one to one only
 * for our tokens. Someone else's variable can be called `Space 2.5/x`, so a value here holds the variable's name exactly as
 * the file writes it, its id to bind a swatch to, and the number the layer holds.
 *
 * A VALUE IS a variable, a style, a raw value the file holds with neither, `held` (a shadow or a font, some of whose fields
 * a variable gives), or `unread`, with why. It
 * never falls back from one to another: a variable Figma can't name is unread, not shown as the raw value beside it.
 *
 * ROWS ARE IN THE ORDER OF THE PROPERTIES, never of the layers. An update puts a variant it adds last and a designer drags
 * variants about, so a table that followed the layers would group and order its rows differently in two copies of one
 * component. Every row sorts by each axis's own values, as the properties panel lists them, or as the definition does
 * where the caller has one (`order`). The keys are the engine's own (`keyAxes`), over variants already in that order.
 */
import { keyAxes, rowsOf, type SpecMember } from '@prism3/engine/components';
import { coordinate, type ComponentFacts, type FactNode, type FactPaint } from './component-facts-model';

export type ReadValue =
  /** `opacity`: the paint's whole opacity, below 1, where it isn't the variable's own. */
  | { variable: string; id: string; px?: number; opacity?: number }
  /** Several values in one, such as a shadow: as the layer holds them, and the ones a variable gives, by field. */
  | { held: string; variables: Record<string, ReadValue> }
  | { style: string; id: string }
  | { raw: string; px?: number }
  /** `id` keeps two values nobody can name apart, so a table never folds them into one row. */
  | { unread: string; id?: string };
/** A part's paints in one role, top layer last, as Figma keeps them. */
export type ReadPaint = ReadValue | { gradient: string; stops: { at: number; color: ReadValue }[]; turn?: string; opacity?: number };
export type ReadRole = 'fill' | 'stroke' | 'ink' | 'icon';
export type ReadAxis = { name: string; values: string[]; /** `toggle`: its values are true and false, as our icon switches' are. */ kind: 'variant' | 'size' | 'state' | 'toggle'; default?: string };
export type ReadPart = {
  /** Its path below the root as one string, unique in the component; the root is `ROOT`. */
  part: string;
  /** The layer names below the root, and which of same-named siblings each is (from 1). */
  path: { name: string; n: number }[];
  name: string;
  kind: 'frame' | 'text' | 'swap' | 'instance' | 'glyph' | 'slot' | 'shape';
  members: number;
  when?: Record<string, string[]>;
  /** The properties that show it, and the ones that fill its text, each with how many of its variants follow it. */
  shownBy?: Followed[]; filledBy?: Followed[];
  /** Its layer's name is on several layers here, and not every variant has them all, so which is which can't be told. */
  unsure?: true;
  /** How many of the variants holding it have it hidden, with no property to show it. */
  hidden?: number;
};
export type Followed = { property: string; members: number };
export type ReadRow<P> = { where: Record<string, string>; parts: P[] };
export type ReadNest =
  | { part: string; kind: 'instance'; components: { name: string; remote: boolean }[]; variant: Record<string, string>; key: string[]; rows: { where: Record<string, string>; component: string; variant: Record<string, string> }[]; exposed: boolean; inside: string[] }
  | { part: string; kind: 'swap'; properties: Followed[]; shownBy?: Followed[]; components: { name: string; remote: boolean }[]; inside: string[] }
  | { part: string; kind: 'slot'; properties: Followed[] };
export type ReadProperty = { name: string; type: string; default?: string | boolean; preferred?: number; unread?: true };
export interface ReadSpec {
  id: string; name: string; kind: ComponentFacts['kind']; remote: boolean; whole: boolean; description?: string;
  members: number;
  /** Each variant read, by its name, with the parts it holds: a row speaks for several variants, and not all hold every part. */
  variants: { name: string; parts: string[]; /** What this one sets on layers inside its nested components, by part. */ inside?: Record<string, string[]> }[];
  axes: ReadAxis[];
  /** Combinations of the axes' values with no variant. `null` where the list of variants may be cut short. */
  /** `pairs`: two values no variant has together, with how many combinations that leaves out; `some`, others by name. */
  missing: { count: number; pairs: { where: Record<string, string>; count: number }[]; some: Record<string, string>[] } | null;
  anatomy: ReadPart[];
  redlineKey: string[]; redlines: ReadRow<{ part: string; values: Record<string, ReadValue> }>[];
  typeKey: string[]; type: ReadRow<{ part: string; type: ReadValue }>[];
  colorKey: string[]; colors: ReadRow<{ part: string; roles: Partial<Record<ReadRole, ReadPaint[]>> }>[];
  /** Shadows, blurs and a layer's own opacity, apart from the colors: they move on other axes, and one key would multiply
   *  the color rows. Our model has no such block. */
  effectKey: string[]; effects: ReadRow<{ part: string; effect: ReadValue[]; opacity?: ReadValue }>[];
  nesting: ReadNest[];
  properties: ReadProperty[];
  /** What could not be read here, each named: a variant, a layer, a field, and why. */
  unread: string[];
}

export const ROOT = 'root';
/** Missing combinations named, at most: the rest are counted. */
export const MISSING_NAMED = 24;
/** The most combinations walked to name the missing ones; past it they are counted only. */
const MISSING_WALK = 20000;

/**
 * WHAT NO READ OF A DESIGN FILE CAN KNOW, stated once: a sheet prints it and `test-component-read.ts` holds the reader to
 * it. Each needs a definition or a person. DRAFT wording.
 */
export const CANNOT_KNOW = {
  rule: 'The rule behind a calculated number. The number itself is read.',
  codeStates: 'States that exist only in code, such as focus styles with no variant.',
  motion: 'Motion: what moves, how long, and what replaces it when motion is reduced.',
  ringOffset: 'The gap to a focus ring, when it was a token before it was drawn. Its position is a number here.',
  follows: 'Why a nested component changes with this one. Which variant it uses, for each of ours, is read.',
  literal: 'The published values behind a provider’s own colors. The colors drawn are read.',
  guidance: 'Purpose, guidance, accessibility and token names in code.',
} as const;
/** WHAT A READ LEAVES OUT though the file holds it, so a sheet can say so. DRAFT wording. */
export const NOT_READ = [
  'Alignment, constraints and how a layer resizes',
  'A spacing, corner or stroke of 0 with no variable',
  'Whether a stroke sits inside, outside or across the edge',
  'A color at 0% opacity with no variable',
  'The size of a text that is hidden, unless the same one shows in another variant',
  'Blend modes, masks, and the shape of a drawing',
  'How far a layer is turned',
  'Letter spacing, case and paragraph spacing on text with no style',
  'Prototype interactions',
  'Values a nested component has of its own',
] as const;

/** The kinds of property each block is told apart by before any value asks for more. */
export const BASES = { redlines: ['size', 'toggle'], type: ['size'], colors: ['variant', 'state'], effects: [] } as const satisfies Record<string, readonly ReadAxis['kind'][]>;

const DRAWN = new Set(['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'ELLIPSE', 'POLYGON', 'LINE', 'RECTANGLE']);
const OUTLINE = new Set(['VECTOR', 'BOOLEAN_OPERATION']);
const propName = (key: string): string => key.replace(/#[^#]*$/, '');
/** A frame that holds nothing but outlines, grouped or not: an icon, one drawing whose outlines are not parts. A frame of
 *  icons is not one. */
const isGlyph = (n: FactNode): boolean => {
  const only = (k: FactNode): boolean => (k.type === 'GROUP' ? !!k.kids?.length && k.kids.every(only) : OUTLINE.has(k.type));
  return !DRAWN.has(n.type) && !['TEXT', 'INSTANCE', 'SLOT'].includes(n.type) && !!n.kids?.length && n.kids.every(only);
};

/** What a drawing and the outlines inside it wouldn't say: the outlines are no parts, so the drawing speaks for them. */
const unreadIn = (n: FactNode): string[] => [...n.unread ?? [], ...(n.kids ?? []).flatMap(unreadIn)];

export const PX_NAME: Readonly<Record<string, string>> = { itemSpacing: 'gap', counterAxisSpacing: 'rowGap', gridRowGap: 'rowGap', gridColumnGap: 'columnGap', strokeWeight: 'strokeWidth',
  topLeftRadius: 'radiusTopLeft', topRightRadius: 'radiusTopRight', bottomRightRadius: 'radiusBottomRight', bottomLeftRadius: 'radiusBottomLeft',
  strokeTopWeight: 'strokeWidthTop', strokeRightWeight: 'strokeWidthRight', strokeBottomWeight: 'strokeWidthBottom', strokeLeftWeight: 'strokeWidthLeft' };
/** The order a part's values are written in; a bound key not here follows, by name. */
const PX_ORDER = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'gap', 'rowGap', 'columnGap', 'height', 'minHeight', 'maxHeight', 'width', 'minWidth', 'maxWidth',
  'radius', 'radiusTopLeft', 'radiusTopRight', 'radiusBottomRight', 'radiusBottomLeft', 'strokeWidth', 'strokeWidthTop', 'strokeWidthRight', 'strokeWidthBottom', 'strokeWidthLeft', 'strokeDash'];
const FOUR: readonly (readonly [string, readonly string[]])[] = [
  ['radius', ['radiusTopLeft', 'radiusTopRight', 'radiusBottomRight', 'radiusBottomLeft']],
  ['strokeWidth', ['strokeWidthTop', 'strokeWidthRight', 'strokeWidthBottom', 'strokeWidthLeft']],
];
/** A text layer's own type bindings, which belong with its type and not its spacing. */
const TYPE_BOUND = new Set(['fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'letterSpacing', 'lineHeight', 'paragraphSpacing', 'paragraphIndent', 'characters', 'visible']);

const kindOf = (n: Node): ReadPart['kind'] => (n.glyph ? 'glyph' : n.type === 'TEXT' ? 'text' : n.type === 'SLOT' ? 'slot'
  : n.type === 'INSTANCE' ? (n.refs?.mainComponent ? 'swap' : 'instance') : DRAWN.has(n.type) ? 'shape' : 'frame');
/** The properties `nodes` follow in one way, in first-seen order, with how many follow each. */
const followed = (nodes: readonly Node[], ref: string): Followed[] => {
  const n = new Map<string, number>();
  for (const x of nodes) if (x.refs?.[ref]) { const p = propName(x.refs[ref]); n.set(p, (n.get(p) ?? 0) + 1); }
  return [...n].map(([property, members]) => ({ property, members }));
};
type Node = FactNode & { path: ReadPart['path']; glyph: boolean; hiddenAt: boolean; /** It doesn't show, with a property to show it or not. */ off: boolean };
/** A part's layers as a person reads them, a repeated name with its place. */
export const layerPath = (path: ReadPart['path']): string => path.map((p) => `${p.name}${p.n > 1 ? ` [${p.n}]` : ''}`).join(' / ');
/** One path for one layer: a slash, a backslash or an opening bracket in a name is escaped, so no two names write one id. */
const segment = (p: ReadPart['path'][number]): string => `${p.name.replace(/[\\/[(]/g, '\\$&').replace(/\\\//g, '\\|')}${p.n > 1 ? ` [${p.n}]` : ''}`;
/** One variant's parts by path: its layers, but a drawing's outlines are not parts. */
const partsHeld = (root: FactNode): Map<string, Node> => {
  const nodes = new Map<string, Node>();
  const walk = (n: FactNode, path: ReadPart['path'], hidden: boolean, out: boolean): void => {
    const glyph = isGlyph(n), hiddenAt = hidden || (!!n.hidden && !n.refs?.visible), off = out || !!n.hidden;
    nodes.set(path.length ? path.map(segment).join('/') : ROOT, { ...n, path, glyph, hiddenAt, off });
    if (!glyph) for (const k of n.kids ?? []) walk(k, [...path, { name: k.name, n: k.n ?? 1 }], hiddenAt, off);
  };
  walk(root, [], false, false);
  return nodes;
};

/** The order a definition gives its axes and their values, under their names in Figma. */
export const definitionOrder = (axes: readonly { figmaName: string; values: readonly string[] }[]): Record<string, readonly string[]> => Object.fromEntries(axes.map((a) => [a.figmaName, a.values]));

/** The spec data of one component. `order`, when the caller knows the component's definition: its axes and their values, first to last. */
export const specOfFacts = (f: ComponentFacts, order?: Readonly<Record<string, readonly string[]>>): ReadSpec => {
  const unread = [...f.problems];
  const named = (id: string, px?: number, opacity?: number): ReadValue => {
    const v = f.vars[id];
    return v ? { variable: v.name, id, ...(px === undefined ? {} : { px }), ...(opacity === undefined ? {} : { opacity }) } : { unread: 'a variable Figma gives no name for here', id };
  };
  const styled = (id: string): ReadValue => (f.styles[id] ? { style: f.styles[id]!.name, id } : { unread: 'a style Figma gives no name for here', id });

  // AXES, in the order the properties panel lists them, or the definition's.
  const variantProps = f.properties.filter((p) => p.type === 'VARIANT');
  const seen = new Map<string, string[]>(variantProps.map((p) => [p.name, [...p.options ?? []]]));
  const coords = f.members.map((m) => (f.kind === 'set' || !f.whole ? coordinate(m.name) : {}));
  for (const c of coords) for (const [a, v] of Object.entries(c)) { const vs = seen.get(a) ?? []; if (!vs.includes(v)) seen.set(a, [...vs, v]); }
  const by = (want: readonly string[] | undefined, got: readonly string[]): string[] => [...(want ?? []).filter((x) => got.includes(x)), ...got.filter((x) => !want?.includes(x))];
  const axes: ReadAxis[] = by(order && Object.keys(order), [...seen.keys()]).map((name) => {
    const values = by(order?.[name], seen.get(name)!);
    const bool = values.length > 0 && values.length <= 2 && values.every((v) => /^(true|false)$/i.test(v));
    const def = variantProps.find((p) => p.name === name)?.default;
    return { name, values, kind: bool ? 'toggle' : /^size$/i.test(name) ? 'size' : /^state$/i.test(name) ? 'state' : 'variant', ...(typeof def === 'string' ? { default: def } : {}) };
  });
  const all = axes.map((a) => a.name);
  // Toggles side by side count up from the first (neither, the first, the second, both), as our definitions list icons.
  const sorted = axes.reduce<ReadAxis[][]>((runs, a) => { const last = runs[runs.length - 1]; if (a.kind === 'toggle' && last?.[0].kind === 'toggle') last.unshift(a); else runs.push([a]); return runs; }, []).flat();
  const rank = (c: Record<string, string>): number[] => sorted.map((a) => a.values.indexOf(c[a.name]));

  // THE VARIANTS, in that order; one that repeats another's values is named and left out, since both can't be right.
  const held = new Map<string, true>();
  let complete = 0;
  const members: (SpecMember<Node> & { name: string })[] = f.members.map((m, i) => ({ m, coord: coords[i], at: rank(coords[i]) }))
    .sort((x, y) => { const k = x.at.findIndex((v, j) => v !== y.at[j]); return k < 0 ? 0 : x.at[k] - y.at[k]; })
    .flatMap(({ m, coord }) => {
      const key = JSON.stringify(all.map((a) => coord[a] ?? null));
      if (held.has(key)) { unread.push(`Two variants are named "${m.name}", so only the first is read`); return []; }
      held.set(key, true);
      const lost = f.kind === 'set' ? all.filter((a) => coord[a] === undefined) : [];
      if (!lost.length) complete++;
      else unread.push(`"${m.name}" has no value for ${lost.join(', ')}`);
      const nodes = partsHeld(m.root);
      for (const n of nodes.values()) for (const u of n.glyph ? unreadIn(n) : n.unread ?? []) unread.push(`${n.path.length ? layerPath(n.path) : ROOT}, ${u}`);
      return [{ coord, nodes, name: m.name }];
    });

  // MISSING VARIANTS, only where every variant that exists was reached.
  const total = axes.reduce((n, a) => n * a.values.length, 1);
  let missing: ReadSpec['missing'] = null;
  if (f.whole) {
    const some: Record<string, string>[] = [], pairs: NonNullable<ReadSpec['missing']>['pairs'] = [];
    // Two values that never meet, said once: with three properties or more, that is a rule and not one missing variant.
    if (axes.length > 2 && f.kind === 'set') for (const [i, a] of axes.entries()) for (const b of axes.slice(i + 1)) {
      const met = new Set(members.map((m) => JSON.stringify([m.coord[a.name], m.coord[b.name]])));
      for (const x of a.values) for (const y of b.values) if (!met.has(JSON.stringify([x, y]))) pairs.push({ where: { [a.name]: x, [b.name]: y }, count: total / a.values.length / b.values.length });
    }
    if (total <= MISSING_WALK) for (let i = 0; i < total && some.length < MISSING_NAMED; i++) {
      let r = i;
      const c: Record<string, string> = {};
      for (const a of [...axes].reverse()) { c[a.name] = a.values[r % a.values.length]; r = Math.floor(r / a.values.length); }
      if (!held.has(JSON.stringify(all.map((a) => c[a]))) && !pairs.some((p) => Object.entries(p.where).every(([a, v]) => c[a] === v))) some.push(Object.fromEntries(all.map((a) => [a, c[a]])));
    }
    missing = { count: f.kind === 'set' ? total - complete : 0, pairs, some: f.kind === 'set' ? some : [] };
  }

  // ONE PART IS ONE KIND OF LAYER. A name that is text in one variant and a component in another is two parts, or the second
  // would read as the first. The second kind's name says what it is, and what sits below it goes with it.
  const first = new Map<string, ReadPart['kind']>();
  for (const m of members) {
    const moved: [string, string][] = [], nodes = new Map<string, Node>();
    for (const [part, n] of m.nodes) {
      const up = moved.find(([from]) => part.startsWith(`${from}/`)), at = up ? up[1] + part.slice(up[0].length) : part, kind = kindOf(n);
      if (!first.has(at)) first.set(at, kind);
      const to = first.get(at) === kind ? at : `${at} (${kind})`;
      if (to !== at && !first.has(to)) first.set(to, kind);
      if (to !== part) moved.unshift([part, to]);
      nodes.set(to, n);
    }
    m.nodes = nodes;
  }
  // LAYERS OF ONE NAME, where some variants have fewer: their order is all that tells them apart, and it can't say which is gone.
  const unsure = new Set<string>(), counts = new Map<string, { least: number; most: number; parts: Set<string>; name: string }>();
  for (const m of members) {
    const here = new Map<string, string[]>();
    for (const [part, n] of m.nodes) if (n.path.length) { const k = JSON.stringify(n.path.map((p, i) => (i === n.path.length - 1 ? p.name : [p.name, p.n]))); here.set(k, [...here.get(k) ?? [], part]); }
    for (const [k, parts] of here) {
      const c = counts.get(k) ?? { least: parts.length, most: parts.length, parts: new Set<string>(), name: String((JSON.parse(k) as unknown[]).slice(-1)[0]) };
      c.least = Math.min(c.least, parts.length); c.most = Math.max(c.most, parts.length); parts.forEach((p) => c.parts.add(p));
      counts.set(k, c);
    }
  }
  for (const c of counts.values()) if (c.most > 1 && c.least < c.most) { c.parts.forEach((p) => unsure.add(p)); unread.push(`${c.name}: ${c.most} layers have this name and some variants have fewer, so which is which can’t be told`); }

  // A HIDDEN TEXT HAS NO SIZE OF ITS OWN (#7262): Figma lays out nothing that doesn't show, so it gives the size the text last had. It is a
  // measurement only where the same text shows at that size in another variant.
  const shownAt = new Map<string, Set<string>>();
  const sizes = (n: Node): ('width' | 'height')[] => (['width', 'height'] as const).filter((k) => n.type === 'TEXT' && !n.bound?.[k] && n.px?.[k] !== undefined);
  for (const m of members) for (const [part, n] of m.nodes) if (!n.off) for (const k of sizes(n)) shownAt.set(part, (shownAt.get(part) ?? new Set()).add(`${k} ${n.px![k]}`));
  for (const m of members) for (const [part, n] of m.nodes) if (n.off) {
    const drop = sizes(n).filter((k) => !shownAt.get(part)?.has(`${k} ${n.px![k]}`));
    if (drop.length) m.nodes.set(part, { ...n, px: Object.fromEntries(Object.entries(n.px!).filter(([k]) => !(drop as string[]).includes(k))) });
  }

  // PARTS.
  const paths = [...new Set(members.flatMap((m) => [...m.nodes.keys()]))];
  const anatomy = paths.map((part): ReadPart => {
    const holding = members.filter((m) => m.nodes.has(part)), node = holding[0].nodes.get(part)!;
    const out: ReadPart = { part, path: node.path, name: node.path.length ? node.path[node.path.length - 1].name : ROOT, kind: kindOf(node), members: holding.length };
    if (holding.length < members.length) {
      const axis = all.find((a) => { const on = new Set(holding.map((m) => m.coord[a])); return members.every((m) => on.has(m.coord[a]) === m.nodes.has(part)); });
      if (axis) out.when = { [axis]: axes.find((a) => a.name === axis)!.values.filter((v) => holding.some((m) => m.coord[axis] === v)) };
    }
    const shown = followed(holding.map((m) => m.nodes.get(part)!), 'visible');
    if (shown.length) out.shownBy = shown;
    const filled = followed(holding.map((m) => m.nodes.get(part)!), 'characters');
    if (filled.length) out.filledBy = filled;
    if (unsure.has(part)) out.unsure = true;
    const hidden = holding.filter((m) => m.nodes.get(part)!.hiddenAt).length;
    if (hidden) out.hidden = hidden;
    return out;
  });

  // SPACING AND SIZE.
  const geometry = (n: Node): Map<string, string> => {
    const v = new Map<string, ReadValue>();
    for (const k of new Set([...Object.keys(n.bound ?? {}), ...Object.keys(n.px ?? {})])) {
      if (k === 'opacity' || (n.type === 'TEXT' && TYPE_BOUND.has(k))) continue;
      const id = n.bound?.[k], px = n.px?.[k];
      if (!id && px === undefined) continue;
      v.set(PX_NAME[k] ?? k, id ? named(id, px) : { raw: String(px), px });
    }
    if (n.dash) v.set('strokeDash', { raw: n.dash });
    for (const [one, four] of FOUR) {
      const got = four.map((k) => JSON.stringify(v.get(k)));
      if (got[0] !== undefined && got.every((g) => g === got[0])) { v.set(one, v.get(four[0])!); four.forEach((k) => v.delete(k)); }
    }
    return new Map([...v].map(([k, x]) => [k, JSON.stringify(x)]));
  };
  const type = (n: Node): Map<string, string> => {
    if (n.type !== 'TEXT') return new Map();
    const own = Object.entries(n.bound ?? {}).filter(([k]) => TYPE_BOUND.has(k) && k !== 'characters' && k !== 'visible');
    const v: ReadValue = n.text ? styled(n.text) : n.font && own.length ? { held: n.font, variables: Object.fromEntries(own.map(([k, id]) => [k, named(id)])) } : n.font ? { raw: n.font } : { unread: n.unread?.find((u) => /^(textStyleId|type)/.test(u)) ?? 'type' };
    return new Map([['type', JSON.stringify(v)]]);
  };
  const paint = (p: FactPaint): ReadPaint => ('var' in p ? named(p.var, undefined, p.opacity) : 'raw' in p ? { raw: p.raw }
    : 'gradient' in p ? { gradient: p.gradient, stops: p.stops.map((s) => ({ at: s.at, color: 'var' in s ? named(s.var) : { raw: s.raw } })), ...(p.turn ? { turn: p.turn } : {}), ...(p.opacity === undefined ? {} : { opacity: p.opacity }) } : { raw: p.other });
  const outlines = (n: FactNode, k: 'fills' | 'strokes'): FactPaint[] => {
    const got = (n.kids ?? []).filter((c) => !c.hidden || c.refs?.visible).flatMap((c) => [...(c[k] ?? []), ...outlines(c, k)]);
    return [...new Map(got.map((p) => [JSON.stringify(p), p])).values()];
  };
  const colors = (n: Node): Map<string, string> => {
    const m = new Map<string, string>();
    const put = (role: ReadRole, v: ReadPaint[]): void => { if (v.length) m.set(role, JSON.stringify(v)); };
    const fills = n.fillStyle ? [styled(n.fillStyle)] : (n.fills ?? []).map(paint);
    put(n.type === 'TEXT' ? 'ink' : 'fill', fills);
    if (n.words) put('ink', n.words.map(paint));   // a nested component's words, in this one's color (#3038)
    put('stroke', n.strokeStyle ? [styled(n.strokeStyle)] : (n.strokes ?? []).map(paint));
    put('icon', (n.glyph ? [...outlines(n, 'fills'), ...outlines(n, 'strokes')] : n.inner ?? []).map(paint));
    return m;
  };
  const effects = (n: Node): Map<string, string> => {
    const m = new Map<string, string>(), v: ReadValue[] = n.effect ? [styled(n.effect)] : (n.effects ?? []).map((e) => (e.bound ? { held: e.text, variables: Object.fromEntries(Object.entries(e.bound).map(([k, id]) => [k, named(id)])) } : { raw: e.text }));
    if (v.length) m.set('effect', JSON.stringify(v));
    const px = n.px?.opacity;
    if (n.bound?.opacity) m.set('opacity', JSON.stringify(named(n.bound.opacity, px)));
    else if (px !== undefined) m.set('opacity', JSON.stringify({ raw: String(px), px }));
    return m;
  };
  const inOrder = (m: Map<string, string>): Record<string, ReadValue> => Object.fromEntries([...m].sort(([a], [b]) => {
    const i = PX_ORDER.indexOf(a), j = PX_ORDER.indexOf(b);
    return i < 0 || j < 0 ? (i < 0 ? 1 : 0) - (j < 0 ? 1 : 0) || (a < b ? -1 : 1) : i - j;
  }).map(([k, v]) => [k, JSON.parse(v) as ReadValue]));

  const kindIs = (k: readonly ReadAxis['kind'][]): string[] => axes.filter((a) => k.includes(a.kind)).map((a) => a.name);
  // The key is kept in the axes' order: the engine adds an axis where it helps most, and a table's columns shouldn't move with that.
  const keyed = (facts: (n: Node) => Map<string, string>, base: string[]): string[] => { const k = keyAxes(members, facts, base, all); return all.filter((a) => k.includes(a)); };
  const redlineKey = keyed(geometry, kindIs(BASES.redlines));
  const typeKey = keyed(type, kindIs(BASES.type));
  const colorKey = keyed(colors, kindIs(BASES.colors));

  const effectKey = keyed(effects, kindIs(BASES.effects));

  // WHAT IT'S BUILT FROM.
  const nesting = anatomy.flatMap((p): ReadNest[] => {
    const on = members.filter((m) => m.nodes.has(p.part)).map((m) => ({ coord: m.coord, layer: m.nodes.get(p.part)! }));
    const inside = [...new Set(on.flatMap((m) => m.layer.inside ?? []))];
    if (p.kind === 'slot') return [{ part: p.part, kind: 'slot', properties: followed(on.map((m) => m.layer), 'slotContentId') }];
    if (p.kind !== 'swap' && p.kind !== 'instance') return [];
    const mains = on.flatMap((m) => (m.layer.main ? [m.layer.main] : []));
    const components = [...new Map(mains.map((m) => [`${m.component}|${m.remote}`, { name: m.component, remote: m.remote }])).values()];
    if (p.kind === 'swap') return [{ part: p.part, kind: 'swap', properties: followed(on.map((m) => m.layer), 'mainComponent'), ...(p.shownBy ? { shownBy: p.shownBy } : {}), components, inside }];
    const what = (n: Node): Map<string, string> => (n.main ? new Map([['main', JSON.stringify([n.main.component, n.main.variant])]]) : new Map());
    const only = on.map((m) => ({ coord: m.coord, nodes: new Map([[p.part, m.layer]]) }));
    const grown = keyAxes(only, what, [], all), key = all.filter((a) => grown.includes(a));
    const rows = rowsOf(only, key, what, (_, m) => JSON.parse(m.get('main')!) as [string, Record<string, string>])
      .flatMap((r) => r.parts.map(([component, variant]) => ({ where: r.where, component, variant })));
    // What every variant that nests it agrees on.
    const variant = Object.fromEntries(Object.entries(mains[0]?.variant ?? {}).filter(([k, v]) => mains.every((m) => m.variant[k] === v)));
    return [{ part: p.part, kind: 'instance', components, variant, key, rows, exposed: on.some((m) => m.layer.exposed), inside }];
  });

  return {
    id: f.id, name: f.name, kind: f.kind, remote: f.remote, whole: f.whole, ...(f.description ? { description: f.description } : {}),
    members: members.length, variants: members.map((m) => { const inside = [...m.nodes].filter(([, n]) => n.inside?.length); return { name: m.name, parts: [...m.nodes.keys()], ...(inside.length ? { inside: Object.fromEntries(inside.map(([p, n]) => [p, n.inside!])) } : {}) }; }), axes, missing, anatomy,
    redlineKey, redlines: rowsOf(members, redlineKey, geometry, (part, m) => ({ part, values: inOrder(m) })),
    typeKey, type: rowsOf(members, typeKey, type, (part, m) => ({ part, type: JSON.parse(m.get('type')!) as ReadValue })),
    colorKey, colors: rowsOf(members, colorKey, colors, (part, m) => ({ part, roles: Object.fromEntries([...m].map(([k, v]) => [k, JSON.parse(v)])) as Partial<Record<ReadRole, ReadPaint[]>> })),
    effectKey, effects: rowsOf(members, effectKey, effects, (part, m) => ({ part, effect: JSON.parse(m.get('effect') ?? '[]') as ReadValue[], ...(m.has('opacity') ? { opacity: JSON.parse(m.get('opacity')!) as ReadValue } : {}) })),
    nesting,
    properties: f.properties.filter((p) => p.type !== 'VARIANT').map(({ options: _o, ...p }) => p),
    unread: [...new Set([...unread, ...nameless(f.vars, 'variable'), ...nameless(f.styles, 'style')])],
  };
};
const nameless = (of: ComponentFacts['vars'], what: string): string[] => {
  const n = Object.values(of).filter((v) => !v).length;
  return n ? [`${n} ${what}${n === 1 ? ' has' : 's have'} no name Figma will give`] : [];
};
