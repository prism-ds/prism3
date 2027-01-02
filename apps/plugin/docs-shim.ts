/**
 * THE DOCS SHEETS' HOST (#4488): a small in-memory Figma file for the shared Docs parts and the sheets drawn from them,
 * used by `test-docs-parts.ts` and by the picture tool (`tools/docs-sheets/`). A host only: it imports nothing of the plugin.
 *
 * It holds the rules those depend on, and refuses what Figma refuses:
 *   · `resize` on a text fixes its size (`textAutoResize` reads NONE after it, as measured live, #4488), and turning HEIGHT
 *     back on gives it its height again;
 *   · an instance takes no new layer, and a layer inside one takes no size (`resize` is dropped, as measured live, #259);
 *   · `setProperties` takes the property's full key (`Title#4:0`) and throws on any other, and writes every layer that
 *     refers to it; a text it writes needs its font loaded, as writing `characters` does;
 *   · a text style needs its font loaded;
 *   · a text in a style keeps the style when a variable is bound over it, and loses it at the next plain size, face, line
 *     height or letter spacing: the style's own bindings are then written onto the text, over the one bound before (as read
 *     off the first real build, #6683);
 *   · a bound font style holds the face, whatever weight is bound beside it (#6683);
 *   · each paint a layer takes is kept with the modes the layer itself was pinned to at that moment (`_inked`, #6685);
 *   · a layer inside an instance keeps what its component gives it (fills, pinned modes) until it is written;
 *   · a removed node, and everything in it, throws when it is read;
 *   · a note takes its words one way, plain or as Markdown, and reads back both; `reactions` is written by its own call; a
 *     link is on a run of a text's characters, and goes when they are written; a Dev Mode link is refused where its address
 *     is there already (#6524).
 * It counts host calls and property writes (`writes`), so a test can say what one row costs. It lays nothing out: the
 * picture tool hands that to a browser, and a test reads the sizing asked for.
 */
import { LINKED, textStyleOverrides } from './text-override-shape';
import { buildAnimationStylesPlan, buildFigmaTextStyles } from '@prism3/engine/figma';
import { buildFigmaFont, buildFigmaFontFluid, buildFigmaScript } from '@prism3/engine/harness';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { brandFamilyFaces } from './src/preload-fonts';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface DocsVar { id: string; name: string; variableCollectionId: string; resolvedType: string; description: string; valuesByMode: Record<string, unknown>; scopes?: string[] }
export interface DocsCol { id: string; name: string; modes: { modeId: string; name: string }[]; defaultModeId: string }
export interface DocsStyle { id: string; name: string; description: string; fontName: { family: string; style: string }; fontSize: number; lineHeight: { unit: string; value?: number }; letterSpacing: { unit: string; value: number }; boundVariables: Record<string, { type: string; id: string }> }

const MIXED = Symbol('figma.mixed');
const faceKey = (f: Any): string => `${f?.family}|${f?.style}`;
/** The properties a node starts with. Every other write is kept as written. */
const START = (type: string): Record<string, unknown> => ({
  name: '', visible: true, x: 0, y: 0, width: 100, height: 100, fills: type === 'FRAME' || type === 'TEXT' ? [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: type === 'TEXT' ? { r: 0, g: 0, b: 0 } : { r: 1, g: 1, b: 1 } }] : [], strokes: [], effects: [],
  ...(type === 'TEXT' ? { characters: '', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 12, textAutoResize: 'WIDTH_AND_HEIGHT', textStyleId: '' } : { layoutMode: 'NONE', clipsContent: type === 'FRAME' }),
});

/** Each weight by the face Inter has for it. */
const WEIGHTS: Record<string, number> = { Thin: 100, 'Extra Light': 200, Light: 300, Regular: 400, Medium: 500, 'Semi Bold': 600, Bold: 700, 'Extra Bold': 800, Black: 900 };

export class DocsHost {
  pages: Any[] = [];
  loaded = new Set<string>();
  /** Fonts `loadFontAsync` refuses, as `family|style`. */
  refuse = new Set<string>();
  /** #6873: a face Figma stands in for this mode's font, as `Family|Style`: a layer isn't put in the mode until it is loaded. */
  standIn: { mode: string; face: string } | null = null;
  versions = 0;
  /** The file's effect, paint and grid styles (`wholeFile`). */
  effects: Any[] = []; paints: Any[] = []; grids: Any[] = []; animations: Any[] = [];
  writes = 0;
  /** Properties read off nodes by the code under test: what the host reads for itself (`quiet`) is not counted. */
  reads = 0;
  private quiet<T>(f: () => T): T { const had = this.reads; try { return f(); } finally { this.reads = had; } }
  /** Links added in Dev Mode, how often they were asked for, and whether the host won't say. */
  dev: { url: string; name: string; nodeId: string; inheritedNodeId?: string }[] = []; devReads = 0; noDev = false;
  /** A text the host shows otherwise than it is bound: given the text's own fields, to change. */
  holds: ((own: Any) => void) | null = null;
  /** How wide a text comes out on one line, for a host that is to say so. */
  measure: ((own: Any) => number) | null = null;
  /** A note the host refuses. */
  badNote: ((n: Any) => boolean) | null = null;
  /** Run at each call Figma answers later, before it answers: where a person can work on the file in the middle of a draw.
   *  One that never answers is the plugin being closed. */
  wait: ((call: string) => void | Promise<void>) | null = null;
  /** Set to throw at the nth `createInstance` from now, for a draw that fails partway. */
  failInstance = Infinity;
  /** Whether the host refuses to turn a layer on through its property. */
  refuseShow = false;
  /** Whether the host refuses to import a drawing, and whether it puts its shape in a group. */
  refuseSvg = false;
  svgGroup = false;
  /** Refuse to put `n` in `into`, or, with no `into`, to remove it. */
  refuseMove: ((n: Any, into?: Any) => boolean) | null = null;
  /** A component the host won't give back, as one deleted from a library it came from. */
  unreadable: ((main: Any) => boolean) | null = null;
  /** On: an instance lists none of its component's properties, as Figma does until the turn after the part was made (#4900). */
  lateProps = false;
  private seq = 0;
  constructor(readonly cols: DocsCol[] = [], readonly vars: DocsVar[] = [], readonly styles: DocsStyle[] = []) {}

  node(type: string): Any {
    const host = this;
    const own: Record<string, unknown> = START(type);
    const data: Record<string, string> = {};
    const kids: Any[] = [];
    let modes: Record<string, string> = {};
    const raw: Any = {
      id: `${++this.seq}:1`, type, parent: null, removed: false,
      get children() { return type === 'TEXT' ? undefined : kids; },
      get explicitVariableModes() { return { ...modes }; },
      /** On an instance: each layer in it with a field of its own, as Figma lists them. */
      get overrides() { return raw.type !== 'INSTANCE' ? undefined : host.quiet(() => [raw, ...raw.findAll(() => true)].filter((n: Any) => n._over.size).map((n: Any) => ({ id: n.id, overriddenFields: [...n._over] }))); },
      _over: new Set<string>(),
      _sized: () => { raw._over.add('height'); raw._over.add('width'); },
      componentPropertyDefinitions: undefined, componentProperties: undefined, mainComponent: null,
      _data: data, _kids: kids, _own: own,
      setSharedPluginData: (ns: string, k: string, v: string) => { host.writes++; if (v === '') delete data[`${ns}/${k}`]; else data[`${ns}/${k}`] = v; },
      getSharedPluginData: (ns: string, k: string) => data[`${ns}/${k}`] ?? '',
      setPluginData: () => undefined,
      getPluginData: () => '',
      appendChild: (c: Any) => raw.insertChild(kids.length, c),
      insertChild: (i: number, c: Any) => {
        if (type === 'TEXT') throw new Error('in appendChild: a text has no children');
        if (host.instanceAbove(self, true)) throw new Error('in appendChild: Cannot move node. New parent is an instance or is inside of an instance');
        if (host.refuseMove?.(c, self)) throw new Error('in insertChild: refused');
        host.writes++;
        const at = c.parent?._kids.indexOf(c) ?? -1;
        if (at >= 0) c.parent._kids.splice(at, 1);
        kids.splice(Math.min(i - (at >= 0 && c.parent === self && at < i ? 1 : 0), kids.length), 0, c);
        c._setParent(self);
      },
      _setParent: (p: Any) => { raw.parent = p; },
      remove: () => {
        if (host.instanceAbove(raw.parent, true)) throw new Error('in remove: Removing this node is not allowed');
        if (host.refuseMove?.(self)) throw new Error('in remove: refused');
        host.writes++;
        const at = raw.parent?._kids.indexOf(self) ?? -1;
        if (at >= 0) raw.parent._kids.splice(at, 1);
        const dead = (n: Any): void => { for (const k of n._kids) dead(k); n._kill(); };
        dead(self);
      },
      _kill: () => { raw.removed = true; },
      /** Figma's Scale tool: the layer and all it holds, by one factor. The pictures draw it (`zoomed`). */
      rescale: (f: number) => {
        if (!(f >= 0.01)) throw new Error('in rescale: Expected a scale of at least 0.01');
        host.writes++; own.zoomed = (own.zoomed ?? 1) * f; own.width = Number(own.width) * f; own.height = Number(own.height) * f;
      },
      resize: (w: number, h: number) => {
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 0.01 || h < 0.01) throw new Error('in resize: Expected a size of at least 0.01');
        host.writes++;
        if (host.instanceAbove(raw.parent, true)) return; // dropped, as Figma drops it
        own.width = w; own.height = h;
        if (type === 'TEXT') own.textAutoResize = 'NONE';
      },
      findAll: (p: (n: Any) => boolean) => { const o: Any[] = []; const walk = (n: Any): void => { for (const k of n._kids) { if (p(k)) o.push(k); walk(k); } }; walk(self); return o; },
      findOne: (p: (n: Any) => boolean) => raw.findAll(p)[0] ?? null,
      findAllWithCriteria: (c: { types: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) => raw.findAll((n: Any) => c.types.includes(n.type) && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => n._data[`${c.sharedPluginData!.namespace}/${k}`]))),
      setExplicitVariableModeForCollection: (c: Any, mode: string) => {
        if (!c || typeof c !== 'object' || !c.id || !host.cols.includes(c)) throw new Error('in setExplicitVariableModeForCollection: Expected a collection');
        if (!host.cols.find((x) => x.id === c.id)?.modes.some((m) => m.modeId === mode)) throw new Error(`in setExplicitVariableModeForCollection: no mode ${mode}`);
        if (host.standIn?.mode === mode && !host.loaded.has(host.standIn.face)) throw new Error(`in setExplicitVariableModeForCollection: unloaded font "${host.standIn.face.replace('|', ' ')}"`);
        host.writes++; modes = { ...modes, [c.id]: mode };
      },
      setBoundVariable: (f: string, v: Any) => {
        host.writes++;
        const { [f]: _was, ...rest } = (own.boundVariables ?? {}) as Record<string, unknown>;
        own.boundVariables = v ? { ...rest, [f]: { type: 'VARIABLE_ALIAS', id: v.id } } : rest;
        if (type === 'TEXT') host.quiet(() => raw._resolve());
      },
      /** Each bound field of a text at its variable's value, in the mode the text sits in. A bound face wins over a bound weight. */
      _resolve: () => {
        const bv = (own.boundVariables ?? {}) as Record<string, { id: string }>, at = (k: string): Any => (bv[k] ? host.valueAt(self, bv[k].id) : undefined);
        const px = (v: Any): Any => (typeof v === 'number' ? { unit: 'PIXELS', value: v } : v);
        const family = at('fontFamily'), style = at('fontStyle'), weight = at('fontWeight'), size = at('fontSize'), lh = at('lineHeight'), ls = at('letterSpacing');
        const face = typeof style === 'string' ? style : typeof weight === 'number' ? Object.keys(WEIGHTS).find((k) => WEIGHTS[k] === weight) : undefined;
        if (typeof family === 'string' || face) own.fontName = { ...(own.fontName as object), ...(typeof family === 'string' ? { family } : {}), ...(face ? { style: face } : {}) };
        if (typeof size === 'number') own.fontSize = size;
        if (lh !== undefined) own.lineHeight = px(lh);
        if (ls !== undefined) own.letterSpacing = px(ls);
        host.holds?.(own);
      },
      /** The style let go: its own bindings are the text's now, over any bound since. */
      _dropStyle: () => {
        const s = host.styles.find((x) => x.id === own.textStyleId);
        own.textStyleId = '';
        if (s) { own.boundVariables = { ...((own.boundVariables ?? {}) as object), ...s.boundVariables }; raw._resolve(); }
      },
      get fontWeight() { return type === 'TEXT' ? WEIGHTS[String((own.fontName as Any)?.style)] ?? 400 : undefined; },
      setTextStyleIdAsync: async (id: string) => {
        if (host.wait) await host.wait('setTextStyleIdAsync');
        if (id === '') { host.needFont(own.fontName, 'setTextStyleIdAsync'); host.writes++; host.quiet(() => raw._dropStyle()); if (host.instanceAbove(self, true)) raw._over.add('textStyleId'); return; }
        const s = host.styles.find((x) => x.id === id);
        if (!s) throw new Error(`in setTextStyleIdAsync: no style ${id}`);
        if (!host.loaded.has(faceKey(s.fontName))) throw new Error(`in setTextStyleIdAsync: unloaded font "${s.fontName.family} ${s.fontName.style}"`);
        host.writes++;
        Object.assign(own, { textStyleId: id, fontName: { ...s.fontName }, fontSize: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, boundVariables: { ...((own.boundVariables ?? {}) as object), ...s.boundVariables } });
        host.quiet(() => raw._resolve());
        if (host.instanceAbove(self, true)) raw._over.add('textStyleId');
      },
      setEffectStyleIdAsync: async (id: string) => { const s = host.effects.find((x) => x.id === id); if (!s) throw new Error(`in setEffectStyleIdAsync: no style ${id}`); host.writes++; Object.assign(own, { effectStyleId: id, effects: s.effects }); },
      setFillStyleIdAsync: async (id: string) => { if (host.wait) await host.wait('setFillStyleIdAsync'); const s = host.paints.find((x) => x.id === id); if (!s) throw new Error(`in setFillStyleIdAsync: no style ${id}`); host.writes++; Object.assign(own, { fillStyleId: id, fills: s.paints }); },
      applyAnimationStyle: (id: string) => { if (!host.animations.some((x) => x.id === id)) throw new Error(`in applyAnimationStyle: no style ${id}`); host.writes++; own.animationStyleId = id; return id; },
      getStyledTextSegments: (f: string[] = []) => {
        const end = String(own.characters).length, links = (own._links ?? []) as { start: number; end: number; to: Any }[];
        if (!f.includes('hyperlink') && !f.includes('textStyleOverrides')) return end ? raw._faces() : [];
        const cuts = [...new Set([0, end, ...links.flatMap((l) => [l.start, l.end])])].sort((a, b) => a - b);
        return cuts.slice(1).map((e, i) => ({ start: cuts[i], end: e, characters: String(own.characters).slice(cuts[i], e), hyperlink: links.find((l) => l.start <= cuts[i] && e <= l.end)?.to ?? null }))
          .map((r) => (f.includes('textStyleOverrides') ? { ...r, textStyleOverrides: textStyleOverrides(...(r.hyperlink && own.textStyleId ? LINKED : [])) } : r));
      },
      get hyperlink() { const runs = type === 'TEXT' ? raw.getStyledTextSegments(['hyperlink']) : []; return type !== 'TEXT' ? undefined : runs.every((r: Any) => !r.hyperlink) ? null : runs.length === 1 ? runs[0].hyperlink : Symbol('mixed'); },
      setRangeHyperlink: (start: number, end: number, to: Any) => {
        if (type !== 'TEXT' || start < 0 || end <= start || end > String(own.characters).length) throw new Error('in setRangeHyperlink: no such range');
        host.writes++;
        own._links = [...((own._links ?? []) as Any[]).filter((l) => l.end <= start || l.start >= end), ...(to ? [{ start, end, to: { ...to } }] : [])];
        if (host.instanceAbove(self, true)) raw._over.add('hyperlink');
      },
      /** A run in a style or a face of its own, and a list, kept as asked for (`_runs`, `_list`): both go when the words are written. */
      setRangeTextStyleIdAsync: async (start: number, end: number, id: string) => { const st = host.styles.find((x) => x.id === id); if (!st) throw new Error(`in setRangeTextStyleIdAsync: no style ${id}`); host.needFont(st.fontName, 'setRangeTextStyleIdAsync'); raw._run(start, end, { style: id }); },
      setRangeFontName: (start: number, end: number, f: Any) => { host.needFont(f, 'setRangeFontName'); raw._run(start, end, { font: f }); },
      /** Each stretch of the text in one font, as Figma cuts them. A whole text in two fonts has `figma.mixed` for its own. */
      _faces: () => {
        const end = String(own.characters ?? '').length, runs = (own._runs ?? []) as { start: number; end: number; style?: string; font?: Any }[], out: Any[] = [];
        const at = (i: number): Any => { const r = runs.filter((x) => x.start <= i && i < x.end).pop(); return r?.font ?? (r?.style && host.styles.find((s) => s.id === r.style)?.fontName) ?? own.fontName; };
        for (const i of [...new Set([0, ...runs.flatMap((r) => [r.start, r.end])])].sort((a, b) => a - b)) if (!i || i < end) { const f = at(i), was = out[out.length - 1]; if (was && faceKey(was.fontName) === faceKey(f)) continue; if (was) was.end = i; out.push({ fontName: f, start: i, end }); }
        return out;
      },
      _run: (start: number, end: number, of: Any) => { if (type !== 'TEXT' || start < 0 || end <= start || end > String(own.characters).length) throw new Error('in setRange: no such range'); host.writes++; own._runs = [...((own._runs ?? []) as Any[]), { start, end, ...of }]; if (host.instanceAbove(self, true)) raw._over.add('styledTextSegments'); },
      setRangeListOptions: (start: number, end: number, o: { type: string }) => { if (type !== 'TEXT' || start < 0 || end > String(own.characters).length) throw new Error('in setRangeListOptions: no such range'); host.writes++; own._list = o.type === 'NONE' ? undefined : o.type; if (host.instanceAbove(self, true)) raw._over.add('listOptions'); },
      getRangeTextDecoration: () => own.textDecoration ?? 'NONE',
      setRangeTextDecoration: (_s: number, _e: number, v: string) => { self.textDecoration = v; },
      get annotations() { return ((own._notes ?? []) as Any[]).map((n) => ({ ...n, ...(n.labelMarkdown ? { label: n.labelMarkdown.replace(/[*_#]/g, '') } : n.label ? { labelMarkdown: n.label } : {}) })); },
      set annotations(v: Any) {
        for (const n of v) { if (n.label && n.labelMarkdown) throw new Error('in set_annotations: Only one of label and labelMarkdown can be set'); if (host.badNote?.(n)) throw new Error('in set_annotations: Property "annotations" failed validation'); }
        own._notes = v.map((n: Any) => ({ ...n }));
        if (host.instanceAbove(self, true)) raw._over.add('annotations');
      },
      get reactions() { return (own._moves ?? []) as Any[]; },
      setReactionsAsync: async (v: Any[]) => { host.writes++; own._moves = v; if (host.instanceAbove(self, true)) raw._over.add('reactions'); },
      addDevResourceAsync: async (url: string, name?: string) => { if (host.dev.some((d) => d.nodeId === raw.id && d.url === url)) throw new Error('in addDevResourceAsync: the node has a dev resource with this url'); host.writes++; host.dev.push({ url, name: name ?? url, nodeId: raw.id }); },
      getDevResourcesAsync: async () => { host.devReads++; if (host.noDev) throw new Error('in getDevResourcesAsync: not here'); const ids = new Set([raw.id, ...host.quiet(() => raw.findAll(() => true)).map((n: Any) => n.id)]); return host.dev.filter((d) => ids.has(d.nodeId)); },
      getMainComponentAsync: async () => { if (host.wait) await host.wait('getMainComponentAsync'); return host.unreadable?.(raw.mainComponent) ? null : raw.mainComponent; },
      // The grid the old tables are drawn in: a cell's place, and nothing of its tracks' widths.
      appendChildAt: (c: Any, r: number, col: number) => { raw.appendChild(c); c.gridRowAnchorIndex = r; c.gridColumnAnchorIndex = col; },
      setGridChildPosition: (r: number, col: number) => { host.writes++; own.gridRowAnchorIndex = r; own.gridColumnAnchorIndex = col; },
      addComponentProperty: (name: string, t: string, v: unknown) => {
        if (type !== 'COMPONENT' && type !== 'COMPONENT_SET') throw new Error('in addComponentProperty: not a component');
        const id = `${name}#${++host.seq}:0`;
        raw.componentPropertyDefinitions = { ...(raw.componentPropertyDefinitions ?? {}), [id]: { type: t, defaultValue: v } };
        return id;
      },
      createInstance: () => {
        if (type !== 'COMPONENT') throw new Error('in createInstance: not a component');
        if (--host.failInstance < 0) throw new Error('in createInstance: the host refused');
        host.writes++;
        const copy = (n: Any, top: boolean): Any => {
          const c = host.node(top ? 'INSTANCE' : n.type);
          c._from(n);
          // An instance in the component keeps what it is one of, and its own properties.
          if (!top && n.type === 'INSTANCE') c._asInstance(n.mainComponent, n.componentProperties);
          for (const k of n._kids) { const kc = copy(k, false); c._kids.push(kc); kc._setParent(c); }
          return c;
        };
        const inst = host.quiet(() => copy(self, true));
        const defs = (raw.parent?.type === 'COMPONENT_SET' ? raw.parent : raw).componentPropertyDefinitions ?? {};
        inst._asInstance(self, Object.fromEntries(Object.entries(host.lateProps ? {} : defs).map(([k, d]: Any) => [k, { type: d.type, value: d.defaultValue }])));
        host.current?._kids.push(inst);
        inst._setParent(host.current ?? null);
        return inst;
      },
      _from: (n: Any) => { Object.assign(own, n._own); modes = { ...n.explicitVariableModes }; },
      _asInstance: (main: Any, props: Any) => { raw.mainComponent = main; raw.componentProperties = props; },
      /** A copy beside the original, with what it holds and its shared plugin data, as Figma's `clone` keeps them. */
      clone: () => {
        const copy = (n: Any): Any => { const c = host.node(n.type); c._from(n); if (n.type === 'INSTANCE') c._asInstance(n.mainComponent, n.componentProperties); Object.assign(c._data, n._data); for (const k of n._kids) { const kc = copy(k); c._kids.push(kc); kc._setParent(c); } return c; };
        host.writes++;
        const c = copy(self);
        raw.parent?._kids.push(c); c._setParent(raw.parent);
        return c;
      },
      _retype: (k: string, v: unknown) => { if (raw.componentProperties?.[k]) raw.componentProperties = { ...raw.componentProperties, [k]: { ...raw.componentProperties[k], value: v } }; },
      detachInstance: () => { if (type !== 'INSTANCE') throw new Error('in detachInstance: not an instance'); raw.type = 'FRAME'; raw.mainComponent = null; raw.componentProperties = undefined; return self; },
      setProperties: (p: Record<string, unknown>) => {
        if (host.refuseShow && Object.values(p).includes(true)) throw new Error('in setProperties: the host refused');
        host.writes++;
        for (const k of Object.keys(p)) if (!raw.componentProperties?.[k]) throw new Error(`in setProperties: Could not find a component property with name: '${k}'`);
        const variant = Object.entries(p).filter(([k]) => raw.componentProperties[k].type === 'VARIANT');
        // An instance's own variant, in an instance around it: another of its set's, in its place (`plan-set.ts`).
        if (variant.length) { if (!own._variantOf) throw new Error('in setProperties: this host has no set for it'); host.quiet(() => (own._variantOf as Any)(self, Object.fromEntries([...Object.entries(raw.componentProperties as Any).filter(([, d]: Any) => d.type === 'VARIANT').map(([k, d]: Any) => [k, d.value]), ...variant]))); }
        host.quiet(() => { for (const n of [self, ...raw.findAll(() => true)]) {
          const ref = (n._own.componentPropertyReferences ?? {}) as Record<string, string>;
          if (ref.characters && ref.characters in p) { for (const r of n._faces()) host.needFont(r.fontName, 'setProperties'); n._own.characters = p[ref.characters]; for (const x of ['_links', '_runs', '_list']) delete n._own[x]; }
          if (ref.visible && ref.visible in p) n._own.visible = p[ref.visible];
          if (ref.mainComponent && ref.mainComponent in p) host.swapIn(n, String(p[ref.mainComponent]));
        } });
        // Read off a real `_Docs-row` before and after its words changed (#6881): Figma lists `height, width` and no property.
        if (type === 'INSTANCE') raw._sized();
        raw.componentProperties = Object.fromEntries(Object.entries(raw.componentProperties).map(([k, d]: Any) => [k, k in p ? { ...d, value: p[k] } : d]));
      },
    };
    const self: Any = new Proxy(raw, {
      get(t, k) {
        if (typeof k === 'string' && k[0] !== '_') host.reads++;
        if (typeof k === 'string' && raw.removed && !['id', 'removed', '_kids', '_kill'].includes(k)) throw new Error(`in get_${k}: The node with id "${raw.id}" does not exist`);
        if (k === 'fontName' && own._runs) { const f = raw._faces(); return f.length > 1 ? MIXED : f[0].fontName; }
        return k in t ? t[k] : (own as Any)[k];
      },
      set(t, k, v) {
        if (raw.removed) throw new Error(`in set_${String(k)}: The node with id "${raw.id}" does not exist`);
        host.writes++;
        if ((k === 'x' || k === 'y') && !Number.isFinite(v)) throw new Error(`in set_${k}: Expected number, received ${String(v)}`);
        if (k === 'characters') for (const r of raw._faces()) host.needFont(r.fontName, 'set_characters');
        if (k === 'fontName' ) host.needFont(v, 'set_fontName');
        if (/^layoutSizing/.test(String(k)) && v === 'FILL' && !['HORIZONTAL', 'VERTICAL', 'GRID'].includes(raw.parent?.layoutMode)) throw new Error('in set_layoutSizing: FILL can only be set on children of auto-layout frames');
        if (/^layoutSizing/.test(String(k)) && v === 'HUG' && type !== 'TEXT' && !['HORIZONTAL', 'VERTICAL', 'GRID'].includes(String(own.layoutMode))) throw new Error('in set_layoutSizing: HUG can only be set on auto-layout frames');
        if (k === 'annotations') { raw.annotations = v; return true; }
        // These two stand for a person's own hand in a test; the plugin's calls are setReactionsAsync and setRangeHyperlink.
        if (k === 'reactions') { own._moves = v; return true; }
        if (k === 'hyperlink') { if (type === 'TEXT') raw.setRangeHyperlink(0, Math.max(1, String(own.characters).length), v); return true; }
        if (k in t && !['parent'].includes(String(k))) throw new Error(`in set_${String(k)}: no setter for property`);
        // A plain value on a text lets its style go first, and takes the field off its variable.
        if (type === 'TEXT' && ['fontName', 'fontSize', 'lineHeight', 'letterSpacing'].includes(String(k))) {
          if (own.textStyleId) host.quiet(() => raw._dropStyle());
          const off = k === 'fontName' ? ['fontFamily', 'fontStyle', 'fontWeight'] : [String(k)];
          if (own.boundVariables) own.boundVariables = Object.fromEntries(Object.entries(own.boundVariables as object).filter(([f]) => !off.includes(f)));
        }
        (own as Any)[k] = v;
        if (k === 'fills' || k === 'strokes') raw._inked = { ...modes };
        if (k === 'characters') { delete own._links; delete own._runs; delete own._list; }
        if (k === 'fontName') delete own._runs;
        if (type === 'TEXT' && k === 'characters' && host.measure && own.textAutoResize === 'WIDTH_AND_HEIGHT') own.width = host.measure(own);
        if (type === 'TEXT' && k === 'textAutoResize' && v !== 'NONE') own.height = Math.round(Number(own.fontSize) * 1.5);
        // A word retyped in an instance is written into the property the layer is tied to, as Figma writes it, and is listed
        // nowhere: the copy lists `height, width`, as before it (#6881).
        const tied = k === 'characters' ? (own.componentPropertyReferences as Record<string, string> | undefined)?.characters : undefined;
        if (host.instanceAbove(self, true) && !tied) raw._over.add(String(k));
        if (tied) for (let p = raw.parent; p; p = p.parent) if (p.type === 'INSTANCE') { p._retype(tied, v); p._sized(); break; }
        return true;
      },
    });
    return self;
  }
  /** A variable's value where `n` sits: the nearest pinned mode of its collection, else the collection's default. */
  valueAt(n: Any, id: string, hop = 0): Any {
    const v = this.vars.find((x) => x.id === id), col = this.cols.find((c) => c.id === v?.variableCollectionId);
    if (!v || !col || hop > 12) return undefined;
    let mode = col.defaultModeId;
    for (let p = n; p; p = p.parent) { const m = p.explicitVariableModes?.[col.id]; if (m) { mode = m; break; } }
    const x = v.valuesByMode[mode] as Any;
    return x?.type === 'VARIABLE_ALIAS' ? this.valueAt(n, x.id, hop + 1) : x;
  }
  needFont(f: Any, where: string): void { if (!this.loaded.has(faceKey(f))) throw new Error(`in ${where}: Cannot write to node with unloaded font "${f?.family} ${f?.style}"`); }
  instanceAbove(n: Any, self: boolean): boolean { for (let p = self ? n : n?.parent; p; p = p.parent) if (p.type === 'INSTANCE') return true; return false; }
  /** Another component's layers in an instance, as an instance swap puts them there: it takes the new one's look and size. */
  swapIn(n: Any, id: string): void {
    const main = this.pages.flatMap((p) => p.findAll((x: Any) => x.type === 'COMPONENT' && x.id === id))[0];
    if (!main) throw new Error(`in setProperties: no component ${id}`);
    const from = main.createInstance(), { name, visible, componentPropertyReferences } = n._own;
    const at = from.parent._kids.indexOf(from); from.parent._kids.splice(at, 1);
    Object.assign(n._own, from._own, { name, visible, componentPropertyReferences });
    n._kids.length = 0;
    for (const k of from._kids) { n._kids.push(k); k._setParent(n); }
    n._asInstance(main, from.componentProperties);
  }
  /** The page new nodes land on, as Figma's current page. */
  current: Any = null;
  page(name: string): Any { const p = this.node('PAGE'); p.name = name; this.pages.push(p); this.current ??= p; return p; }
  private fresh(type: string): Any { this.writes++; const n = this.node(type); if (this.current) { this.current._kids.push(n); n._setParent(this.current); } return n; }

  /** The slice of `figma` the parts and the sheets use. */
  get api(): Any {
    const host = this;
    return {
      root: { get children() { return host.pages; }, findAllWithCriteria: (c: { types: string[] }) => host.pages.flatMap((p) => p.findAllWithCriteria(c)) },
      loadAllPagesAsync: async () => undefined,
      mixed: MIXED,
      loadFontAsync: async (f: Any) => { if (host.wait) await host.wait('loadFontAsync'); if (host.refuse.has(faceKey(f))) throw new Error('no font'); host.loaded.add(faceKey(f)); },
      /** One path, as Figma's importer builds it: a frame as big as the drawing, and the shape in it. */
      createNodeFromSvg: (svg: string) => {
        if (host.refuseSvg) throw new Error('in createNodeFromSvg: refused');
        const f = host.fresh('FRAME'), v = host.node('VECTOR'), at = (k: string): number => Number(new RegExp(`${k}="([0-9.]+)"`).exec(svg)?.[1]);
        Object.assign(f._own, { width: at('width'), height: at('height') }); Object.assign(v._own, { name: 'Vector', svg, width: at('width'), height: at('height'), x: 0, y: 0 });
        const into = host.svgGroup ? host.node('GROUP') : f;
        if (into !== f) { f._kids.push(into); into._setParent(f); }
        into._kids.push(v); v._setParent(into);
        return f;
      },
      createFrame: () => host.fresh('FRAME'), createText: () => host.fresh('TEXT'), createComponent: () => host.fresh('COMPONENT'),
      combineAsVariants: (ns: Any[], parent: Any) => { const s = host.fresh('COMPONENT_SET'); for (const n of ns) s.appendChild(n); parent.appendChild(s); return s; },
      getLocalTextStylesAsync: async () => host.styles,
      getLocalEffectStylesAsync: async () => host.effects, getLocalPaintStylesAsync: async () => host.paints, getLocalGridStylesAsync: async () => host.grids, getLocalCustomAnimationStylesAsync: async () => host.animations,
      variables: {
        getLocalVariableCollectionsAsync: async () => host.cols,
        getLocalVariablesAsync: async (t?: string) => host.vars.filter((v) => !t || v.resolvedType === t),
        setBoundVariableForPaint: (paint: object, field: string, v: { id: string }) => ({ ...paint, boundVariables: { [field]: { type: 'VARIABLE_ALIAS', id: v.id } } }),
      },
    };
  }
}

/** One brand's committed Figma emission as a file holds it: its palette, its color roles in `modes`, its radii and its text
 *  styles. `readJson` reads `<brand>/<file>` under `packages/engine/out/figma`. */
export const brandFile = (readJson: (file: string) => Any, modes: readonly string[] = ['light', 'dark', 'hc-light', 'hc-dark']): DocsHost => {
  const col = (id: string, ms: readonly string[]): DocsCol => ({ id: `VariableCollectionId:${id}`, name: id, modes: ms.map((name, i) => ({ modeId: `${id}:${i}`, name })), defaultModeId: `${id}:0` });
  const cols = [col('core', ['Default']), col('color', modes), col('radius', ['Default'])];
  const vars: DocsVar[] = [], ids = new Map<string, string>();
  const add = (c: DocsCol, i: number, v: Any, valuesByMode: Record<string, unknown>): void => { const id = `VariableID:${c.name}:${i}`; ids.set(v.name, id); vars.push({ id, name: v.name, variableCollectionId: c.id, resolvedType: v.resolvedType, description: v.description, valuesByMode, scopes: v.scopes }); };
  // A see-through tint names the solid step it starts from, so its own value is what a file paints.
  const val = (v: Any): unknown => (v.alias && !(v.value?.a < 1) && ids.has(v.alias.name) ? { type: 'VARIABLE_ALIAS', id: ids.get(v.alias.name) } : v.value);
  (readJson('core.palette.json').variables as Any[]).forEach((v, i) => add(cols[0], i, v, { 'core:0': v.value }));
  const files = modes.map((m) => new Map((readJson(`color.${m}.json`).variables as Any[]).map((v) => [v.name, v])));
  [...files[0].values()].forEach((v, i) => add(cols[1], i, v, Object.fromEntries(files.map((f, m) => [`color:${m}`, val(f.get(v.name))]))));
  (readJson('radius.json').variables as Any[]).forEach((v, i) => add(cols[2], i, v, { 'radius:0': v.value }));
  // A text style's values, each read through the variable it names: its family and face from the fonts, its size on desktop.
  const named = new Map<string, unknown>(['core.font.json', 'type-sets.desktop.json'].flatMap((f) => (readJson(f).variables as Any[]).map((v): [string, unknown] => [v.name, v.value])));
  const styles = (readJson('text-styles.json').styles as Any[]).map((s, i): DocsStyle => {
    const of = (k: string): Any => (s.properties[k].bound ? named.get(s.properties[k].variable) : s.properties[k].value);
    return { id: `S:text${i}`, name: s.name, description: s.description, fontName: { family: String(of('fontFamily')), style: String(of('fontStyle')) }, fontSize: Number(of('fontSize')), lineHeight: of('lineHeight'), letterSpacing: of('letterSpacing'), boundVariables: {} };
  });
  return new DocsHost(cols, vars, styles);
};

/** `brandFile` with everything else the style guides draw: sizes, fonts, breakpoints and every kind of style, each bound to
 *  its variable as Apply Theme binds it. `script.latin` and `script.arabic` are read where `readJson` has them (#5818). */
export const wholeFile = (readJson: (file: string) => Any, modes?: readonly string[]): DocsHost => {
  const host = brandFile(readJson, modes), has = (f: string): Any => { try { return readJson(f); } catch { return null; } };
  const ids = new Map(host.vars.map((v) => [v.name, v.id]));
  const add = (name: string, files: readonly [string, Any][]): void => {
    if (!files.length) return;
    let col = host.cols.find((c) => c.name === name);
    if (!col) host.cols.push(col = { id: `VariableCollectionId:${name}`, name, modes: files.map(([mode], i) => ({ modeId: `${name}:${i}`, name: mode })), defaultModeId: `${name}:0` });
    const byMode = files.map(([, f]) => new Map((f.variables as Any[]).map((v) => [v.name, v])));
    for (const v of files[0][1].variables as Any[]) {
      const id = `VariableID:${v.name}`;
      ids.set(v.name, id);
      host.vars.push({ id, name: v.name, variableCollectionId: col.id, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes, ...(v.hiddenFromPublishing ? { hiddenFromPublishing: true } : {}),
        valuesByMode: Object.fromEntries(byMode.map((m, i) => [`${name}:${i}`, m.get(v.name)])) } as DocsVar);
    }
  };
  for (const f of ['core.dimension', 'core.font', 'opacity', 'border-width', 'space', 'size', 'text-spacing', 'icon', 'focus', 'control', 'motion']) { const j = has(`${f}.json`); if (j) add(j.$collection, [['Default', j]]); }
  add('type-sets', ['desktop', 'mobile'].flatMap((m): [string, Any][] => { const j = has(`type-sets.${m}.json`); return j ? [[m, j]] : []; }));
  add('script', ['latin', 'arabic'].flatMap((m): [string, Any][] => { const j = has(`script.${m}.json`); return j ? [[m, j]] : []; }));
  add('layout', ['xs', 'sm', 'md', 'lg', 'xl', '2xl'].flatMap((m): [string, Any][] => { const j = has(`layout.${m}.json`); return j ? [[m, j]] : []; }));
  // Every id is known now, so each value that names a variable aliases it.
  const alias = (v: Any): unknown => (v?.alias && ids.has(v.alias.name) ? { type: 'VARIABLE_ALIAS', id: ids.get(v.alias.name) } : v?.value);
  for (const v of host.vars) for (const [m, x] of Object.entries(v.valuesByMode)) if (x && typeof x === 'object' && 'resolvedType' in x) v.valuesByMode[m] = alias(x);
  for (const [i, s] of (readJson('text-styles.json').styles as Any[]).entries()) host.styles[i].boundVariables = Object.fromEntries(Object.entries(s.properties as Record<string, Any>).flatMap(([k, p]) => (p.bound ? [[k, { type: 'VARIABLE_ALIAS', id: ids.get(p.variable) }]] : [])));
  // A size or a line height bound to a layer of its own (`script`) resolves through it.
  const read = (id: string | undefined, hop = 0): Any => { const v = host.vars.find((x) => x.id === id), raw = v && (Object.values(v.valuesByMode)[0] as Any); return raw?.type === 'VARIABLE_ALIAS' && hop < 9 ? read(raw.id, hop + 1) : raw; };
  for (const s of host.styles) {
    const b = s.boundVariables as Record<string, { id: string }>, of = (k: string, was: Any): Any => (b[k] ? read(b[k].id) : was), px = (k: string, was: Any): Any => (b[k] ? { unit: 'PIXELS', value: read(b[k].id) } : was);
    Object.assign(s, { fontName: { family: of('fontFamily', s.fontName.family), style: of('fontStyle', s.fontName.style) }, fontSize: of('fontSize', s.fontSize), lineHeight: px('lineHeight', s.lineHeight), letterSpacing: px('letterSpacing', s.letterSpacing) });
  }
  const styles = (f: string): Any[] => (has(f)?.styles ?? []).map((s: Any, i: number) => ({ id: `S:${f}:${i}`, ...s }));
  host.effects = styles('shadow-styles.json');
  host.paints = styles('gradient-styles.json').map((s) => ({ ...s, paints: [{ type: s.paintType, gradientStops: s.stops.map((st: Any) => ({ position: st.position, color: st.color, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: ids.get(st.alias) } } })) }] }));
  host.grids = styles('grid-styles.json');
  return host;
};
/** The animation styles Apply Theme writes for a brand, as a file lists them. */
export const animationsOf = (theme: Parameters<typeof buildAnimationStylesPlan>[0]): Any[] => buildAnimationStylesPlan(theme).styles.map((s, i) => ({ id: `S:animation:${i}`, name: s.name, description: s.description,
  animationEntries: s.entries.map((e) => ({ name: '', styleId: e.kind === 'opacity' ? 'Opacity' : e.kind === 'scale' ? 'Scale' : 'Position' })) }));
/** A brand's fonts and text styles emitted anew, by file: how a file reads with Arabic on, which no committed brand has. */
export const arabicFiles = (theme: Parameters<typeof buildFigmaFont>[0]): Record<string, Any> => Object.fromEntries([
  ...[...buildFigmaFont(theme).filter((f) => f.$collection === 'core')].map((f) => ['core.font.json', f]), ...buildFigmaFontFluid(theme).map((f) => [`type-sets.${f.$mode}.json`, f]),
  ...buildFigmaScript(theme).map((f) => [`script.${f.$mode}.json`, f]), ['text-styles.json', buildFigmaTextStyles(theme)]]);
/** A file as Apply Theme leaves it, which is how a second brand's layer comes to be there: its variables and text styles. */
export const themedFile = async (brand: Parameters<typeof themePlans>[0]): Promise<DocsHost> => {
  const f = new FileShim(), p = themePlans(brand);
  (f as Any).faces = [...p.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(p.brandPlan, p.textPlan)];
  await runApplyTheme(brand, f as Any);
  const vars = f.vars.map((v: Any) => ({ id: v.id, name: v.name, variableCollectionId: v.variableCollectionId, resolvedType: v.resolvedType, description: v.description, scopes: v.scopes, valuesByMode: { ...v.valuesByMode }, hiddenFromPublishing: v.hiddenFromPublishing }));
  return new DocsHost(f.collections.map((c: Any) => ({ id: c.id, name: c.name, modes: c.modes.map((m: Any) => ({ modeId: m.modeId, name: m.name })), defaultModeId: c.modes[0].modeId })), vars, f.styles.text);
};

/**
 * STAND-IN BUTTON, BADGE AND DIVIDER SETS, for the Overview sheet's tests and pictures (#4488): sets named and shaped as
 * the built ones are (their variant names, a `label` text property, the stamp that marks them Prism3's), drawn with a few
 * bound layers. They are not the components: the executor's own output needs a richer host than this.
 */
export const standInComponents = (host: DocsHost, page: Any): Record<string, Any> => {
  const api = host.api;
  const paint = (role: string): Any[] => {
    const v = host.vars.find((x) => x.name.endsWith(`/${role}`));
    return v ? [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.5, g: 0.5, b: 0.5 }, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } } }] : [];
  };
  host.loaded.add('Inter|Semi Bold');
  const made: Record<string, Any> = {};
  const set = (name: string, members: readonly { name: string; build(c: Any): Any }[], label?: string): void => {
    const nodes = members.map((m) => {
      const c = api.createComponent();
      c.name = m.name; c.layoutMode = 'HORIZONTAL'; c.primaryAxisAlignItems = 'CENTER'; c.counterAxisAlignItems = 'CENTER';
      c.fills = [];
      m.build(c);
      c.setSharedPluginData('prism3', 'memberStamp', '1.0.0|0123456789abcdef|1');
      return c;
    });
    const s = api.combineAsVariants(nodes, page);
    s.name = name;
    if (label !== undefined) {
      const id = s.addComponentProperty('label', 'TEXT', label);
      for (const c of nodes) for (const t of c.findAll((n: Any) => n.type === 'TEXT')) t.componentPropertyReferences = { characters: id };
    }
    made[name] = s;
  };
  const text = (c: Any, words: string, role: string): void => {
    const t = api.createText();
    t.name = 'Label'; t.fontName = { family: 'Inter', style: 'Semi Bold' }; t.fontSize = 14; t.characters = words; t.fills = paint(role);
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
    c.appendChild(t);
    t.layoutSizingHorizontal = 'HUG'; t.layoutSizingVertical = 'HUG';
  };
  const hug = (c: Any, x: number, y: number): void => {
    c.paddingLeft = x; c.paddingRight = x; c.paddingTop = y; c.paddingBottom = y;
    c.layoutSizingHorizontal = 'HUG'; c.layoutSizingVertical = 'HUG';
  };
  set('button', ['default', 'inverse'].flatMap((surface) => ['filled', 'outline'].map((appearance) => ({
    name: `appearance=${appearance}, size=medium, surface=${surface}, state=rest`,
    build: (c: Any) => {
      const p = surface === 'inverse' ? 'inverse/interactive/primary' : 'interactive/primary';
      text(c, 'Button', `color/${p}/${appearance === 'filled' ? 'on-fill' : 'text/rest'}`);
      if (appearance === 'filled') c.fills = paint(`color/${p}/fill/rest`); else { c.strokes = paint(`color/${p}/border/rest`); c.strokeWeight = 1; }
      c.cornerRadius = 8;
      hug(c, 16, 12);
    },
  }))), 'Button');
  set('badge', [{ name: 'type=status, style=contained', build: (c) => { text(c, 'Status', 'color/text/brand'); c.fills = paint('color/foreground/brand-subtle'); c.cornerRadius = 4; hug(c, 8, 3); } }], 'Status');
  set('divider', [{ name: 'orientation=horizontal, inset=none', build: (c) => { c.resize(376, 1); c.fills = paint('color/border/secondary'); } }]);
  return made;
};
