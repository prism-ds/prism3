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
 * A LINK TO A SIBLING is by node id, so one that goes to a variant of the old set goes to the same variant of the new one.
 *
 * WHAT CAN'T BE WRITTEN IS SAID FIRST (`stuck`), before anything moves, so the caller can leave the instance where it is.
 */
import { layersIn, UNREAD, UNSEEN, valuesOf, workedOut } from './member-baseline';
import { canon } from './persist-figma';

type Layer = Record<string, any>;
type Held = { at: string; name: string; type: string; field: string; raw: unknown; said: string };
/** `width` and `height` of the instance itself are the caller's: they follow the component unless a designer set them. */
export type Carry = { held: Held[]; stuck: string[] };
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
const places = (n: Layer, at = '', out = new Map<string, Layer>()): Map<string, Layer> => {
  out.set(at, n);
  ((n.children ?? []) as Layer[]).forEach((c, i) => places(c, `${at}.${i}`, out));
  return out;
};
/** Links as Figma takes them: `action` is the first of `actions` said again. */
const links = (v: unknown, moved?: Moved): unknown[] => ((plain(v) ?? []) as { action?: unknown; actions?: Layer[] }[]).map(({ action, ...r }) =>
  ({ ...r, actions: (r.actions ?? (action ? [action as Layer] : [])).map((a) => (moved?.has(a?.destinationId) ? { ...a, destinationId: moved.get(a.destinationId) } : a)) }));
const read = async (x: Layer, f: string): Promise<{ raw: unknown; said: string }> => {
  try {
    if (f === 'mainComponent') { const m = await x.getMainComponentAsync?.(); return { raw: m, said: m ? String(m.id) : UNREAD }; }
    if (f === 'reactions') return Array.isArray(x.reactions) ? { raw: links(x.reactions), said: canon(links(x.reactions)) } : { raw: null, said: UNREAD };
    if (f === 'annotations') { const v = ((plain(x.annotations) ?? []) as Layer[]).map(note); return { raw: v, said: canon(v) }; }
    if (f === 'explicitVariableModes') { const v = plain(x[f]) ?? {}; return { raw: v, said: canon(v) }; }
    const v = valuesOf(x as never, f).sort(([a], [b]) => (a < b ? -1 : 1));
    return { raw: plain(x[f]), said: v.some(([, s]) => s === UNREAD) ? UNREAD : canon(v) };
  } catch { return { raw: undefined, said: UNREAD }; }
};

/** What is set on `i`, whose component is `main`. */
export const holdOn = async (i: Layer, main: unknown): Promise<Carry> => {
  const at = places(i), twins = places((main ?? {}) as Layer), listed = new Map(((i.overrides ?? []) as { id: string; overriddenFields?: string[] }[]).map((o) => [String(o.id), o.overriddenFields ?? []]));
  const held: Held[] = [], stuck: string[] = [];
  for (const [k, x] of at) {
    const twin = twins.get(k), fields = new Set<string>();
    for (const said of listed.get(String(x.id)) ?? []) {
      const f = said === 'stokeTopWeight' ? 'strokeTopWeight' : said === 'backgrounds' ? 'fills' : said === 'backgroundStyleId' ? 'fillStyleId' : said;   // Figma's own spelling, and its old names
      if (UNSEEN.has(f) || workedOut(x as never, f) || (k === '' && /^(componentProperties|width|height)$/.test(f))) continue;
      for (const g of typeof x[f] === 'symbol' && SIDES[f] ? SIDES[f] : [f, ...(f === 'boundVariables' ? BOUND_IN.filter((b) => Array.isArray(x[b])) : [])]) fields.add(g);
    }
    const sure = new Set(fields);
    if (k !== '' && x.type === 'INSTANCE') fields.add('mainComponent');
    for (const f of ['explicitVariableModes', 'annotations']) if (f in x) fields.add(f);
    for (const f of fields) {
      const { raw, said } = await read(x, f), its = twin ? (await read(twin, f)).said : null;
      // Its component's own, so nobody set it: what isn't listed is let go, and what Prism3 can't write holds nothing back.
      if (said === its && (!sure.has(f) || !writable(f))) continue;
      if (!sure.has(f) && (said === UNREAD || said === '{}' || said === '[]') && (its === null || its === said)) continue;
      if (said === UNREAD || !writable(f)) stuck.push(f); else held.push({ at: k, name: String(x.name), type: String(x.type), field: f, raw, said });
    }
  }
  return { held: held.sort((a, b) => rank(a.field) - rank(b.field)), stuck };
};

const write = async (x: Layer, h: Held, raw: any): Promise<void> => {
  const f = h.field;
  if (f === 'mainComponent') x.swapComponent(raw);
  else if (f === 'reactions') await x.setReactionsAsync(raw);
  else if (STYLES[f]) await x[STYLES[f]](raw);
  else if (f === 'width' || f === 'height') x.resize(f === 'width' ? raw : x.width, f === 'height' ? raw : x.height);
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
/** The layer that stands where the held one did: at its place, or the only one of its name and kind. */
const again = (i: Layer, h: Held): Layer | undefined => {
  const x = places(i).get(h.at);
  if (x && (h.at === '' || x.type === h.type)) return x;
  const named = layersIn(i).filter((l) => l.name === h.name && l.type === h.type);
  return named.length === 1 ? named[0] : undefined;
};
/** Write back each held value that reads differently now, and name the fields that still do. */
export const putBack = async (i: Layer, c: Carry, moved?: Moved): Promise<string[]> => {
  const want = c.held.map((h) => { if (h.field !== 'reactions') return h; const raw = links(h.raw, moved); return { ...h, raw, said: canon(raw) }; });
  for (const h of want) {
    const x = again(i, h);
    if (x && (await read(x, h.field)).said !== h.said) try { await write(x, h, h.raw); } catch { /* read again below, and named */ }
  }
  // Read once more at the end: one write can move another, as a style does a fill.
  const lost: string[] = [];
  for (const h of want) { const x = again(i, h); if (!x || (await read(x, h.field)).said !== h.said) lost.push(h.field); }
  return [...new Set(lost)];
};
