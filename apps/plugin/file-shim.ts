/**
 * The in-memory FILE MODEL — one Figma file's variables, its four style kinds, its fonts and its shared plugin
 * data — shared by every offline suite that runs the plugin's Apply Theme against a host.
 *
 * MOVED HERE, UNCHANGED, from `test-mcp-paste.ts`, which is still its principal consumer (the same move
 * `component-shim.ts` made for #874, for the same reason). `test-export-parity.ts` (#2351 gap 2) runs the
 * plugin's Apply Theme into this model and exports what it holds; a second file model would be a second mental
 * model of Figma, two places for a permissive stub to let the same defect pass. So a quirk added here for one
 * suite is a quirk the other inherits, which is the point.
 *
 * Nothing here imports the executor, and nothing imports a suite: the shim is a HOST.
 */
import { deadOnRemove } from './removal-shim';

export type VarType = 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN' | 'TIMING' | 'EASING';
/** An effect as Figma holds it: a drop shadow written without `showShadowBehindNode` reads back `true`, seen in real Figma (#6849).
 *  Its typings say `false`. */
const asFigmaHolds = (e: any): any => (e.type === 'DROP_SHADOW' && e.showShadowBehindNode === undefined ? { ...e, showShadowBehindNode: true } : e);

export type FileShimOpts = { refuseSharedData?: boolean };

/**
 * One Figma file: variables, the four style kinds, fonts, and shared plugin data on the root and on each
 * collection. What it models, it models because an executor depends on it:
 *   · `setValueForMode` enforces the variable's type (the #506 throw);
 *   · `createVariable` REFUSES a collection object it did not mint — the host validates that argument, and
 *     the ledger wrapper's `unwrap` exists for exactly this; a shim that accepted anything would let a
 *     wrapper reach the host and pass;
 *   · shared plugin data can be REFUSED (`refuseSharedData`), which is the ledger fallback's whole premise;
 *   · a font-family write re-resolves the text styles bound to it and throws on a face this RUN has not
 *     loaded (#680) — with `runScript` starting every script as a fresh run, which is what `use_figma` is;
 *   · a text style's line height or letter spacing linked to a variable reads as PIXELS, whatever was written before the link
 *     (measured in #1356, `docs/10-figma-materialization.md` §5 5b; #6905);
 *   · TIMING and EASING (#2412) hold what the live host held in spike #2403, and refuse what it refused: a
 *     `scopes` write throws on both ("Cannot set scopes on this variable type"); TIMING takes a number only;
 *     EASING takes a cubic bezier `{x1,y1,x2,y2}` or a spring with `bounce` and no other key; and an alias
 *     touching either type must land on the same type (TIMING → FLOAT is refused);
 *   · a REMOVED style, variable or collection is DEAD (#1790, `removal-shim.ts`): any read or write of it
 *     but `id` and `removed` throws the host's error, so a second `remove()` throws too, and removing a
 *     collection kills its variables — including the objects an executor fetched before the removal.
 */
export class FileShim {
  collections: any[] = [];
  vars: any[] = [];
  styles: Record<'effect' | 'paint' | 'grid' | 'text', any[]> = { effect: [], paint: [], grid: [], text: [] };
  /** Each style's consumers by style id, or the error Figma answers with. */
  styleConsumers = new Map<string, { node: { name: string }; fields: string[] }[] | Error>();
  private seq = 0;
  private minted = new WeakSet<object>();
  private rootData = new Map<string, string>();
  /** #3208: every host call made so far — a method called on the file, a collection, a variable or a style, or a property
   *  of one written. A test reads it at each hand-back to count the calls a write makes between two. */
  calls = 0;
  private use = (): void => { this.calls++; };
  constructor(private opts: FileShimOpts = {}) {
    // The file's own methods count as calls too; a method the file calls on itself (`style` from `createTextStyle`) not.
    let inside = 0;
    for (const k of Object.getOwnPropertyNames(FileShim.prototype)) {
      const d = Object.getOwnPropertyDescriptor(FileShim.prototype, k)!;
      if (['constructor', 'id', 'shared', 'style', 'rootRecord', 'otherWindow'].includes(k) || typeof d.value !== 'function') continue;
      const f = d.value as (...a: unknown[]) => unknown;
      Object.defineProperty(this, k, { configurable: true, writable: true, value: (...a: unknown[]) => {
        if (!inside) this.calls++;
        inside++;
        try { return f.apply(this, a); } finally { inside--; }
      } });
    }
  }
  private id(p: string): string { return `${p}:${++this.seq}`; }
  private shared(store: Map<string, string>) {
    const refuse = this.opts.refuseSharedData;
    return {
      getSharedPluginData: (ns: string, k: string): string => { this.calls++; if (refuse) throw new Error('not implemented'); return store.get(`${ns}/${k}`) ?? ''; },
      setSharedPluginData: (ns: string, k: string, v: string): void => {
        this.calls++;
        if (refuse) throw new Error('not implemented');
        if (v === '') store.delete(`${ns}/${k}`); else store.set(`${ns}/${k}`, v);
      },
    };
  }
  get root() { return this.shared(this.rootData); }
  rootRecord(): Record<string, string> { return Object.fromEntries(this.rootData); }
  get variables(): any { return this; }
  /**
   * #6009: THE SAME FILE IN ANOTHER WINDOW, as step 2 of its live check went: the variables that window writes are in this
   * one, and what it writes on the root (the saved brand, its print and its record) is not. Figma documents no order
   * between the two, and no promise that the second arrives. `deliver` is the root's data arriving here after all.
   */
  otherWindow(): { host: any; deliver(): void } {
    const theirs = new Map(this.rootData);
    const root = this.shared(theirs);
    const host = new Proxy({}, { get: (_, k) => { if (k === 'root') return root; const v = Reflect.get(this, k, this); return typeof v === 'function' ? v.bind(this) : v; } });
    return { host, deliver: () => { this.rootData.clear(); for (const [k, v] of theirs) this.rootData.set(k, v); } };
  }

  async getLocalVariableCollectionsAsync(): Promise<any[]> { return [...this.collections]; }
  async getLocalVariablesAsync(type?: string): Promise<any[]> { return type ? this.vars.filter((v) => v.resolvedType === type) : [...this.vars]; }
  createVariableCollection(name: string): any {
    const shim = this;
    const data = new Map<string, string>();
    const c: any = deadOnRemove({
      id: this.id('VariableCollectionId'), name, modes: [{ modeId: this.id('mode'), name: 'Mode 1' }], data,
      renameMode(modeId: string, n: string) { const m = this.modes.find((x: any) => x.modeId === modeId); if (!m) throw new Error('no mode'); m.name = n; },
      addMode(n: string) { const modeId = shim.id('mode'); this.modes.push({ modeId, name: n }); return modeId; },
      removeMode(modeId: string) { this.modes = this.modes.filter((m: any) => m.modeId !== modeId); },
      // The cascade: the host removes a collection's variables with it, and a variable object an executor
      // read before the removal is then as dead as the collection.
      remove() {
        c.removed = true;
        for (const v of shim.vars) if (v.variableCollectionId === c.id) v.removed = true;
        shim.collections = shim.collections.filter((x) => x !== c);
        shim.vars = shim.vars.filter((v) => !v.removed);
      },
      ...this.shared(data),
    }, 'variable collection', this.use);
    this.minted.add(c);
    this.collections.push(c);
    return c;
  }
  createVariable(name: string, collection: any, resolvedType: VarType): any {
    if (!this.minted.has(collection)) throw new Error('in createVariable: Expected a VariableCollection node');
    const shim = this;
    const motion = resolvedType === 'TIMING' || resolvedType === 'EASING';
    let scopes: string[] = ['ALL_SCOPES'];
    const codeSyntax: Record<string, string> = {};
    const v: any = deadOnRemove({
      id: this.id('VariableID'), name, variableCollectionId: collection.id, resolvedType, description: '',
      get scopes(): string[] { return scopes; },
      set scopes(next: string[]) {
        if (motion) throw new Error('in set_scopes: Cannot set scopes on this variable type');
        scopes = next;
      },
      hiddenFromPublishing: false, valuesByMode: {} as Record<string, unknown>,
      // #4667: the host's `codeSyntax` is READONLY, written only through `setVariableCodeSyntax`, which takes one of the
      // three platforms the typings name. The getter hands out a copy, so a write to the object itself changes nothing,
      // and an assignment to the property throws, as the host's does.
      get codeSyntax(): Record<string, string> { return { ...codeSyntax }; },
      setVariableCodeSyntax(platform: string, value: unknown) {
        if (!['WEB', 'ANDROID', 'iOS'].includes(platform)) throw new Error(`in setVariableCodeSyntax: Invalid platform "${platform}"`);
        if (typeof value !== 'string') throw new Error('in setVariableCodeSyntax: Expected a string');
        codeSyntax[platform] = value;
      },
      setValueForMode(modeId: string, value: any) {
        const alias = value && typeof value === 'object' && value.type === 'VARIABLE_ALIAS';
        if (alias) {
          const target = shim.vars.find((x) => x.id === value.id);
          const tt = target?.resolvedType;
          if ((motion || tt === 'TIMING' || tt === 'EASING') && tt !== this.resolvedType) {
            throw new Error(`in setValueForMode: Mismatched variable resolved type (${this.resolvedType}) and alias type (${tt})`);
          }
        }
        if (!alias && this.resolvedType === 'EASING') {
          const keys = (o: unknown): string[] => (o && typeof o === 'object' ? Object.keys(o) : []);
          const ok = value && typeof value === 'object' && (
            (value.type === 'CUSTOM_CUBIC_BEZIER' && ['x1', 'y1', 'x2', 'y2'].every((k) => typeof value.easingFunctionCubicBezier?.[k] === 'number'))
            || (value.type === 'CUSTOM_SPRING' && typeof value.easingFunctionSpring?.bounce === 'number'));
          const extra = keys(value.easingFunctionSpring).filter((k) => k !== 'bounce');
          if (!ok || extra.length) throw new Error(`in setValueForMode: Invalid easing value${extra.length ? ` — Unrecognized key(s) in object: ${extra.join(', ')}` : ''}`);
          this.valuesByMode[modeId] = value;
          return;
        }
        const t = typeof value === 'number' ? (this.resolvedType === 'TIMING' ? 'TIMING' : 'FLOAT') : typeof value === 'string' ? 'STRING' : typeof value === 'boolean' ? 'BOOLEAN' : 'COLOR';
        if (!alias && t !== this.resolvedType) throw new Error(`in setValueForMode: Mismatched variable resolved type (${this.resolvedType}) and value type (${t})`);
        // #680: writing a family a text style is bound to makes the host re-resolve that style, and a face
        // not loaded IN THIS RUN throws. This is why every paste step preloads fonts: a `use_figma` call is
        // a fresh run (`runScript` clears `loaded`), so a face loaded by an earlier script does not count.
        // The style is re-resolved IN THE MODE WRITTEN (#5204 × #5385): #5376's refusal came from a write to a custom mode,
        // so the host resolves the style there, by that mode's value of its bound cut variable (`fontStyle`), a literal;
        // the baked `fontName.style` (the default mode's) stands in where the cut is unbound or aliases in that mode.
        //   #5378: and through an alias. A style bound to a row that aliases this variable in any mode (a `brand` twin,
        //   #4472) resolves through it, so the write re-resolves that style too. Through an alias, only a face the host
        //   HAS is refused unloaded: one it lacks no preload can load, and Apply Theme reports it as a font gap and writes
        //   the theme anyway (`brandFontGaps`), which `test-prune-hold.ts` and `test-agent-bridge.ts` hold.
        if (!alias && t === 'STRING') {
          const reaches = (id: string | undefined, seen = new Set<string>()): boolean => {
            if (!id || seen.has(id)) return false;
            if (id === this.id) return true;
            seen.add(id);
            const from = shim.vars.find((x) => x.id === id);
            return Object.values(from?.valuesByMode ?? {}).some((x: any) => x?.type === 'VARIABLE_ALIAS' && reaches(x.id, seen));
          };
          for (const st of shim.styles.text) {
            const direct = st.boundVariables.fontFamily?.id === this.id;
            if (!direct && !reaches(st.boundVariables.fontFamily?.id)) continue;
            const cutVar = shim.vars.find((x: any) => x.id === (st.boundVariables.fontStyle as { id?: string } | undefined)?.id);
            const inMode = cutVar?.valuesByMode?.[modeId];
            const cut = typeof inMode === 'string' ? inMode : st.fontName.style;
            const face = `${value}|${cut}`;
            if (!direct && !shim.faces.some((x) => x.family === value && x.style === cut)) continue;
            if (!shim.loaded.has(face)) throw new Error(`in setValueForMode: Cannot write to node with unloaded font "${value} ${cut}"`);
          }
        }
        // #6937: and a LAYER that follows a family variable, in a cut of its own (`layers`). The value is in place while it is
        // re-resolved, and goes back where the face is not loaded, so a refused write leaves the variable as it was.
        const had = this.valuesByMode[modeId], held = modeId in this.valuesByMode;
        this.valuesByMode[modeId] = value;
        for (const l of shim.layers) {
          if (!shim.follows(l.familyVar, this)) continue;
          const family = shim.resolved({ type: 'VARIABLE_ALIAS', id: l.familyVar });
          if (shim.loaded.has(`${family}|${l.style}`)) continue;
          if (held) this.valuesByMode[modeId] = had; else delete this.valuesByMode[modeId];
          shim.layerRefusals++;
          throw new Error(`in setValueForMode: unloaded font "${family} ${l.style}". Please call figma.loadFontAsync({ family: "${family}", style: "${l.style}" }) and await the returned promise first.`);
        }
      },
      remove() { v.removed = true; shim.vars = shim.vars.filter((x) => x !== v); },
    }, 'variable', this.use);
    this.vars.push(v);
    return v;
  }
  createVariableAlias(target: any) { return { type: 'VARIABLE_ALIAS', id: target.id }; }
  // Figma returns a bound COPY of the effect (#2869, the `glass` blur radius); the alias carries the id, as Figma's does. The desktop
  // app's copy has a spread of 0, whichever field is linked (#6923); its connector's keeps it (`keepsSpread`).
  keepsSpread = false;
  setBoundVariableForEffect(effect: any, field: string, target: any): any { return { ...effect, ...(!this.keepsSpread && 'spread' in effect ? { spread: 0 } : {}), boundVariables: { ...(effect.boundVariables ?? {}), [field]: { type: 'VARIABLE_ALIAS', id: target.id } } }; }

  async getLocalEffectStylesAsync() { return [...this.styles.effect]; }
  async getLocalPaintStylesAsync() { return [...this.styles.paint]; }
  async getLocalGridStylesAsync() { return [...this.styles.grid]; }
  async getLocalTextStylesAsync() { return [...this.styles.text]; }
  /** #6937: text layers set by hand, each following a family variable (its id) in a cut of its own. None by default. */
  layers: { familyVar: string; style: string }[] = [];
  layerRefusals = 0;
  /** Whether the variable `id` is `v` or links to it, in any mode. */
  private follows(id: string, v: any, seen = new Set<string>()): boolean {
    if (id === v.id) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    const from = this.vars.find((x: any) => x.id === id);
    return Object.values(from?.valuesByMode ?? {}).some((x: any) => x?.type === 'VARIABLE_ALIAS' && this.follows(x.id, v, seen));
  }
  /** What a value comes to through its links, each read in its collection's first mode, as Figma reads one for a style. */
  private resolved(x: any): any { const v = x?.type === 'VARIABLE_ALIAS' && this.vars.find((y: any) => y.id === x.id); return v ? this.resolved(v.valuesByMode[this.collections.find((c: any) => c.id === v.variableCollectionId).modes[0].modeId]) : x; }
  private style(kind: 'effect' | 'paint' | 'grid' | 'text'): any {
    const shim = this;
    const s: any = deadOnRemove({
      id: this.id(`S:${kind}`), name: '', description: '', boundVariables: {} as Record<string, unknown>,
      ...(kind === 'text' ? { fontName: { family: 'Inter', style: 'Regular' }, fontSize: 12 } : {}),
      setBoundVariable(field: string, v: any) { if (v) this.boundVariables[field] = { type: 'VARIABLE_ALIAS', id: v.id }; else delete this.boundVariables[field]; },
      remove() { s.removed = true; shim.styles[kind] = shim.styles[kind].filter((x) => x !== s); },
      /** #6010: the layers using it, which a suite sets in `styleConsumers`; none by default. */
      async getStyleConsumersAsync() { const c = shim.styleConsumers.get(this.id) ?? []; if (c instanceof Error) throw c; return c; },
    }, 'style', this.use);
    if (kind === 'effect') {
      let held: any[] = [];
      Object.defineProperty(s, 'effects', { enumerable: true, configurable: true, get: () => held, set: (list: any[]) => { held = list.map(asFigmaHolds); } });
    }
    if (kind === 'text') for (const f of ['lineHeight', 'letterSpacing'] as const) {
      let held: any;
      Object.defineProperty(s, f, { enumerable: true, configurable: true, set: (x: any) => { held = x; }, get: () => { const link: any = s.boundVariables[f]; return link ? { unit: 'PIXELS', value: this.resolved(link) } : held; } });
    }
    this.styles[kind].push(s);
    return s;
  }
  createEffectStyle() { return this.style('effect'); }
  createPaintStyle() { return this.style('paint'); }
  createGridStyle() { return this.style('grid'); }
  createTextStyle() { return this.style('text'); }
  loaded = new Set<string>();
  faces: { family: string; style: string }[] = [];
  async loadFontAsync(f: { family: string; style: string }) {
    if (!this.faces.some((x) => x.family === f.family && x.style === f.style)) throw new Error(`The font "${f.family} ${f.style}" could not be loaded`);
    this.loaded.add(`${f.family}|${f.style}`);
  }
  async listAvailableFontsAsync() { return this.faces.map((fontName) => ({ fontName })); }
}

/* ── #3147 Phase 2a: NODES, with a WRITE LOG ───────────────────────────────────────────────────────────────────────── */

/** One node as a test describes it. `unreadable: true` makes every read but `id` throw, as a slot sublayer did on the
 *  Mac mini's bridge. `png` is what `exportAsync` returns; `publish` is what `getPublishStatusAsync` answers. */
export type NodeSpec = {
  id: string; type: string; name: string; children?: NodeSpec[];
  width?: number; height?: number; locked?: boolean; key?: string; remote?: boolean;
  /** An INSTANCE's main component, by its spec id. */
  main?: string;
  publish?: 'UNPUBLISHED' | 'CURRENT' | 'CHANGED';
  /** #5556: shared plugin data the node holds, by `<namespace>/<key>`. */
  data?: Record<string, string>;
  /** #5556: `getInstancesAsync` throws for this component, as a host that cannot list them does. */
  noInstances?: true;
  /** #5556: a PAGE whose `loadAsync` throws, as one the host can't load does. */
  noLoad?: true;
  unreadable?: true;
  png?: Uint8Array;
  [field: string]: unknown;
};

/** The methods a node or page may be asked without changing the file. Any OTHER method call is logged as a write. */
const NODE_READS = new Set(['getMainComponentAsync', 'getInstancesAsync', 'getPublishStatusAsync', 'getStyledTextSegments', 'findAllWithCriteria', 'findAll', 'findOne', 'exportAsync', 'loadAsync', 'getSharedPluginData', 'getPluginData', 'getSharedPluginDataKeys', 'getPluginDataKeys', 'toString', 'valueOf', 'toJSON', 'then', 'constructor', 'hasOwnProperty']);

/**
 * A page tree of nodes behind Proxies that LOG EVERY WRITE: an assignment, a `defineProperty` or a `delete` on a node,
 * and a call to any method outside `NODE_READS` (`remove`, `appendChild`, `setPluginData`, `swapComponent`, `resize`…),
 * each as `<what> <node id>.<name>`. A read-only command leaves `writes` empty; one that touches a single property
 * shows up here by name. Separate from `FileShim`: that models variables and styles, this the node tree, and a test may
 * use both.
 */
export class NodeShim {
  writes: string[] = [];
  /** Every proxied node by id, pages included. */
  byId = new Map<string, any>();
  pages: any[];
  /** `exportAsync`'s settings, per call, so a test can read the scale it was asked for. */
  exports: Array<{ id: string; settings: unknown }> = [];
  /** #5316: each logged method call with its arguments, in order, beside its line in `writes`. */
  calls: Array<{ id: string; method: string; args: unknown[] }> = [];
  /** #5316: each named version saved, as `saveVersionHistoryAsync` was asked. Its line in `writes` is `version <title>`. */
  versions: Array<{ title: string; description?: string }> = [];
  /** #5333: each version saved and each import by key asked for, in order: `version <title>` and `import <key>`. An import is
   *  no node write, so it is not in `writes`. */
  events: string[] = [];
  constructor(pages: NodeSpec[], private extra: {
    styles?: Record<string, string>; variables?: Record<string, string>;
    /** #5316: what `importComponentByKeyAsync` answers per key: a component's spec, or `hang` (never settles) or `refuse`. */
    library?: Record<string, NodeSpec | 'hang' | 'refuse'>;
    /** #5316: `saveVersionHistoryAsync` throws, as a host that may not save versions does. */
    refuseVersion?: boolean;
    /** #5316 part 2: the file's local text styles, which `getLocalTextStylesAsync` lists and `getStyleByIdAsync` reads. */
    textStyles?: Array<{ id: string; name: string; fontName: { family: string; style: string }; fontSize: number; lineHeight?: unknown; letterSpacing?: unknown }>;
    /** #5366: what `importStyleByKeyAsync` answers per key: a library style (its `type` TEXT unless given), or `hang` or `refuse`. */
    libraryStyles?: Record<string, { id: string; name: string; type?: string; fontName?: { family: string; style: string }; fontSize?: number } | 'hang' | 'refuse'>;
    /** #5316 part 2: the font faces `loadFontAsync` can load, as `family|style`; absent, every face loads. */
    fonts?: string[];
    /** #5317: the file's local number variables, which `variables.getLocalVariablesAsync` lists. */
    numbers?: Array<{ id: string; name: string; value: number }>;
  } = {}) {
    this.pages = pages.map((p) => this.make({ ...p, type: 'PAGE' }, null));
  }
  private make(spec: NodeSpec, parent: any): any {
    const shim = this;
    const raw: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(spec)) if (!['children', 'main', 'publish', 'unreadable', 'png', 'data', 'noInstances', 'noLoad'].includes(k)) raw[k] = v;
    Object.defineProperty(raw, '__spec', { value: spec });
    raw.parent = parent;
    // #5316 part 2: the main component is this node's own, not the spec's, so a swap moves it without touching the fixture.
    let main = spec.main;
    raw.getMainComponentAsync = async () => (main ? shim.byId.get(main) ?? null : null);
    raw.getPublishStatusAsync = async () => spec.publish ?? 'UNPUBLISHED';
    raw.exportAsync = async (settings: unknown) => { shim.exports.push({ id: spec.id, settings }); return spec.png ?? new Uint8Array(); };
    raw.loadAsync = async () => { if (spec.noLoad) throw new Error('in loadAsync: the page could not be loaded'); };
    raw.getSharedPluginData = (ns: string, k: string) => spec.data?.[`${ns}/${k}`] ?? '';
    // #5556: every instance in the file whose main component is this one, layers of other instances included, as the host lists them.
    raw.getInstancesAsync = async () => {
      if (spec.noInstances) throw new Error('in getInstancesAsync: could not list instances');
      const out: any[] = [];
      const walk = async (n: any): Promise<void> => { for (const k of n.children ?? []) { let t: string; try { t = k.type; } catch { continue; } if (t === 'INSTANCE' && (await k.getMainComponentAsync())?.id === spec.id) out.push(k); await walk(k); } };
      for (const p of shim.pages) await walk(p);
      return out;
    };
    raw.getPluginData = () => '';
    raw.findAllWithCriteria = (c: { types: string[] }) => {
      const out: any[] = [];
      // Figma's own search is native and skips nothing; a node this shim makes unreadable is passed over, not thrown on.
      const walk = (n: any) => { for (const k of n.children ?? []) { let t: string; try { t = k.type; } catch { continue; } if (c.types.includes(t)) out.push(k); walk(k); } };
      walk(proxy);
      return out;
    };
    // Methods a real node has that change the file: present, so a command that calls one is logged, not crashed.
    for (const m of ['remove', 'appendChild', 'insertChild', 'setPluginData', 'setSharedPluginData', 'swapComponent', 'resize', 'setProperties', 'detachInstance', 'resetOverrides', 'setBoundVariable', 'setTextStyleIdAsync', 'createInstance', 'clone']) raw[m] = () => undefined;
    // #5316 part 2: an instance's `swapComponent`, as the host does it: the same layer, its main component the one given,
    // and its size the new component's. A text layer's `setTextStyleIdAsync`: the style id, which must be a text style.
    raw.swapComponent = (c: any) => {
      if (spec.type !== 'INSTANCE') throw new Error('in swapComponent: not an instance');
      if (!c || c.type !== 'COMPONENT') throw new Error('in swapComponent: Expected a component');
      main = c.id;
      if (typeof c.width === 'number') raw.width = c.width;
      if (typeof c.height === 'number') raw.height = c.height;
    };
    raw.setTextStyleIdAsync = async (id: string) => {
      if (spec.type !== 'TEXT') throw new Error('in setTextStyleIdAsync: not a text layer');
      const st = shim.extra.textStyles?.find((s) => s.id === id) ?? shim.imported.get(id);
      if (!st) throw new Error(`in setTextStyleIdAsync: no text style ${id}`);
      // As the host requires (#5316 review): the face the style applies must be loaded first.
      if (!shim.loaded.has(`${st.fontName.family}|${st.fontName.style}`)) throw new Error(`in setTextStyleIdAsync: unloaded font "${st.fontName.family} ${st.fontName.style}"`);
      raw.textStyleId = id;
      // As the host does: the style's spacing replaces the layer's.
      if (st.lineHeight !== undefined) raw.lineHeight = st.lineHeight;
      if (st.letterSpacing !== undefined) raw.letterSpacing = st.letterSpacing;
    };
    // #5317: a layer's `setBoundVariable`, as the host does it under dynamic-page access: a Variable, never its id. The field
    // then reads as the variable's value, bound to it.
    raw.setBoundVariable = (field: string, v: any) => {
      if (typeof v === 'string') throw new Error('in setBoundVariable: Cannot call with documentAccess: dynamic-page. Pass a Variable');
      raw.boundVariables = { ...(raw.boundVariables as object | undefined), [field]: { type: 'VARIABLE_ALIAS', id: v.id } };
      raw[field] = shim.extra.numbers?.find((n) => n.id === v.id)?.value;
    };
    // #5317: the text's style runs: the spec's `runs`, else one.
    // A field the host does not know throws, as in Figma (the list is the typings' `StyledTextSegment`).
    // A fixture that gives its own keeps it.
    raw.getStyledTextSegments ??= (fields: string[]) => {
      const bad = fields.find((f) => !['fontSize', 'fontName', 'fontWeight', 'textDecoration', 'textCase', 'lineHeight', 'letterSpacing', 'fills', 'textStyleId', 'fillStyleId', 'listOptions', 'indentation', 'hyperlink', 'boundVariables', 'openTypeFeatures', 'paragraphIndent', 'paragraphSpacing', 'listSpacing', 'textWrapStyle', 'textStyleOverrides', 'textDecorationStyle', 'textDecorationOffset', 'textDecorationThickness', 'textDecorationColor', 'textDecorationSkipInk', 'fontStyle'].includes(f));
      if (bad) throw new Error(`in getStyledTextSegments: unknown field ${bad}`);
      return (spec.runs as unknown[] | undefined) ?? [{ characters: raw.characters, textStyleId: raw.textStyleId }];
    };
    // #5316: an instance's `setProperties`, as the host does it: each key must be one of its component properties, and a
    // variant value one of its set's options, or the whole call throws and nothing of it lands.
    raw.setProperties = (props: Record<string, unknown>) => {
      const cur = (raw.componentProperties ?? {}) as Record<string, { type: string; value: unknown }>;
      const m = main ? shim.byId.get(main) : null;
      const defs = m?.parent?.type === 'COMPONENT_SET' ? m.parent.componentPropertyDefinitions ?? {} : {};
      for (const [k, v] of Object.entries(props)) {
        if (!(k in cur)) throw new Error(`in setProperties: Could not find a component property with name: '${k}'`);
        if (cur[k].type === 'VARIANT' && defs[k]?.variantOptions && !defs[k].variantOptions.includes(v)) throw new Error(`in setProperties: Unable to find a variant with those property values`);
      }
      raw.componentProperties = Object.fromEntries(Object.entries(cur).map(([k, p]) => [k, k in props ? { ...p, value: props[k] } : p]));
    };
    const proxy: any = new Proxy(raw, {
      get(t, prop, recv) {
        if (spec.unreadable && prop !== 'id' && prop !== '__spec' && typeof prop === 'string') throw new Error(`node ${spec.id} could not be read`);
        const v = Reflect.get(t, prop, recv);
        if (typeof v === 'function' && typeof prop === 'string' && !NODE_READS.has(prop)) {
          // A node passed as an argument (#5316 part 2: `swapComponent`'s component) is logged as `{ node: <id> }`.
          const plain = (x: unknown) => (x && typeof x === 'object' && (x as { __spec?: NodeSpec }).__spec ? { node: (x as { __spec: NodeSpec }).__spec.id } : x);
          return (...a: unknown[]) => { shim.writes.push(`call ${spec.id}.${prop}`); shim.calls.push({ id: spec.id, method: prop, args: JSON.parse(JSON.stringify(a.map(plain))) }); return (v as (...x: unknown[]) => unknown).apply(t, a); };
        }
        return v;
      },
      set(t, prop, v) {
        shim.writes.push(`set ${spec.id}.${String(prop)}`);
        // #5317: what the host refuses of an assignment: text whose font is not loaded, a field the spec's
        // `hostRefuses` names, and an annotation with its text given twice.
        if (spec.hostRefuses === prop) throw new Error(`in set_${String(prop)}: refused by the host`);
        const f = t.fontName as { family: string; style: string } | undefined;
        if (prop === 'characters' && !shim.loaded.has(`${f?.family}|${f?.style}`)) throw new Error(`in set_characters: unloaded font "${f?.family} ${f?.style}"`);
        if (prop === 'annotations' && (v as Array<{ label?: string; labelMarkdown?: string }>).some((a) => a.label !== undefined && a.labelMarkdown !== undefined)) throw new Error('in set_annotations: label and labelMarkdown cannot both be set');
        // #5317: a text layer that names itself after its text is renamed by new characters (`autoRename`).
        if (prop === 'characters' && spec.autoRename) t.name = v;
        return Reflect.set(t, prop, v);
      },
      defineProperty(t, prop, d) { shim.writes.push(`define ${spec.id}.${String(prop)}`); return Reflect.defineProperty(t, prop, d); },
      deleteProperty(t, prop) { shim.writes.push(`delete ${spec.id}.${String(prop)}`); return Reflect.deleteProperty(t, prop); },
    });
    this.byId.set(spec.id, proxy);
    raw.children = (spec.children ?? []).map((c) => this.make(c, proxy));
    return proxy;
  }
  /** The host slice the read commands use: `getNodeByIdAsync`, `getStyleByIdAsync` and `variables.getVariableByIdAsync`. */
  async getNodeByIdAsync(id: string): Promise<any> { return this.byId.get(id) ?? null; }
  async getStyleByIdAsync(id: string): Promise<{ name: string } | null> {
    const t = this.extra.textStyles?.find((s) => s.id === id);
    if (t) return { ...t, type: 'TEXT' } as { name: string };
    const n = this.extra.styles?.[id]; return n ? { name: n } : null;
  }
  /** #5316 part 2: the local text styles, each a copy, so a command cannot write the fixture through one. */
  async getLocalTextStylesAsync(): Promise<any[]> { return (this.extra.textStyles ?? []).map((s) => ({ ...s, type: 'TEXT', fontName: { ...s.fontName } })); }
  /** #5316 part 2: a font face loaded, logged in `writes` as `font <family>|<style>` (not a node write); `fonts` limits the faces. */
  async loadFontAsync(f: { family: string; style: string }): Promise<void> {
    const face = `${f.family}|${f.style}`;
    if (this.extra.fonts && !this.extra.fonts.includes(face)) throw new Error(`The font "${f.family} ${f.style}" could not be loaded`);
    this.loaded.add(face);
  }
  /** #5316 part 2: the faces `loadFontAsync` loaded. */
  loaded = new Set<string>();
  /** #5317: the file's number variables, as `figma.variables` gives them to `set-layout`. */
  variables = {
    getLocalVariablesAsync: async (_type?: string): Promise<any[]> => (this.extra.numbers ?? []).map((n) => ({ id: n.id, name: n.name, resolvedType: 'FLOAT' })),
    getVariableByIdAsync: async (id: string): Promise<{ name: string } | null> => this.extra.numbers?.find((n) => n.id === id) ?? this.getVariableByIdAsync(id),
  };
  async getVariableByIdAsync(id: string): Promise<{ name: string } | null> { const n = this.extra.variables?.[id]; return n ? { name: n } : null; }
  /** #5316: the host's named version, logged in `writes` in the order it happens, so a test can read it before a write. */
  async saveVersionHistoryAsync(title: string, description?: string): Promise<{ id: string }> {
    if (this.extra.refuseVersion) throw new Error('this plugin may not save versions');
    this.writes.push(`version ${title}`);
    this.versions.push({ title, description });
    this.events.push(`version ${title}`);
    return { id: `version:${this.versions.length}` };
  }
  /** #5316: a library component by key, made (once) outside the page tree. `hang` never settles; `refuse` throws. */
  async importComponentByKeyAsync(key: string): Promise<any> {
    this.events.push(`import ${key}`);
    const got = this.extra.library?.[key];
    if (got === 'hang') return new Promise(() => undefined);
    if (!got || got === 'refuse') throw new Error(`in importComponentByKeyAsync: Could not find a published component with key "${key}"`);
    return this.byId.get(got.id) ?? this.make(got, null);
  }
  /** #5366: a library style by key. `hang` never settles; `refuse` throws. It is not a local style, as in Figma. */
  async importStyleByKeyAsync(key: string): Promise<any> {
    this.events.push(`import ${key}`);
    const got = this.extra.libraryStyles?.[key];
    if (got === 'hang') return new Promise(() => undefined);
    if (!got || got === 'refuse') throw new Error(`in importStyleByKeyAsync: Could not find a published style with key "${key}"`);
    const style = { type: 'TEXT', ...got };
    if (style.type === 'TEXT') this.imported.set(got.id, style as any);
    return style;
  }
  /** #5366: the library text styles imported, by id, which a text layer can then take. */
  imported = new Map<string, any>();
}
