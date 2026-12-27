/**
 * AN EMPTY FIGMA FILE ON THE REPO'S TWO STAND-IN HOSTS, for a suite that runs the whole plugin: `FileShim` holds the
 * variables and styles, the component shim holds the nodes, and a theme's variables are matched to the nodes bound to them.
 * Nothing the theme step writes is there beforehand: before it, the file has no variable and no style.
 * Moved here from `test-start-here.ts` (#6310), which still runs the release build over it. It asserts nothing.
 *
 * `ui.postMessage` is where the plugin posts to its panel; a suite sets its own. `kept` is the root's plugin data, a shared
 * key as `<namespace>:<key>`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { makeShim } from './component-shim';
import { FileShim } from './file-shim';
import { SWAP_TARGET } from './src/build-deps';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** `more`: anything else a suite asks of the component shim. */
export const emptyFile = async (more: Parameters<typeof makeShim>[0] = {}) => {
  const pages: any[] = [];
  const leave = (c: any): void => { const kids = c.parent?.children; const i = kids ? kids.indexOf(c) : -1; if (i >= 0) kids.splice(i, 1); };
  const mkPage = (divider: boolean): any => {
    const p = {
      id: `PAGE:${pages.length + 1}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, children: [] as any[],
      appendChild(c: any) { leave(c); this.children.push(c); c.parent = this; },
      insertChild(at: number, c: any) { leave(c); c.parent = this; this.children.splice(at, 0, c); },
      findOne(f: (n: any) => boolean) { return this.children.find(f) ?? null; },
    };
    pages.push(p);
    return p;
  };
  const first = mkPage(false);
  first.name = 'Page 1';
  const plans = componentDefs.flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
  const nodes: any = makeShim({
    vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, nestedItems: true, ...more,
  });
  Object.assign(nodes.currentPage, { name: 'Page 1', selection: [] });   // an empty file has nothing selected, which Start's scan row reads
  const file: any = new FileShim();
  file.faces = ['Inter', 'Roboto Mono'].flatMap((family) => ['Thin', 'Light', 'Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Black']
    .flatMap((style) => [style, style === 'Regular' ? 'Italic' : `${style} Italic`]).map((style) => ({ family, style })));
  const kept = new Map<string, string>();
  Object.defineProperty(nodes.root, 'children', { get: () => pages });
  const put = (at: number, p: any): void => { const i = pages.indexOf(p); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(at, pages.length)), 0, p); };
  Object.assign(nodes.root, {
    name: 'Untitled', type: 'DOCUMENT', insertChild: put, appendChild: (p: any) => put(pages.length, p),
    getSharedPluginData: (ns: string, k: string) => kept.get(`${ns}:${k}`) ?? '',
    setSharedPluginData: (ns: string, k: string, v: string) => { kept.set(`${ns}:${k}`, v); },
    getSharedPluginDataKeys: (ns: string) => [...kept.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
    getPluginData: (k: string) => kept.get(k) ?? '', setPluginData: (k: string, v: string) => { kept.set(k, v); },
  });
  /** What the component shim lays a node out by, on the variable the theme step wrote: matched by name, past the namespace. */
  const local = (name: string): string => name.slice(name.indexOf('/') + 1);
  const laidOut = new Map<string, any>((await nodes.variables.getLocalVariablesAsync()).map((v: any) => [local(v.name), v]));
  const variables = new Proxy(file, { get: (t, k) => {
    if (k === 'setBoundVariableForPaint') return nodes.variables[k];
    if (k === 'getVariableByIdAsync') return async (id: string) => t.vars.find((v: any) => v.id === id) ?? null;
    if (k === 'getVariableCollectionByIdAsync') return async (id: string) => t.collections.find((c: any) => c.id === id) ?? null;
    if (k === 'createVariable') return (...a: any[]) => {
      const v = t.createVariable(...a);
      const twin = laidOut.get(local(v.name));
      if (twin) { v.resolveForConsumer = twin.resolveForConsumer; v.value = twin.value; }
      return v;
    };
    return typeof t[k] === 'function' ? t[k].bind(t) : t[k];
  } });
  const stored = new Map<string, unknown>();
  const ui: any = { postMessage: () => undefined, onmessage: null, resize: () => undefined };
  const own: any = {
    variables, ui, showUI: () => undefined, notify: () => ({ cancel: () => undefined }), on: () => undefined, off: () => undefined, editorType: 'figma',
    clientStorage: { getAsync: async (k: string) => stored.get(k), setAsync: async (k: string, v: unknown) => { stored.set(k, v); },
      deleteAsync: async (k: string) => { stored.delete(k); }, keysAsync: async () => [...stored.keys()] },
    createPage: () => mkPage(false), createPageDivider: () => mkPage(true), setCurrentPageAsync: async () => undefined,
    createComponent: () => nodes.createComponentFromNode(nodes.createFrame()),
    loadFontAsync: async (f: any) => { await file.loadFontAsync(f); await nodes.loadFontAsync(f); }, listAvailableFontsAsync: () => file.listAvailableFontsAsync(),
    teamLibrary: { getAvailableLibraryVariableCollectionsAsync: async () => [] },
  };
  for (const k of ['Effect', 'Paint', 'Grid', 'Text']) {
    own[`create${k}Style`] = () => file[`create${k}Style`]();
    own[`getLocal${k}StylesAsync`] = () => file[`getLocal${k}StylesAsync`]();
  }
  const figma: any = new Proxy({}, { get: (_t, k) => (k in own ? own[k] : nodes[k]), has: (_t, k) => k in own || k in nodes, set: (_t, k, v) => { (k in own ? own : nodes)[k] = v; return true; } });
  return { figma, pages, file, ui, kept };
};
