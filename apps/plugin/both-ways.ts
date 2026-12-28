/**
 * A COMPONENT IN BOTH DIRECTIONS, IN ONE FILE (#5510): built by the plugin's own executor with everything it nests, then copied into the
 * docs stand-in, where a sheet can be drawn from it. For `test-component-sheet-rtl.ts` and the pictures in
 * `tools/docs-sheets/component-sheet.ts`. It copies what the executor made and adds nothing but the numbers its variables give.
 */
import type { BrandInput } from '@prism3/engine';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, rtlSets, standaloneComponentName, type AnatomyPlan } from '@prism3/engine/components';
import { makeShim, type Page } from './component-shim';
import type { DocsHost } from './docs-shim';
import { materializerFor } from './src/brand-def';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Plan = AnatomyPlan['root'];
const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
const targetsOf = (plans: readonly AnatomyPlan[]): string[] => plans.flatMap((p) => nodesOf(p.root)).flatMap((n) => [n.nestTarget, n.nestPrefer, n.swapTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value)].filter((x): x is string => !!x));

/** `id`, what it nests, and the right-to-left sets the brand lists, each after what it nests. `set` finds one by name. */
export const buildBoth = async (id: string, brand: BrandInput, varPx: Record<string, number> = {}): Promise<{ page: Page; shim: Any; misses: string[]; set: (name: string) => Any }> => {
  const defs = componentDefs.map(materializerFor(brand)), project = (of: string): AnatomyPlan[] => figmaAnatomySet(defs.find((d) => d.id === of)!, { swapTarget: SWAP_TARGET });
  const sets = rtlSets(brand.rtlComponents, defs, { swapTarget: SWAP_TARGET }), deps: { plans: AnatomyPlan[]; loose: boolean }[] = [], seen = new Set<string>(), loose = new Map<string, Set<string>>();
  const need = (targets: readonly string[]): void => {
    for (const t of new Set(targets)) {
      const of = t.split('/')[0]!, def = defs.find((d) => d.id === of);
      if (!def || seen.has(t)) continue;
      seen.add(t);
      if (def.figmaProperties?.emitAsComponents) { loose.set(of, (loose.get(of) ?? new Set()).add(t)); continue; }
      need(targetsOf(project(of)));
      deps.push({ plans: project(of), loose: false });
    }
  };
  need([id, ...sets.flatMap((s) => targetsOf(s.plans as AnatomyPlan[]))]);
  deps.unshift(...[...loose].map(([of, names]) => ({ plans: project(of).filter((p) => names.has(standaloneComponentName(of, planComponentName(p).split('=')[1] ?? ''))), loose: true })));
  const all = [...deps, ...sets.map((s) => ({ plans: s.plans as AnatomyPlan[], loose: s.name.startsWith('_rtl/icon/') }))], uniq = (f: (n: Plan) => string[]): string[] => [...new Set(all.flatMap((d) => d.plans).flatMap((p) => f(p.root)))];
  const page: Page = { children: [] }, misses: string[] = [];
  const shim = makeShim({ vars: [...uniq(planBoundVars), ...uniq(planPaintVars)], styles: uniq(planTextStyles), effects: uniq(planEffectStyles), comps: [], page, pages: () => [page], liveRoot: true, identities: true, liveComponents: true, layoutModel: true, varPx }) as Any;
  for (const d of all) misses.push(...(await applyComponentPlan(d.plans, shim, { emitAsComponents: d.loose })).misses);
  return { page, shim, misses, set: (name) => page.children.find((c) => c.name === name) };
};

const KEEP = ['layoutMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'itemSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'cornerRadius', 'strokeWeight', 'width', 'height', 'minWidth', 'minHeight', 'layoutPositioning', 'textAlignHorizontal', 'opacity'];
/** How a bound number's variable is known (`tail`), and its value in px by that. */
export interface CopyWith { tail: (id: string) => string | undefined; px: ReadonlyMap<string, number> }

/** A set copied into the docs stand-in with its properties, its records and every layer, the ones inside its nested components too. `pin`:
 *  the mode it is shown in, as the executor leaves a right-to-left set. */
export const copySet = (host: DocsHost, from: Any, { tail, px }: CopyWith, pin?: { collection: Any; modeId: string }): Any => {
  const set = host.node('COMPONENT_SET'), keys = new Map<string, string>();
  set.name = from.name;
  for (const [k, d] of Object.entries((from.componentPropertyDefinitions ?? {}) as Record<string, Any>)) if (d.type !== 'VARIANT') keys.set(k, set.addComponentProperty(k.replace(/#[^#]*$/, ''), d.type, d.defaultValue));
  if (pin) set.setExplicitVariableModeForCollection(pin.collection, pin.modeId);
  /** `scale`: an icon's drawing takes the size its instance is given. `ours`: a layer of this component, whose properties are the set's. */
  const copy = (layer: Any, up: Any, scale: number, ours: boolean, said: ReadonlyMap<Any, Any> = new Map()): Any => {
    // The stand-in keeps on an instance only what is set on it: the rest, and its layers, are its component's.
    const main = layer.type === 'INSTANCE' ? layer._liveMain ?? layer.mainComponent : null;
    const n: Any = main ? new Proxy(layer, { get: (t, k) => (t[k] === undefined || (t[k] === 0 && k === 'height') || (['fills', 'strokes', 'children'].includes(String(k)) && !t[k]?.length) ? main[k] : k === 'boundVariables' ? { ...main[k], ...t[k] } : t[k]) }) : layer;
    const kind = !up ? 'COMPONENT' : ['TEXT', 'VECTOR', 'INSTANCE'].includes(n.type) ? n.type : 'FRAME', c = host.node(kind), o = c._own;
    Object.assign(o, { name: n.name, visible: n.visible !== false, clipsContent: false, fills: [], strokes: [] });
    for (const k of KEEP) if (n[k] !== undefined && typeof n[k] !== 'symbol') o[k] = n[k];
    if (n._targetAspectRatio) o.width = o.height * n._targetAspectRatio.x / n._targetAspectRatio.y;
    if (scale !== 1) { o.width *= scale; o.height *= scale; }
    for (const [k, v] of Object.entries((n.boundVariables ?? {}) as Record<string, { id: string }>)) { const value = v?.id ? px.get(tail(v.id) ?? '') : undefined; if (value !== undefined) o[k === 'topLeftRadius' ? 'cornerRadius' : k === 'strokeTopWeight' ? 'strokeWeight' : k] = value; }
    for (const k of ['fills', 'strokes']) o[k] = (Array.isArray(n[k]) ? n[k] : []).map((p: Any) => { const t = p.boundVariables?.color && tail(p.boundVariables.color.id), v = t && host.vars.find((x) => x.name.endsWith(`/${t}`)); return v ? { ...p, opacity: 1, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } } } : p; });
    const across = up?.layoutMode === 'HORIZONTAL' ? n.layoutGrow === 1 : up?.layoutMode === 'VERTICAL' && n.layoutAlign === 'STRETCH', auto = n.layoutMode === 'HORIZONTAL' || n.layoutMode === 'VERTICAL';
    const fixed = n[n.layoutMode === 'HORIZONTAL' ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] === 'FIXED';
    if (kind === 'TEXT') {
      const s = host.styles.find((x) => `S:${x.name}` === n.textStyleId);
      Object.assign(o, { characters: said.get(layer)?.characters ?? n.characters, textAutoResize: across ? 'HEIGHT' : 'WIDTH_AND_HEIGHT', ...(s ? { textStyleId: s.id, fontName: s.fontName, fontSize: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, boundVariables: { ...s.boundVariables } } : {}) });
    } else if (auto) Object.assign(o, { layoutSizingVertical: n[n.layoutMode === 'VERTICAL' ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] === 'FIXED' ? 'FIXED' : 'HUG', layoutSizingHorizontal: fixed ? 'FIXED' : 'HUG' });
    if (across) o.layoutSizingHorizontal = 'FILL';
    if (n.vectorPaths) o.vectorPaths = n.vectorPaths;
    if (ours && n.componentPropertyReferences) o.componentPropertyReferences = Object.fromEntries(Object.entries(n.componentPropertyReferences as Record<string, string>).map(([k, id]) => [k, keys.get(id) ?? id]));
    if (up) { up._kids.push(c); c._setParent(up); }
    const kids = (n.children ?? []) as Any[];
    const size = main && main.width && /^(_rtl\/)?icon\/|^provider-logo\//.test(String(main.name)) ? o.width / main.width : scale;
    if (kids.some((k) => k.vectorPaths)) o._art = [(main ?? layer).width, (main ?? layer).height];   // the size its paths are drawn on
    for (const k of kids) copy(k, c, size, ours && n.type !== 'INSTANCE', new Map([...(main?._innerTexts ?? []), ...(layer._innerTexts ?? []), ...said]));
    return c;
  };
  for (const m of from.children as Any[]) {
    const c = copy(m, null, 1, true);
    for (const [k, v] of (m._pluginData ?? new Map()) as Map<string, string>) { const [ns, key] = k.split('|'); c.setSharedPluginData(ns, key, v); }
    set._kids.push(c); c._setParent(set);
    for (const t of c.findAll((x: Any) => x.type === 'TEXT')) t._resolve();
  }
  return set;
};
