/**
 * WHAT IS SET ON A PLACED INSTANCE, READ BY VALUE AND WRITTEN BACK (#6846), so a swap onto another component loses none of it.
 *
 * WHY. Figma says `swapComponent` keeps overrides by "heuristics" it may change. Its list of overridden fields can't settle what
 * was lost: a field leaves the list when Figma drops it, and also when the new component has the same value. So each field
 * is held with its value, and after the swap one that reads the same is left alone, and one that differs is written.
 *
 * WHAT IS HELD, on the instance and on each layer in it: every field Figma lists there, the component of a nested instance
 * somebody swapped, and a pinned mode or a note, which Figma's list has no name for. A layer is found again by its place, since
 * its id comes from the component. An override Figma lists for a layer the instance no longer shows has nothing to be held on.
 *
 * WHAT A COPY INHERITS COUNTS. A button in a placed card shows what was set on the one in the card's component, and Figma's list
 * for the copy leaves that out. So its lists are the ones of everything it is a copy of and is inside (`listsOn`), and how it
 * looks is also read against its component, whatever any list says (`LOOK`).
 *
 * A LINK TO A SIBLING is by node id, so one that goes to a variant of the old set goes to the same variant of the new one.
 *
 * WHAT CAN'T BE WRITTEN IS SAID FIRST (`stuck`), before anything moves, so the caller can leave the instance where it is.
 *
 * A SIZE ON A LAYER INSIDE (#6883). One pinned to both sides of what holds it, or scaling with it, is held as what the pin keeps: how far it is from
 * its holder's size, or its share of it. Figma lists such a side whether somebody set it or it only followed, and this tells them apart: one that
 * only followed is what it is on everything it follows (`follows`): its component, or the one shown in its place where a nested instance was swapped,
 * and for a copy the same layer on each instance it is a copy of. A side that hugs or fills is Figma's.
 * Figma fixes a layer's other side as it takes a size (a text's too, #4488), so how that one sizes is put back, and read again (`settled`).
 *
 * WHERE TWO VARIANTS OF ONE SET MERGE (#6851), given `into`, the variant that stays. There a swap may well keep what Prism3 can't be sure to write,
 * such as a text's own size or what somebody put in a slot, so that is held as a `risk` and the caller tries it on a copy first. What is on a layer `into`
 * doesn't have is `stuck`. A text a property fills is that property's, on whichever instance has it.
 */
import { faceOf, layersIn, UNREAD, UNSEEN, valuesOf, workedOut } from './member-baseline';
import { canon } from './persist-figma';

type Layer = Record<string, any>;
/** `own`: the layer's name in the component. `risk`: Prism3 has no sure way to write it, so one is tried and read back. */
export type Held = { at: string; name: string; own: string; type: string; field: string; raw: unknown; said: string; risk?: true; /** Of a size: how the layer's sides sized then. */ sizing?: Sizing };
/** `width` and `height` of the instance itself are the caller's: they follow the component unless a designer set them. */
export type Carry = { held: Held[]; stuck: string[]; /** Each `stuck` one with its place, for a caller that names it (#6917). */ no?: Held[] };
/** Each old variant's id, to the id of the one that takes its place. */
export type Moved = ReadonlyMap<string, string>;

const SIDES: Record<string, readonly string[]> = {
  cornerRadius: ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'],
  strokeWeight: ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'],
};
/** The paints and effects a binding can be on: Figma lists a binding as `boundVariables`, and each holds its own. */
const BOUND_IN = ['fills', 'strokes', 'effects'];
const STYLES: Record<string, string> = { fillStyleId: 'setFillStyleIdAsync', strokeStyleId: 'setStrokeStyleIdAsync', effectStyleId: 'setEffectStyleIdAsync', gridStyleId: 'setGridStyleIdAsync' };
const PLAIN = new Set([...BOUND_IN, ...SIDES.cornerRadius, ...SIDES.strokeWeight, 'cornerRadius', 'strokeWeight', 'cornerSmoothing', 'strokeAlign', 'strokeCap', 'strokeJoin', 'strokeMiterLimit', 'dashPattern',
  'name', 'visible', 'locked', 'opacity', 'blendMode', 'isMask', 'maskType', 'rotation', 'constraints', 'constrainProportions', 'exportSettings', 'clipsContent', 'layoutGrids', 'overflowDirection',
  'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'layoutMode', 'layoutWrap', 'layoutAlign', 'layoutGrow', 'layoutPositioning', 'paddingLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'itemSpacing', 'counterAxisSpacing',
  'counterAxisSizingMode', 'primaryAxisSizingMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'counterAxisAlignContent', 'itemReverseZIndex', 'annotations', 'componentPropertyReferences', 'isExposedInstance']);
/** In the order they are written: what brings its own values with it goes before those values. */
const ORDER = ['mainComponent', 'componentProperties', ...Object.keys(STYLES)];
const LAST = ['boundVariables', 'explicitVariableModes'];
const rank = (f: string): number => (ORDER.includes(f) ? ORDER.indexOf(f) : ORDER.length + 1 + LAST.indexOf(f));
const writable = (f: string): boolean => PLAIN.has(f) || rank(f) !== ORDER.length || f === 'reactions' || f === 'width' || f === 'height';

/** A note as Figma takes it: it gives the words both ways, and takes one. */
const note = ({ label, labelMarkdown, ...rest }: Layer): Layer => ({ ...rest, ...(labelMarkdown ? { labelMarkdown } : label ? { label } : {}) });
const variables = (): any => (globalThis as { figma?: { variables?: unknown } }).figma?.variables;
const plain = (v: unknown): any => (v === undefined || typeof v === 'symbol' ? undefined : JSON.parse(JSON.stringify(v)));
/** Every layer by its place, the instance itself at ''. */
export const places = (n: Layer, at = '', out = new Map<string, Layer>()): Map<string, Layer> => {
  out.set(at, n);
  ((n.children ?? []) as Layer[]).forEach((c, i) => places(c, `${at}.${i}`, out));
  return out;
};
/** Links as Figma takes them: `action` is the first of `actions` said again. */
const links = (v: unknown, moved?: Moved): unknown[] => ((plain(v) ?? []) as { action?: unknown; actions?: Layer[] }[]).map(({ action, ...r }) =>
  ({ ...r, actions: (r.actions ?? (action ? [action as Layer] : [])).map((a) => (moved?.has(a?.destinationId) ? { ...a, destinationId: moved.get(a.destinationId) } : a)) }));
type Side = 'width' | 'height';
/** A side's size: `by` is the size itself, or for one pinned both ways what it differs from its holder's by, or for one that scales its share of it. */
type Size = { pin: 'FIXED' | 'STRETCH' | 'SCALE'; by: number };
const isSide = (f: string): f is Side => f === 'width' || f === 'height';
const flows = (x: Layer, f: Side): boolean => /^(HUG|FILL)$/.test(String(x[f === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical']));
/** What a layer is pinned to: a group has no size of its own. */
const holder = (x: Layer): Layer | undefined => { let p = x.parent as Layer | undefined; while (p && /^(GROUP|BOOLEAN_OPERATION)$/.test(String(p.type))) p = p.parent; return p; };
const pinOf = (x: Layer, f: Side): Size['pin'] => {
  const up = holder(x), pin = x.constraints?.[f === 'width' ? 'horizontal' : 'vertical'];
  // In auto layout a pin does nothing, unless the layer is out of the flow.
  if (!(Number(up?.[f]) > 0) || (/^(HORIZONTAL|VERTICAL|GRID)$/.test(String(up?.layoutMode)) && x.layoutPositioning !== 'ABSOLUTE')) return 'FIXED';
  return pin === 'STRETCH' || pin === 'SCALE' ? pin : 'FIXED';
};
const sizeOf = (x: Layer, f: Side, pin = pinOf(x, f)): Size => {
  const of = Number(holder(x)?.[f]), size = Number(x[f]);
  return pin === 'STRETCH' ? { pin, by: size - of } : pin === 'SCALE' ? { pin, by: size / of } : { pin: 'FIXED', by: size };
};
/** The size `s` comes to on `x`, where it is now. */
const comesTo = (x: Layer, f: Side, s: Size): number => (s.pin === 'FIXED' ? s.by : s.pin === 'STRETCH' ? Number(holder(x)?.[f]) + s.by : Number(holder(x)?.[f]) * s.by);
const isSize = (x: Layer, f: Side, s: Size): boolean => Math.abs(comesTo(x, f, s) - Number(x[f])) <= 0.5;
/** How each side of a layer sizes: a text says it in one field. */
export type Sizing = { text?: string; width?: string; height?: string };
export const sizingOf = (x: Layer): Sizing => (x.type === 'TEXT' ? { text: String(x.textAutoResize) } : { width: String(x.layoutSizingHorizontal), height: String(x.layoutSizingVertical) });
/** What `settled` names. */
export const SIZING = ['textAutoResize', 'layoutSizingHorizontal', 'layoutSizingVertical'] as const;
/** After sizes were written on `set`: put back how the rest of `x` sized, as `was` says, and name what still differs. */
export const settled = async (x: Layer, set: readonly Side[], was: Sizing): Promise<string[]> => {
  const want: [typeof SIZING[number], string][] = [];
  if (x.type === 'TEXT') {
    // A text with a set width still grows down, and one with a set height does not.
    const t = was.text === 'WIDTH_AND_HEIGHT' && set.includes('width') ? 'HEIGHT' : was.text;
    if (t === 'TRUNCATE' || (/^(HEIGHT|WIDTH_AND_HEIGHT)$/.test(String(t)) && !set.includes('height'))) want.push(['textAutoResize', t!]);
  } else for (const f of ['width', 'height'] as const) if (!set.includes(f) && /^(HUG|FILL)$/.test(String(was[f]))) want.push([f === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical', was[f]!]);
  for (const [k, v] of want) if (x[k] !== v) try {
    if (k === 'textAutoResize') await faces(x).catch(() => undefined);   // without one, Figma refuses the write below
    x[k] = v;
  } catch { /* read next, and named */ }
  return want.filter(([k, v]) => x[k] !== v).map(([k]) => k);
};
/** A text takes a change only with its fonts loaded. */
const faces = async (x: Layer): Promise<void> => {
  const load = (globalThis as { figma?: { loadFontAsync?(f: unknown): Promise<void> } }).figma?.loadFontAsync;
  if (load) for (const f of x.characters && x.getRangeAllFontNames ? x.getRangeAllFontNames(0, x.characters.length) : [x.fontName]) await load(f);
};
/** What is in a slot, each layer by all it holds but its id and its place, and its size as `sizeOf` says it, so one that follows the instance's reads the same. */
const NOT_SAID = new Set(['id', 'x', 'y', 'width', 'height', 'componentPropertyReferences']);
const sizesIn = (c: Layer): unknown[] => [...(/^(GROUP|BOOLEAN_OPERATION)$/.test(String(c.type)) ? [] : (['width', 'height'] as const).map((f) => { if (flows(c, f)) return ''; const s = sizeOf(c, f); return [s.pin, Math.round(s.by * 1000) / 1000]; })), ((c.children ?? []) as Layer[]).map(sizesIn)];
const inSlot = (x: Layer): string => canon(((x.children ?? []) as Layer[]).map((c) => [faceOf(c, new Set(), false, (_n, k) => !NOT_SAID.has(k)), sizesIn(c)]));
/** Whether a text a property fills has one look throughout, its component's own: then only its words differ, which are the property's. */
export const plainRun = (x: Layer, twin: Layer | undefined): boolean => {
  const run = (n: Layer | undefined): string => { const s = (n?.getStyledTextSegments?.(['fontName', 'fontSize', 'fills', 'textDecoration', 'textCase', 'letterSpacing', 'lineHeight', 'hyperlink', 'textStyleId', 'textStyleOverrides']) ?? []) as Layer[]; return s.length === 1 ? canon({ ...plain(s[0]), characters: '', start: 0, end: 0 }) : ''; };
  try { return !!run(x) && run(x) === run(twin); } catch { return false; }
};
const read = async (x: Layer, f: string): Promise<{ raw: unknown; said: string }> => {
  try {
    if (f === 'mainComponent') { const m = await x.getMainComponentAsync?.(); return { raw: m, said: m ? String(m.id) : UNREAD }; }
    if (f === 'reactions') return Array.isArray(x.reactions) ? { raw: links(x.reactions), said: canon(links(x.reactions)) } : { raw: null, said: UNREAD };
    if (f === 'annotations') { const v = ((plain(x.annotations) ?? []) as Layer[]).map(note); return { raw: v, said: canon(v) }; }
    if (isSide(f)) { const s = sizeOf(x, f); return { raw: s, said: Number.isFinite(s.by) ? canon(s) : UNREAD }; }
    if (f === 'slot') return { raw: null, said: inSlot(x) };
    if (f === 'explicitVariableModes') { const v = plain(x[f]) ?? {}; return { raw: v, said: canon(v) }; }
    const v = valuesOf(x as never, f).sort(([a], [b]) => (a < b ? -1 : 1));
    return { raw: plain(x[f]), said: v.some(([, s]) => s === UNREAD) ? UNREAD : canon(v) };
  } catch { return { raw: undefined, said: UNREAD }; }
};

/** How a layer looks and where it links: compared on a copy with its component's own, listed or not. */
export const LOOK = [...BOUND_IN, ...Object.keys(STYLES), ...SIDES.cornerRadius, ...SIDES.strokeWeight, 'opacity', 'visible', 'blendMode', 'reactions'];
const bareId = (id: unknown): string => String(id).replace(/^I/, '');
/** The ids of what a node inside a placed component is a copy of, nearest first: `I1:1;2:2;3:3` is one of `I2:2;3:3`, and that of `3:3`. */
export const copiedFrom = (id: unknown): string[] => bareId(id).split(';').map((_, k, all) => all.slice(k)).slice(1).map((x) => (x.length > 1 ? `I${x.join(';')}` : x[0]));
export type Find = (id: string) => Promise<unknown>;
/** The fields listed for a layer of `i`, by `i` and by every instance it is inside or a copy of: a copy shows what was set on each. */
const listsOn = async (i: Layer, find: Find): Promise<(x: Layer) => string[]> => {
  const lists = new Map<string, Set<string>>();
  for (const n of [i, ...await Promise.all(copiedFrom(i.id).map(find))] as (Layer | null)[]) for (let q = n; q; q = q.parent) {
    for (const o of ((q.type === 'INSTANCE' && q.overrides) || []) as { id: string; overriddenFields?: string[] }[]) lists.set(bareId(o.id), new Set([...lists.get(bareId(o.id)) ?? [], ...o.overriddenFields ?? []]));
  }
  return (x) => [String(x.id), ...copiedFrom(x.id)].flatMap((id) => [...lists.get(bareId(id)) ?? []]);
};

/** What is set on `i`, whose component is `main`, or shows on it from what it is a copy of. `into`: the variant of the same set `main` merges into. */
export const holdOn = async (i: Layer, main: unknown, find: Find, into?: unknown): Promise<Carry> => {
  /** What `i` is a copy of, by place, and each nested instance showing another component than there, by its place, with that component. */
  const from = (await Promise.all(copiedFrom(i.id).map(find))).filter(Boolean).map((n) => places(n as Layer)), shown: { k: string; id: string; at: Map<string, Layer> }[] = [];
  /** The layers the one at `k` shows the size of until somebody sets it. `null`: one can't be found. */
  const follows = async (k: string): Promise<Layer[] | null> => {
    const s = shown.filter((y) => k.startsWith(`${y.k}.`)).pop();
    const own = s ? s.at.get(k.slice(s.k.length)) : twins.get(k);
    const of = await Promise.all(from.map(async (at) => (!s || (await read(at.get(s.k) ?? {}, 'mainComponent')).said === s.id ? at.get(k) ?? null : undefined)));
    return !own || of.includes(null) ? null : [own, ...of.filter((x): x is Layer => !!x)];
  };
  const at = places(i), twins = places((main ?? {}) as Layer), listed = await listsOn(i, find), copy = copiedFrom(i.id).length > 0;
  /** The nested instances showing another component than theirs in `main`: a layer in one has nothing there to be read against. */
  const swapped: string[] = [];
  /** The slots: what stands at a place in one is somebody's own, whatever the component has there. */
  const slots: string[] = [];
  const held: Held[] = [], stuck: string[] = [], no: Held[] = [];
  for (const [k, x] of at) {
    const twin = twins.get(k), fields = new Set<string>();
    if (k !== '' && x.type === 'INSTANCE') {
      const m = await read(x, 'mainComponent'), own = shown.filter((y) => k.startsWith(`${y.k}.`)).pop(), there = own ? own.at.get(k.slice(own.k.length)) : twin;
      if (m.raw && m.said !== (there ? (await read(there, 'mainComponent')).said : null)) shown.push({ k, id: m.said, at: places(m.raw as Layer) });
    }
    for (const said of new Set(listed(x))) {
      const f = said === 'stokeTopWeight' ? 'strokeTopWeight' : said === 'backgrounds' ? 'fills' : said === 'backgroundStyleId' ? 'fillStyleId' : said;   // Figma's own spelling, and its old names
      if (into && ((f === 'characters' && x.componentPropertyReferences?.characters) || (f === 'styledTextSegments' && x.componentPropertyReferences?.characters && plainRun(x, twin)))) continue;
      if (UNSEEN.has(f) || (isSide(f) ? flows(x, f) : workedOut(x as never, f)) || (k === '' && /^(componentProperties|width|height)$/.test(f))) continue;
      for (const g of typeof x[f] === 'symbol' && SIDES[f] ? SIDES[f] : [f, ...(f === 'boundVariables' ? BOUND_IN.filter((b) => Array.isArray(x[b])) : [])]) fields.add(g);
    }
    const sure = new Set(fields);
    if (k !== '' && x.type === 'INSTANCE') { fields.add('mainComponent'); if (into && 'componentProperties' in x) fields.add('componentProperties'); }
    if (into && x.type === 'SLOT') { fields.add('slot'); slots.push(`${k}.`); }
    for (const f of ['explicitVariableModes', 'annotations']) if (f in x) fields.add(f);
    if (copy && twin && twin.type !== undefined && !swapped.some((p) => k.startsWith(`${p}.`))) for (const f of LOOK) if (f in x) fields.add(f);
    for (const f of fields) {
      // One that only followed what holds it, measured where `x` is.
      if (isSide(f) && workedOut(x as never, f) && (await follows(k))?.every((y) => isSize(x, f, sizeOf(y, f, pinOf(x, f))))) continue;
      const { raw, said } = await read(x, f), its = twin ? (await read(twin, f)).said : null;
      if (f === 'mainComponent' && said !== its) swapped.push(k);
      // Its component's own, so nobody set it: what isn't listed is let go, and what Prism3 can't write holds nothing back.
      if (said === its && (!sure.has(f) || !writable(f))) continue;
      if (!sure.has(f) && (said === UNREAD || ((said === '{}' || said === '[]') && its === null))) continue;
      const h: Held = { at: k, name: String(x.name), own: String(twin?.name ?? x.name), type: String(x.type), field: f, raw, said, ...(isSide(f) ? { sizing: sizingOf(x) } : {}) };
      if (said === UNREAD || (into ? twin && !slots.some((p) => k.startsWith(p)) && !again(into as Layer, h) : !writable(f))) { stuck.push(f); no.push(h); } else held.push(writable(f) ? h : { ...h, risk: true });
    }
  }
  return { held: held.sort((a, b) => rank(a.field) - rank(b.field)), stuck, no };
};

const write = async (x: Layer, h: Held, raw: any): Promise<void> => {
  const f = h.field;
  if (f === 'slot') return;
  if (f === 'mainComponent') x.swapComponent(raw);
  else if (f === 'reactions') await x.setReactionsAsync(raw);
  else if (STYLES[f]) await x[STYLES[f]](raw);
  else if (isSide(f)) x.resize(f === 'width' ? comesTo(x, f, raw) : x.width, f === 'height' ? comesTo(x, f, raw) : x.height);
  else if (f === 'componentProperties') x.setProperties(Object.fromEntries(Object.entries(raw as Record<string, { value: unknown }>).filter(([k, p]) => x.componentProperties?.[k]?.value !== p.value).map(([k, p]) => [k, p.value])));
  else if (f === 'boundVariables') {
    const now = plain(x.boundVariables) ?? {};
    for (const k of new Set([...Object.keys(raw), ...Object.keys(now)])) if (!Array.isArray(raw[k] ?? now[k]) && raw[k]?.id !== now[k]?.id) x.setBoundVariable(k, raw[k] ? await variables().getVariableByIdAsync(raw[k].id) : null);
  } else if (f === 'explicitVariableModes') {
    const now = plain(x[f]) ?? {};
    for (const c of new Set([...Object.keys(raw), ...Object.keys(now)])) {
      if (raw[c] === now[c]) continue;
      const set = await variables().getVariableCollectionByIdAsync(c);
      if (raw[c]) x.setExplicitVariableModeForCollection(set, raw[c]); else x.clearExplicitVariableModeForCollection(set);
    }
  } else x[f] = raw;
};
/** The layer that stands where the held one did: at its place under one of its names, or the only one of its name and kind. */
const again = (i: Layer, h: Held): Layer | undefined => {
  const x = places(i).get(h.at);
  const its = (l: Layer): boolean => (l.name === h.name || l.name === h.own) && l.type === h.type;
  if (x && (h.at === '' || its(x))) return x;
  const named = layersIn(i).filter(its);
  return named.length === 1 ? named[0] : undefined;
};
/** Whether `x` has what was held: a size by what it comes to there, since the variant that stays may pin the layer another way. */
const has = async (x: Layer, h: Held): Promise<boolean> => (isSide(h.field) ? isSize(x, h.field, h.raw as Size) : (await read(x, h.field)).said === h.said);
/** Write back each held value that reads differently now, and name the fields that still do. Without `moved`, `i` is back on its old variant. */
export const putBack = async (i: Layer, c: Carry, moved?: Moved): Promise<string[]> => {
  const want = c.held.map((h) => { if (h.field !== 'reactions') return h; const raw = links(h.raw, moved); return { ...h, raw, said: canon(raw) }; });
  /** Each layer with a size held, and how its sides sized before one was written. */
  const sized = new Map<string, { h: Held; was: Sizing; set: Side[] }>();
  for (const h of want) {
    const x = again(i, h);
    if (x && isSide(h.field) && !sized.has(h.at)) sized.set(h.at, { h, was: moved ? sizingOf(x) : h.sizing!, set: want.filter((o) => o.at === h.at).map((o) => o.field).filter(isSide) });
    if (x && !await has(x, h)) try { await write(x, h, h.raw); } catch { /* read again below, and named */ }
  }
  // Read once more at the end: one write can move another, as a style does a fill.
  const lost: string[] = [];
  for (const { h, was, set } of sized.values()) { const x = again(i, h); if (x) lost.push(...await settled(x, set, was)); }
  for (const h of want) { const x = again(i, h); if (!x || !await has(x, h)) lost.push(h.field); }
  return [...new Set(lost)];
};
/** One thing set on a layer, by value, in a form that can be saved. */
export type Worn = { field: string; raw: unknown; said: string };
/** The fields of `l` that read differently on `x` (#6917). */
export const unworn = async (x: unknown, l: readonly Worn[]): Promise<string[]> => {
  const out: string[] = [];
  for (const w of l) if ((await read(x as Layer, w.field)).said !== w.said) out.push(w.field);
  return out;
};
/** Write each of `l` on `x`, another layer than it was read on, where it reads differently, and name the fields that still do (#6917). */
export const wear = async (x: unknown, l: readonly Worn[]): Promise<string[]> => {
  for (const w of [...l].sort((a, b) => rank(a.field) - rank(b.field))) if ((await unworn(x, [w])).length) try { await write(x as Layer, w as Held, w.raw); } catch { /* read next, and named */ }
  return unworn(x, l);
};
/** Whether `a` and `b` read differently in `f`. */
export const differIn = async (a: unknown, b: unknown, f: string): Promise<boolean> => (await read(a as Layer, f)).said !== (await read(b as Layer, f)).said;
