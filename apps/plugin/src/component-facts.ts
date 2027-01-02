/**
 * WHAT A COMPONENT HOLDS, READ OFF THE CANVAS (#4365 PR 1): any component or component set, Prism3's or not, as plain data.
 * This is the half that needs Figma, so it is the half that costs `main.js` bytes. It decides nothing: `component-read.ts`,
 * which runs in the panel, turns these facts into the spec data our own components have.
 *
 * NEVER GUESSED. A field the host refuses, a value that is mixed, a variable or style with no name in this file: each is
 * kept as `unread` on its node or in `problems`, with why. Nothing here falls back to a likely value.
 *
 * NEVER BESIDE THE SET. What is read is the component, found from whatever is selected (`targetOf`): the set, one of its
 * variants, a layer inside one, or an INSTANCE in any file, through its main component. A library's set is read through
 * the instance's own main, never imported: an import adds to the file (`agent-write-guard.ts`, #5333), and reading must
 * not. One copy is enough to read the whole published set, its records and its variables' names (measured in Figma, #4365).
 * Figma still says such a main "does not always have a parent". Where it has none, the one variant is read and `whole` is
 * false, and nothing is said about which variants are missing.
 *
 * WHAT AN INSTANCE HOLDS is only what this component sets on it. A nested instance reads its own component's values
 * through, so its fields are cut to the ones it overrides (`ownOverrides`, the as-built record's rule); the rest belong to
 * the nested component. A host that lists no overrides can't say which are its own, so there every field is kept.
 */
import { layerPart } from '@prism3/engine/components';
import { coordinate, type ComponentFacts, type FactEffect, type FactNamed, type FactNode, type FactPaint, type FactProperty } from './component-facts-model';
import { trimNum } from './format-px';
import { inkOf, liveMainOf, ownOverrides } from './member-baseline';

export type FactsHost = {
  getStyleByIdAsync?(id: string): Promise<unknown>;
  getNodeByIdAsync?(id: string): Promise<unknown>;
  variables?: { getVariableByIdAsync?(id: string): Promise<unknown>; getVariableCollectionByIdAsync?(id: string): Promise<unknown> };
};
type Raw = Record<string, unknown>;
const get = (n: unknown, k: string): unknown => { try { return (n as Raw)[k]; } catch { return undefined; } };
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const round = (v: number): number => Number(trimNum(v, 2));

const channel = (v: unknown): string => Math.round(Math.min(1, Math.max(0, Number(v))) * 255).toString(16).padStart(2, '0').toUpperCase();
/** `#RRGGBB`, and its opacity as a percent when below 1. */
const hexOf = (c: unknown, opacity: unknown): string => {
  const k = c as { r?: unknown; g?: unknown; b?: unknown; a?: unknown } | undefined;
  if (typeof k?.r !== 'number' || typeof k.g !== 'number' || typeof k.b !== 'number') return '';
  const a = Math.round((typeof k.a === 'number' ? k.a : 1) * (typeof opacity === 'number' ? opacity : 1) * 100);
  return `#${channel(k.r)}${channel(k.g)}${channel(k.b)}${a < 100 ? ` ${a}%` : ''}`;
};
const aliasOf = (n: unknown, k: string): string => str((get(get(n, 'boundVariables'), k) as { id?: unknown } | undefined)?.id);

const FRAME_KEYS = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing'] as const;
const GRID_KEYS = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'gridRowGap', 'gridColumnGap'] as const;
const LIMIT_KEYS = ['minWidth', 'maxWidth', 'minHeight', 'maxHeight'] as const;
const CORNER_KEYS = ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'] as const;
const SIDE_KEYS = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'] as const;
/** The keys whose binding is read, beyond the ones above: each bound key a layer holds is kept, known or not. */
const PAINT_BINDINGS = new Set(['fills', 'strokes', 'effects', 'layoutGrids', 'componentProperties', 'textRangeFills']);

/** The component or set a selected node stands for, from any file. A string says why there is none. */
export const targetOf = async (node: unknown): Promise<{ target: unknown; from?: ComponentFacts['from'] } | string> => {
  const owner = (n: unknown): unknown => (str(get(get(n, 'parent'), 'type')) === 'COMPONENT_SET' ? get(n, 'parent') : n);
  const type = str(get(node, 'type'));
  if (type === 'COMPONENT_SET') return { target: node };
  if (type === 'COMPONENT') { const o = owner(node); return o === node ? { target: node } : { target: o, from: 'variant' }; }
  if (type === 'INSTANCE') {
    const main = await liveMainOf(node as never);
    return main ? { target: owner(main), from: 'instance' } : 'Figma gives no main component for this instance';
  }
  for (let p = get(node, 'parent'); p; p = get(p, 'parent')) {
    const t = str(get(p, 'type'));
    if (t === 'INSTANCE') return targetOf(p);
    if (t === 'COMPONENT') return { target: owner(p), from: 'layer' };
    if (t === 'COMPONENT_SET') return { target: p, from: 'layer' };
  }
  return 'The selection is not a component, an instance of one, or a layer inside one';
};

/** Read `target`, a component or a set. `pause` is offered after each variant, so a large set never holds the thread. */
export const readFacts = async (target: unknown, host: FactsHost, opts: { from?: ComponentFacts['from']; pause?: () => Promise<void> } = {}): Promise<ComponentFacts> => {
  const isSet = str(get(target, 'type')) === 'COMPONENT_SET';
  const problems: string[] = [];
  const vars = new Set<string>(), styles = new Set<string>();
  const useVar = (id: string): string => { vars.add(id); return id; };
  /** Bound paints held below full opacity. Figma writes a variable's own alpha there too, so each is laid against the
   *  variable's color in its own layer once the variables are read, and kept only where the layer adds something. */
  const dimmed: { paint: { var: string; opacity?: number }; on: unknown }[] = [];

  const paints = (n: unknown, k: 'fills' | 'strokes', unread: string[]): FactPaint[] | undefined => {
    const list = get(n, k);
    if (typeof list === 'symbol') { unread.push(`${k}: more than one in one text`); return undefined; }
    if (!Array.isArray(list)) return undefined;
    const out = (list as Raw[]).filter((p) => p.visible !== false).map((p): FactPaint => {
      const type = str(p.type);
      const color = (at: Raw, opacity?: unknown): { var: string } | { raw: string } => {
        const id = aliasOf(at, 'color'), hex = id ? '' : hexOf(at.color, opacity);
        if (!id && !hex) unread.push(`${k}: a color Figma gives no value for`);
        return id ? { var: useVar(id) } : { raw: hex || 'not readable' };
      };
      const opacity = typeof p.opacity === 'number' && p.opacity < 1 ? round(p.opacity) : undefined;
      if (type === 'SOLID') {
        const c: FactPaint = color(p, p.opacity);
        if ('var' in c && opacity !== undefined) { c.opacity = opacity; dimmed.push({ paint: c, on: n }); }
        return c;
      }
      if (type.startsWith('GRADIENT_') && Array.isArray(p.gradientStops)) {
        const turn = turnOf(p.gradientTransform, type === 'GRADIENT_LINEAR');
        return { gradient: type.slice(9).toLowerCase(), stops: (p.gradientStops as Raw[]).map((s) => ({ ...color(s), at: round(Number(s.position ?? 0)) })), ...(turn ? { turn } : {}), ...(opacity === undefined ? {} : { opacity }) };
      }
      return { other: `${type.toLowerCase() || 'unknown paint'}${opacity === undefined ? '' : ` ${Math.round(opacity * 100)}%`}` };
    });
    return out.length ? out : undefined;
  };
  const styleOf = (n: unknown, k: string, unread: string[]): string | undefined => {
    const id = get(n, k);
    if (typeof id === 'symbol') { unread.push(`${k}: more than one in one text`); return undefined; }
    if (typeof id !== 'string' || !id) return undefined;
    styles.add(id);
    return id;
  };
  /** Whether a side is a set number, not one the content or the parent gives. Figma says so (`layoutSizing…`); a host that
   *  doesn't is read by the older fields that field is made of. */
  const fixed = (n: unknown, side: 'Horizontal' | 'Vertical', hidden: boolean): boolean => {
    const s = get(n, `layoutSizing${side}`);
    // Figma lays out nothing that doesn't show, and then says FIXED of a text whose row or words give its size (#7262). So for a hidden
    // one the older fields have to agree: they keep what was set.
    if (typeof s === 'string' && !(s === 'FIXED' && hidden && get(n, 'type') === 'TEXT')) return s === 'FIXED';
    const type = str(get(n, 'type')), mode = str(get(n, 'layoutMode')), up = str(get(get(n, 'parent'), 'layoutMode'));
    if (up === 'HORIZONTAL' || up === 'VERTICAL') {
      if ((up === 'HORIZONTAL') === (side === 'Horizontal') ? get(n, 'layoutGrow') === 1 : get(n, 'layoutAlign') === 'STRETCH') return false;
    }
    if (type === 'TEXT') { const r = get(n, 'textAutoResize'); return r === 'NONE' || (r === 'HEIGHT' && side === 'Horizontal'); }
    if (mode !== 'HORIZONTAL' && mode !== 'VERTICAL') return type !== 'INSTANCE';
    return get(n, (mode === 'HORIZONTAL') === (side === 'Horizontal') ? 'primaryAxisSizingMode' : 'counterAxisSizingMode') === 'FIXED';
  };

  /** Which fields of `x`, a layer inside the copy `n`, hold another variable than in `main`, its component: Figma lists them all as
   *  `boundVariables` (#7262). Every one it has, where the component's own layer can't be found. */
  const boundOn = (x: unknown, n: unknown, main: unknown): string[] => {
    const id = str(get(x, 'id')).slice(`I${str(get(n, 'id'))};`.length), at = id.includes(';') ? `I${id}` : id;
    const twin = (main as { findOne?: (f: (c: unknown) => boolean) => unknown } | null)?.findOne?.((c) => str(get(c, 'id')) === at);
    // A paint's variable is on the paint, and Figma lists it on the layer as well.
    const of = (l: unknown): Raw => { const inks = (k: string): string[] => ((get(l, k) as Raw[] | undefined)?.map?.((p) => aliasOf(p, 'color')) ?? []).filter(Boolean); return { ...(get(l, 'boundVariables') as Raw | undefined), ...Object.fromEntries(['fills', 'strokes'].flatMap((k) => (inks(k).length ? [[k, inks(k)]] : []))) }; };
    const mine = of(x), its = twin ? of(twin) : {};
    return [...new Set([...Object.keys(mine), ...Object.keys(its)])].filter((k) => !twin || JSON.stringify(mine[k]) !== JSON.stringify(its[k]));
  };
  const read = async (n: unknown, isRoot: boolean, under = false): Promise<FactNode> => {
    const type = str(get(n, 'type')), unread: string[] = [];
    const out: FactNode = { name: isRoot ? str(get(n, 'name')) : layerPart(n as never), type };
    const live = type === 'INSTANCE' ? await liveMainOf(n as never) : null;
    // On an instance, only what this component sets on it (header). `null`: the host doesn't list them, so all is kept.
    const own = type === 'INSTANCE' ? ownOverrides(n as never, live) : null;
    const mine = (k: string): boolean => own === null || own.includes(k);
    const hidden = under || get(n, 'visible') === false;
    if (get(n, 'visible') === false) out.hidden = true;
    const refs = get(n, 'componentPropertyReferences') as Record<string, unknown> | null | undefined;
    if (refs && Object.keys(refs).length) out.refs = Object.fromEntries(Object.entries(refs).map(([k, v]) => [k, String(v)]));

    const bound: Record<string, string> = {}, px: Record<string, number> = {};
    for (const [k, v] of Object.entries((get(n, 'boundVariables') ?? {}) as Raw)) {
      if (PAINT_BINDINGS.has(k) || !mine(k)) continue;
      // A text layer's type bindings are lists, one per run.
      const ids = [...new Set((Array.isArray(v) ? v : [v]).map((a) => str((a as { id?: unknown } | undefined)?.id)).filter(Boolean))];
      if (ids.length === 1) bound[k] = useVar(ids[0]);
      else if (ids.length) unread.push(`${k}: bound to more than one variable`);
    }
    const number = (k: string, keep: (v: number) => boolean = (v) => v !== 0): void => {
      const v = get(n, k);
      if (typeof v === 'symbol') { if (!bound[k]) unread.push(`${k}: mixed`); return; }
      if (typeof v === 'number' && (bound[k] || (mine(k) && keep(v)))) px[k] = round(v);
    };
    const mode = str(get(n, 'layoutMode'));
    if (mode && mode !== 'NONE') {
      // A grid has gaps of its own. Figma may still hold the one a row had, which a grid doesn't use.
      for (const k of mode === 'GRID' ? GRID_KEYS : FRAME_KEYS) {
        // Figma keeps a gap it doesn't use: `space-between` spreads the layers, and a row that can't wrap has no second gap.
        if (k === 'itemSpacing' && get(n, 'primaryAxisAlignItems') === 'SPACE_BETWEEN' && !bound[k]) continue;
        if (k === 'counterAxisSpacing' && get(n, 'layoutWrap') !== 'WRAP' && !bound[k]) continue;
        number(k);
      }
    }
    for (const k of LIMIT_KEYS) number(k);
    for (const k of CORNER_KEYS) number(k);
    const strokes = mine('strokes') ? paints(n, 'strokes', unread) : undefined;
    // A weight with no stroke draws nothing, so only a bound one is kept there.
    const sides = SIDE_KEYS.some((k) => typeof get(n, k) === 'number') ? SIDE_KEYS : (['strokeWeight'] as const);
    for (const k of sides) number(k, (v) => v !== 0 && !!strokes);
    const dash = get(n, 'dashPattern');
    if (strokes && Array.isArray(dash) && dash.length) out.dash = dash.map((d) => round(Number(d))).join(' ');
    number('opacity', (v) => v !== 1);
    for (const [k, side] of [['width', 'Horizontal'], ['height', 'Vertical']] as const) {
      number(k, () => (live ? typeof live[k] === 'number' && live[k] !== get(n, k) && get(n, `layoutSizing${side}`) === 'FIXED' : fixed(n, side, hidden)));
    }
    if (Object.keys(bound).length) out.bound = bound;
    if (Object.keys(px).length) out.px = px;

    if (mine('fills')) { const f = paints(n, 'fills', unread); if (f) out.fills = f; const s = styleOf(n, 'fillStyleId', unread); if (s) out.fillStyle = s; }
    if (strokes) out.strokes = strokes;
    if (mine('strokes')) { const s = styleOf(n, 'strokeStyleId', unread); if (s) out.strokeStyle = s; }
    if (mine('effects')) {
      const s = styleOf(n, 'effectStyleId', unread);
      if (s) out.effect = s;
      const e = get(n, 'effects');
      if (!s && Array.isArray(e)) { const on = (e as Raw[]).filter((x) => x.visible !== false).map((x) => effectOf(x, useVar)); if (on.length) out.effects = on; }
    }
    if (type === 'TEXT') {
      const s = styleOf(n, 'textStyleId', unread);
      if (s) out.text = s;
      else if (typeof get(n, 'textStyleId') !== 'symbol') { const f = fontText(n); if (f) out.font = f; else unread.push('type: mixed'); }
    }

    if (type === 'INSTANCE') {
      if (!live) unread.push('main component');
      else {
        const parent = get(live, 'parent'), inSet = str(get(parent, 'type')) === 'COMPONENT_SET', name = str(get(live, 'name'));
        // A variant with no set in reach is named only by its values, so its component is not named at all.
        const lost = !inSet && Object.keys(coordinate(name)).length > 0;
        if (lost) unread.push('main component: Figma gives the variant and not its set');
        out.main = { component: inSet ? str(get(parent, 'name')) : name, ...(inSet ? { set: str(get(parent, 'name')) } : {}), remote: get(live, 'remote') === true, variant: inSet || lost ? coordinate(name) : {} };
      }
      if (get(n, 'isExposedInstance') === true) out.exposed = true;
      const over = get(n, 'overrides'), all = (n as { findAll?: (f: (x: unknown) => boolean) => unknown[] }).findAll;
      const set = Array.isArray(over) ? new Map((over as { id?: unknown; overriddenFields?: unknown }[]).filter((o) => o.id !== get(n, 'id') && Array.isArray(o.overriddenFields)).map((o) => [str(o.id), (o.overriddenFields as unknown[]).map(String)])) : null;
      if (typeof all === 'function' && (!set || set.size)) {
        const inner: FactPaint[] = [], words: FactPaint[] = [], inside: string[] = [];
        // A host that lists no overrides: the words' color is set here where it isn't the one the nested component has.
        const isText = (c: unknown): boolean => str(get(c, 'type')) === 'TEXT';
        const own = new Set(set ? [] : ((live as { findAll?: (f: (x: unknown) => boolean) => unknown[] } | null)?.findAll?.(isText) ?? []).map((t) => inkOf(get(t, 'fills'))));
        for (const x of all.call(n, (c) => (set ? set.has(str(get(c, 'id'))) : isText(c) ? Array.isArray(get(c, 'fills')) && !own.has(inkOf(get(c, 'fills'))) : str(get(c, 'type')) === 'VECTOR'))) {
          const fields = set?.get(str(get(x, 'id'))) ?? ['fills'];
          // Its color is set here where Figma lists it, or where its variable isn't the one the component's own layer has.
          const on = fields.includes('boundVariables') ? boundOn(x, n, live) : [], paintSet = fields.includes('fills') || on.includes('fills');
          if (paintSet) (isText(x) ? words : inner).push(...paints(x, 'fills', unread) ?? []);
          const rest = fields.filter((f) => f !== 'fills').flatMap((f) => (f === 'boundVariables' ? on.filter((k) => k !== 'fills').map((k) => `${k} variable`) : [f]));
          if (set && rest.length) inside.push(`${str(get(x, 'name'))}: ${rest.join(', ')}`);
        }
        const once = (l: FactPaint[]): FactPaint[] => [...new Map(l.map((p) => [JSON.stringify(p), p])).values()];
        if (inner.length) out.inner = once(inner);
        if (words.length) out.words = once(words);
        if (inside.length) out.inside = inside;
      }
    } else {
      const kids = get(n, 'children');
      if (Array.isArray(kids) && kids.length) {
        out.kids = [];
        const seen = new Map<string, number>();
        for (const c of kids) {
          const k = await read(c, false, hidden), at = (seen.get(k.name) ?? 0) + 1;
          seen.set(k.name, at);
          if (at > 1) k.n = at;
          out.kids.push(k);
        }
      }
    }
    if (unread.length) out.unread = unread;
    return out;
  };

  const properties = await readProperties(target, host, problems);
  const members: ComponentFacts['members'] = [];
  const children = isSet ? get(target, 'children') : [target];
  if (!Array.isArray(children)) problems.push('Figma gives no variants for this set');
  for (const m of (Array.isArray(children) ? children : []) as unknown[]) {
    if (str(get(m, 'type')) !== 'COMPONENT') { problems.push(`"${str(get(m, 'name'))}" is in the set and is not a variant`); continue; }
    members.push({ id: str(get(m, 'id')), name: str(get(m, 'name')), root: await read(m, true) });
    await opts.pause?.();
  }

  const remote = get(target, 'remote') === true;
  const named: Record<string, FactNamed | null> = {}, styled: Record<string, FactNamed | null> = {};
  const collections = new Map<string, string>();
  for (const id of vars) {
    const v = await host.variables?.getVariableByIdAsync?.(id).catch(() => null) as Raw | null | undefined;
    if (!v || !str(v.name)) { named[id] = null; continue; }
    const cid = str(v.variableCollectionId);
    if (cid && !collections.has(cid)) collections.set(cid, str(get(await host.variables?.getVariableCollectionByIdAsync?.(cid).catch(() => null), 'name')));
    const c = collections.get(cid);
    for (const d of dimmed) if (d.paint.var === id && alphaIn(v, d.on) === d.paint.opacity) delete d.paint.opacity;
    named[id] = { name: str(v.name), ...(c ? { collection: c } : {}), ...(v.remote === true ? { remote: true as const } : {}) };
  }
  for (const id of styles) {
    const s = await host.getStyleByIdAsync?.(id).catch(() => null) as Raw | null | undefined;
    styled[id] = s && str(s.name) ? { name: str(s.name), ...(s.remote === true ? { remote: true as const } : {}) } : null;
  }
  const loose = !isSet && Object.keys(coordinate(str(get(target, 'name')))).length > 0 && remote;
  return {
    v: 1, id: str(get(target, 'id')), name: str(get(target, 'name')), kind: isSet ? 'set' : 'component',
    ...(str(get(target, 'key')) ? { key: str(get(target, 'key')) } : {}),
    remote, whole: !loose, ...(opts.from ? { from: opts.from } : {}),
    ...(str(get(target, 'description')) ? { description: str(get(target, 'description')) } : {}),
    properties, members, vars: named, styles: styled, problems,
  };
};

const readProperties = async (target: unknown, host: FactsHost, problems: string[]): Promise<FactProperty[]> => {
  let defs: Record<string, Raw>;
  try { defs = ((target as Raw).componentPropertyDefinitions ?? {}) as Record<string, Raw>; }
  catch { problems.push("Figma can’t list this component’s properties: it has errors, or it is one variant of a set out of reach"); return []; }
  const out: FactProperty[] = [];
  for (const [key, d] of Object.entries(defs)) {
    const type = str(d.type), p: FactProperty = { name: type === 'VARIANT' ? key : key.replace(/#[^#]*$/, ''), type };
    if (type === 'INSTANCE_SWAP') {
      const node = await host.getNodeByIdAsync?.(str(d.defaultValue)).catch(() => null), parent = get(node, 'parent');
      const name = str(get(node, 'name'));
      if (name) p.default = str(get(parent, 'type')) === 'COMPONENT_SET' ? `${str(get(parent, 'name'))} (${name})` : name;
      else p.unread = true;
    } else if (typeof d.defaultValue === 'string' || typeof d.defaultValue === 'boolean') p.default = d.defaultValue;
    if (Array.isArray(d.variantOptions)) p.options = d.variantOptions.map(String);
    if (Array.isArray(d.preferredValues) && d.preferredValues.length) p.preferred = d.preferredValues.length;
    out.push(p);
  }
  return out;
};

/** A variable's color's own alpha for `node`, to two places. Undefined where the host can't say. */
const alphaIn = (v: Raw, node: unknown): number | undefined => {
  try { const c = (v as { resolveForConsumer?(n: unknown): { value?: { a?: unknown } } }).resolveForConsumer?.(node)?.value; return c && typeof c === 'object' ? round(typeof c.a === 'number' ? c.a : 1) : undefined; } catch { return undefined; }
};
/** Which way a gradient runs. In words only where it is linear and square to the layer; anything else is the transform Figma holds,
 *  since an angle depends on the layer's shape. '' where it runs left to right, Figma's default. */
const turnOf = (t: unknown, linear: boolean): string => {
  if (!Array.isArray(t) || !Array.isArray(t[0]) || !Array.isArray(t[1])) return '';
  const m = [...(t[0] as number[]), ...(t[1] as number[])].map((x) => round(Number(x)) + 0);
  const WAYS: Record<string, string> = { '1 0 0 0 1 0': '', '0 1 0 -1 0 1': 'top to bottom', '-1 0 1 0 -1 1': 'right to left', '0 -1 1 1 0 0': 'bottom to top' };
  const way = WAYS[m.join(' ')];
  return way === '' || (linear && way) ? way : `transform ${m.join(' ')}`;
};
const effectOf = (e: Raw, useVar: (id: string) => string): FactEffect => {
  const ids = Object.entries((e.boundVariables ?? {}) as Raw).flatMap(([k, v]) => { const id = str((v as { id?: unknown } | undefined)?.id); return id ? [[k, useVar(id)] as const] : []; });
  return { text: effectText(e), ...(ids.length ? { bound: Object.fromEntries(ids) } : {}) };
};
const effectText = (e: Raw): string => {
  const o = e.offset as { x?: unknown; y?: unknown } | undefined;
  const n = (v: unknown): string => (typeof v === 'number' ? String(round(v)) : '?');
  const kind = str(e.type).toLowerCase().replace(/_/g, ' ');
  return o ? `${kind} ${n(o.x)} ${n(o.y)} ${n(e.radius)} ${typeof e.spread === 'number' ? n(e.spread) : 0} ${hexOf(e.color, 1)}` : `${kind}${typeof e.radius === 'number' ? ` ${n(e.radius)}` : ''}`;
};
/** `Inter Medium 14 / 20px`: a layer's own type. '' when any of it is mixed. */
const fontText = (n: unknown): string => {
  const f = get(n, 'fontName') as { family?: unknown; style?: unknown } | undefined, size = get(n, 'fontSize');
  if (typeof f?.family !== 'string' || typeof f.style !== 'string' || typeof size !== 'number') return '';
  const lh = get(n, 'lineHeight') as { unit?: unknown; value?: unknown } | undefined;
  if (typeof lh === 'symbol') return '';
  const line = typeof lh?.value === 'number' ? `${round(lh.value)}${lh.unit === 'PERCENT' ? '%' : 'px'}` : lh?.unit === 'AUTO' ? 'auto' : '';
  return `${f.family} ${f.style} ${round(size)}${line ? ` / ${line}` : ''}`;
};
