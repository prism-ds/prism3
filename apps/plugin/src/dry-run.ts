/**
 * WHAT A THEME WRITE WOULD CHANGE IN THE FILE, WITH NOTHING WRITTEN (#6804).
 *
 * The real sequence (`runApplyTheme`) runs against a stand-in for the file. Each variable, collection and style is read from the
 * file and written to a copy, so what comes back is every place a write reaches, by whichever writer, and no list of places is
 * kept anywhere. A write the stand-in doesn't know throws, and the caller then can't tell.
 *
 * Two things are left out. The host's animation styles, which Theme keeps when a person changed them. And the version, the
 * report and the font loads: a face the host lists counts as loaded.
 */
import type { ThemeHost } from './theme-ports';
import { canon } from './persist-figma';

type Obj = Record<string, any>;
/** `values`: each value that would be another. `removed`: each variable. `fields`: each other field of a variable or a style. */
export type WouldChange = { values: { v: Obj; modeId: string }[]; removed: Obj[]; fields: { on: Obj; field: string; style: boolean; to: unknown }[] };

/** Shared plugin data, read from the file and written to a copy. */
const dataOf = (real: Obj) => {
  const own = new Map<string, string>();
  return {
    getSharedPluginData: (ns: string, k: string): string => own.get(`${ns}/${k}`) ?? real.getSharedPluginData?.(ns, k) ?? '',
    setSharedPluginData: (ns: string, k: string, x: string): void => { own.set(`${ns}/${k}`, x); },
  };
};
/** `real` read through, with each write kept in `over`. A method that isn't one of `own` throws: it could be a write. */
const shade = (real: Obj, own: Obj, over: Obj): Obj => new Proxy({}, {
  has: (_, k: string) => k in over || k in own || k in real,
  get: (_, k: string) => {
    if (k in over) return over[k];
    if (k in own) return own[k];
    const x = real[k];
    if (typeof x === 'function') throw new Error(`the dry run has no ${String(k)}`);
    return x;
  },
  set: (_, k: string, x) => { over[k] = x; return true; },
});

/** `host`'s variables, collections and styles, each property read from the file once: a read is a call out of the sandbox, and the
 *  check makes several of most. For one look, since a change made during it isn't seen. Nothing can be set through it. */
export const readOnce = (host: ThemeHost): ThemeHost => {
  const once = (real: Obj): Obj => {
    const had = new Map<string, unknown>();
    return new Proxy({}, {
      has: (_, k: string) => k in real,
      get: (_, k: string) => { if (!had.has(k)) { const x = real[k]; had.set(k, typeof x === 'function' ? x.bind(real) : x); } return had.get(k); },
      set: () => false,
    });
  };
  const list = (read: () => Promise<readonly unknown[]>) => { let got: Promise<Obj[]> | null = null; return () => (got ??= read().then((l) => l.map((x) => once(x as Obj)))); };
  return {
    root: host.root,
    variables: { getLocalVariableCollectionsAsync: list(() => host.variables.getLocalVariableCollectionsAsync()), getLocalVariablesAsync: list(() => host.variables.getLocalVariablesAsync()) },
    getLocalEffectStylesAsync: list(() => host.getLocalEffectStylesAsync()), getLocalPaintStylesAsync: list(() => host.getLocalPaintStylesAsync()),
    getLocalGridStylesAsync: list(() => host.getLocalGridStylesAsync()), getLocalTextStylesAsync: list(() => host.getLocalTextStylesAsync()),
    listAvailableFontsAsync: () => host.listAvailableFontsAsync(),
  } as unknown as ThemeHost;
};

export const dryRun = async (host: ThemeHost, write: (stand: ThemeHost) => Promise<unknown>): Promise<WouldChange> => {
  let n = 0;
  const removed: Obj[] = [], seen: { real: Obj; over: Obj; style: boolean }[] = [];
  const node = (real: Obj, methods: (over: Obj) => Obj, isNew: boolean, style = false): Obj => {
    const over: Obj = {};
    if (!isNew) seen.push({ real, over, style });
    return shade(real, { ...dataOf(real), ...methods(over) }, over);
  };
  const without = <T>(list: T[], x: T): void => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); };

  const variable = (real: Obj, isNew = false): Obj => {
    const v: Obj = node(real, (over) => ({
      setValueForMode: (m: string, x: unknown) => { over.valuesByMode = { ...v.valuesByMode, [m]: x }; },
      setVariableCodeSyntax: (p: string, x: string) => { over.codeSyntax = { ...v.codeSyntax, [p]: x }; },
      remove: () => { without(vars, v); if (!isNew) removed.push(real); },
    }), isNew);
    return v;
  };
  const collection = (real: Obj): Obj => {
    const c: Obj = node(real, (over) => ({
      renameMode: (m: string, name: string) => { over.modes = c.modes.map((x: Obj) => (x.modeId === m ? { ...x, name } : x)); },
      addMode: (name: string) => { const modeId = `dry:${++n}`; over.modes = [...c.modes, { modeId, name }]; return modeId; },
      remove: () => without(cols, c),
    }), true);
    return c;
  };
  const style = (real: Obj, isNew = false): Obj => {
    const s: Obj = node(real, (over) => ({
      setBoundVariable: (f: string, x: Obj | null) => { const { [f]: _, ...rest } = s.boundVariables ?? {}; over.boundVariables = x ? { ...rest, [f]: { type: 'VARIABLE_ALIAS', id: x.id } } : rest; },
    }), isNew, true);
    return s;
  };
  const cols = (await host.variables.getLocalVariableCollectionsAsync()).map((c) => collection(c));
  const vars = (await host.variables.getLocalVariablesAsync() as unknown as Obj[]).map((v) => variable(v));
  const styles = {
    effect: (await host.getLocalEffectStylesAsync()).map((s) => style(s)), paint: (await host.getLocalPaintStylesAsync()).map((s) => style(s)),
    grid: (await host.getLocalGridStylesAsync()).map((s) => style(s)), text: (await host.getLocalTextStylesAsync()).map((s) => style(s)),
  };
  const made = (kind: keyof typeof styles): Obj => { const s = style({ id: `dry:${++n}`, name: '', description: '' }, true); styles[kind].push(s); return s; };
  const faces = await host.listAvailableFontsAsync();
  const link = (v: Obj) => ({ type: 'VARIABLE_ALIAS', id: v.id });
  await write({
    root: dataOf(host.root),
    variables: {
      getLocalVariableCollectionsAsync: async () => [...cols],
      getLocalVariablesAsync: async (type?: string) => vars.filter((v) => !type || v.resolvedType === type),
      createVariableCollection: (name: string) => { const c = collection({ id: `dry:${++n}`, name, modes: [{ modeId: `dry:${++n}`, name: 'Mode 1' }] }); cols.push(c); return c; },
      createVariable: (name: string, c: Obj, resolvedType: string) => { const v = variable({ id: `dry:${++n}`, name, variableCollectionId: c.id, resolvedType, scopes: ['ALL_SCOPES'], description: '', hiddenFromPublishing: false, valuesByMode: {}, codeSyntax: {} }, true); vars.push(v); return v; },
      createVariableAlias: link,
      setBoundVariableForEffect: (e: Obj, f: string, v: Obj) => ({ ...e, boundVariables: { ...e.boundVariables, [f]: link(v) } }),
    },
    getLocalEffectStylesAsync: async () => [...styles.effect], createEffectStyle: () => made('effect'),
    getLocalPaintStylesAsync: async () => [...styles.paint], createPaintStyle: () => made('paint'),
    getLocalGridStylesAsync: async () => [...styles.grid], createGridStyle: () => made('grid'),
    getLocalTextStylesAsync: async () => [...styles.text], createTextStyle: () => made('text'),
    listAvailableFontsAsync: async () => faces,
    loadFontAsync: async (f: { family: string; style: string }) => { if (!faces.some(({ fontName: x }) => x.family === f.family && x.style === f.style)) throw new Error('not listed'); },
  } as unknown as ThemeHost);

  const out: WouldChange = { values: [], removed, fields: [] }, differs = (a: unknown, b: unknown): boolean => canon(a ?? null) !== canon(b ?? null);
  for (const { real, over, style: isStyle } of seen) {
    if (removed.includes(real)) continue;
    for (const [field, x] of Object.entries(over)) {
      const was = real[field];
      if (field === 'valuesByMode') { for (const m of Object.keys(was)) if (differs(was[m], x[m])) out.values.push({ v: real, modeId: m }); }
      else if (differs(was, x)) out.fields.push({ on: real, field, style: isStyle, to: x });
    }
  }
  return out;
};
