/**
 * A COMPONENT'S SET IN THE DOCS HOST (#4488, PR 6): its engine plans written as `docs-shim.ts` nodes, bound to the brand's
 * variables and styles, each nested component with its own layers in it, so a sheet's examples hold what a file's would.
 * For the usage sheets' test and pictures. It imports nothing of the plugin's executor and is no check of it.
 */
import { componentDefs, figmaAnatomySet, planComponentName, type AnatomyPlan } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import type { DocsHost } from './docs-shim';
import { materializerFor } from './src/brand-def';
import { rtlEntries } from './src/catalog';
import { SWAP_TARGET } from './src/build-deps';
import { STAMP_KEY } from './src/write-components';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const PLANS = new Map<string, AnatomyPlan[]>();
const plansOf = (id: string, brand: BrandInput | null): AnatomyPlan[] => {
  const key = `${(brand as { id?: string } | null)?.id ?? ''}/${id}`, had = PLANS.get(key);
  if (had) return had;
  // A right-to-left set's are its own, where the brand lists its component (#7135).
  const turned = /^_?rtl\//.test(id) && (brand as { rtlComponents?: string[] } | null)?.rtlComponents;
  if (turned) for (const [name, e] of rtlEntries(turned, componentDefs.map(materializerFor(brand)))) PLANS.set(`${(brand as { id?: string }).id ?? ''}/${name}`, e.plans);
  if (turned) return PLANS.get(key) ?? [];
  const def = componentDefs.find((d) => d.id === id);
  let plans: AnatomyPlan[] = [];
  try { if (def?.figmaProperties) plans = figmaAnatomySet(materializerFor(brand)(def), { swapTarget: SWAP_TARGET }); } catch { /* one that can't stand alone is an empty box here */ }
  PLANS.set(key, plans);
  return plans;
};
const LAYOUT = ['layoutMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'layoutWrap', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'textAlignVertical', 'textAlignHorizontal', 'clipsContent', 'minWidth', 'minHeight', 'maxWidth'];

/** A right-to-left set as the plugin leaves one: in its script's mode, and marked as Prism3's. */
export const turnedInDocs = (host: DocsHost, page: Any, id: string, brand: BrandInput): Any => {
  const set = setInDocs(host, page, id, brand), script = host.cols.find((c) => c.name === 'script');
  if (script) set.setExplicitVariableModeForCollection(script, script.modes.find((m) => m.name === 'arabic')!.modeId);
  // Its texts are in that script's type from there on, as Figma's are.
  for (const t of set.findAll((n: Any) => n.type === 'TEXT')) t._resolve();
  for (const m of set.children) m.setSharedPluginData('prism3', STAMP_KEY, '1.0.0|0123456789abcdef|1');
  return set;
};
/** `id`'s set on `page`, with every variant whose name `keep` takes. */
export const setInDocs = (host: DocsHost, page: Any, id: string, brand: BrandInput | null, keep: (name: string, at: number) => boolean = () => true): Any => {
  const tails = new Map<string, Any>(host.vars.filter((v) => !(v.name.split('/')[1] === 'brand')).map((v) => [v.name.split('/').slice(1).join('/'), v]));
  const styles = new Map(host.styles.map((s) => [s.name.split('/').slice(1).join('/'), s])), all = new Map(host.styles.map((s) => [s.name, s]));
  const alias = (v: Any): Any => ({ type: 'VARIABLE_ALIAS', id: v.id });
  const paint = (tail: string | undefined): Any[] => { const v = tail ? tails.get(tail) : undefined; return v ? [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 }, boundVariables: { color: alias(v) } }] : []; };
  const gradient = (g: Any): Any[] => [{ type: 'GRADIENT_LINEAR', visible: true, opacity: 1, blendMode: 'NORMAL', gradientTransform: g.gradientTransform, gradientStops: g.stops.map((s: Any) => ({ position: s.position, color: { r: 0, g: 0, b: 0, a: 1 }, boundVariables: { color: alias(tails.get(s.variable)) } })) }];
  const literal = (hex: string | undefined): Any[] => { const m = /^#(..)(..)(..)$/.exec(hex ?? ''); return m ? [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: parseInt(m[1], 16) / 255, g: parseInt(m[2], 16) / 255, b: parseInt(m[3], 16) / 255 } }] : []; };
  const make = (p: Any, type: string, parent: Any, ink?: string): Any => {
    const n = host.node(type), o = n._own;
    Object.assign(o, { name: p.name, visible: p.visible !== false, fills: [], strokes: [], clipsContent: false });
    if (p.visibleProp) o.componentPropertyReferences = { ...o.componentPropertyReferences, visible: p.visibleProp };
    if (type === 'TEXT' && p.propertyRef?.field === 'characters') o.componentPropertyReferences = { ...o.componentPropertyReferences, characters: p.propertyRef.prop };
    for (const k of LAYOUT) if (p[k] !== undefined) o[k] = p[k];
    const bound: Record<string, Any> = {};
    for (const [k, tail] of Object.entries((p.bound ?? {}) as Record<string, string>)) {
      const v = tails.get(tail);
      if (!v) continue;
      bound[k] = alias(v);
      const px = host.valueAt(n, v.id);
      if (typeof px === 'number') o[k] = px;
    }
    if (Object.keys(bound).length) o.boundVariables = bound;
    Object.assign(o, p.paddingPx ?? {});
    if (type === 'TEXT') {
      const s = p.textStyle ? all.get(p.textStyle) ?? styles.get(p.textStyle) : undefined;
      if (s) Object.assign(o, { textStyleId: s.id, fontName: { ...s.fontName }, fontSize: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, boundVariables: { ...bound, ...s.boundVariables } });
      Object.assign(o, { characters: p.characters ?? p.textDefault ?? '', textAutoResize: 'WIDTH_AND_HEIGHT' });
    }
    o.fills = p.gradientFill ? gradient(p.gradientFill) : p.literalPaints?.fills ? literal(p.literalPaints.fills[0]) : p.type === 'GLYPH' ? [] : paint(p.paints?.fills ?? (type === 'TEXT' ? ink : undefined));
    // A border that only holds its space draws nothing (#5434 B).
    o.strokes = p.paints?.strokes?.endsWith('/transparent') ? [] : p.literalPaints?.strokes ? literal(p.literalPaints.strokes) : paint(p.paints?.strokes);
    if (o.strokes.length && o.strokeWeight === undefined) o.strokeWeight = 1;
    if (p.type === 'GLYPH') Object.assign(o, { svg: p.glyphSvg, svgInk: paint(p.paints?.fills ?? p.paints?.strokes ?? ink), width: o.width ?? p.glyphViewBox?.[0] ?? 16, height: o.height ?? p.glyphViewBox?.[1] ?? 16 });
    // How it sits: its own sizing, then its parent's stretch or share.
    if (type !== 'TEXT' && o.layoutMode && o.layoutMode !== 'NONE') {
      const across = o.layoutMode === 'HORIZONTAL' ? ['primaryAxisSizingMode', 'counterAxisSizingMode'] : ['counterAxisSizingMode', 'primaryAxisSizingMode'];
      o.layoutSizingHorizontal = o[across[0]] === 'FIXED' ? 'FIXED' : 'HUG';
      o.layoutSizingVertical = o[across[1]] === 'FIXED' ? 'FIXED' : 'HUG';
    }
    // A box with no size of its own is a line, not Figma's 100 by 100.
    if (type === 'FRAME' && !o.layoutMode && p.type !== 'GLYPH') for (const k of ['width', 'height']) if (!bound[k]) o[k] = 1;
    const cast = p.effectStyle && host.effects.find((x) => x.name === p.effectStyle);
    if (cast) Object.assign(o, { effectStyleId: cast.id, effects: cast.effects });
    if (p.placementWidth) { o.width = p.placementWidth; o.layoutSizingHorizontal = 'FIXED'; }
    if (p.placementHeight) { o.height = p.placementHeight; o.layoutSizingVertical = 'FIXED'; }
    if (parent) {
      const along = parent._own.layoutMode === 'HORIZONTAL';
      if (p.layoutGrow) o[along ? 'layoutSizingHorizontal' : 'layoutSizingVertical'] = 'FILL';
      if (p.layoutAlign === 'STRETCH') o[along ? 'layoutSizingVertical' : 'layoutSizingHorizontal'] = 'FILL';
      if (type === 'TEXT' && o.layoutSizingHorizontal === 'FILL') o.textAutoResize = 'HEIGHT';
      const inset = p.absoluteInset ?? p.cornerInset;
      if (inset || p.absoluteCenter || p.footPin || p.atNextStart) { o.layoutPositioning = 'ABSOLUTE'; if (p.absoluteCenter) o.centered = true; if (p.absoluteInset) { const by = Number(host.valueAt(n, tails.get(p.absoluteInset)?.id ?? '') ?? 2); o.around = by + Number(host.valueAt(n, tails.get(p.absoluteStrokeInset ?? '')?.id ?? '') ?? 0); } }
      if (p.zeroOpacity) o.opacity = 0;
    }
    return n;
  };
  const fill = (p: Any, n: Any, depth: number, ink?: string): void => {
    for (const c of p.children ?? []) {
      const nested = c.type === 'NESTED_INSTANCE' && depth < 5 ? plansOf(c.nestTarget, brand) : [];
      const want = Object.entries((c.nestVariant ?? {}) as Record<string, string>);
      const main = nested.find((x) => want.every(([k, v]) => planComponentName(x).split(', ').includes(`${k}=${v}`))) ?? nested[0];
      const type = c.type === 'TEXT' ? 'TEXT' : c.type === 'NESTED_INSTANCE' || c.type === 'INSTANCE_SWAP' ? 'INSTANCE' : 'FRAME', inner = c.nestTextInk ?? c.descendantFills ?? ink;
      const k = make(main ? { ...main.root, ...Object.fromEntries(Object.entries(c).filter(([key, v]) => v !== undefined && !['children', 'bound', 'type'].includes(key))), bound: { ...main.root.bound, ...c.bound } } : c, type, n, inner);
      if (c.type === 'INSTANCE_SWAP' || String(c.nestTarget ?? '').startsWith('icon/')) { const size = Number(k._own.width === 100 ? 16 : k._own.width); Object.assign(k._own, { width: size, height: size, strokes: paint(c.descendantFills ?? ink), strokeWeight: 2, strokeAlign: 'INSIDE', cornerRadius: 3 }); }
      // A mark inset in its control, a checkbox's check or dash, is the icon itself: which one it is, is what its state looks like.
      const mark = c.glyphInset ? plansOf('icon', brand).find((x) => `icon/${x.coord.name}` === c.nestTarget)?.root as Any : undefined;
      if (mark?.glyphSvg) { const size = Number(n._own.width) * c.glyphInset; Object.assign(k._own, { svg: mark.glyphSvg, svgInk: paint(c.descendantFills ?? ink), width: size, height: size, strokes: [], layoutPositioning: 'ABSOLUTE', centered: true }); }
      n._kids.push(k); k._setParent(n);
      if (type === 'INSTANCE') k._asInstance(null, {});
      if (main) fill(main.root, k, depth + 1, inner); else fill(c, k, depth, inner);
      // One the set shows as its own can be set in a copy: what it has is its variant's, and its set's other variants are there to take its place.
      if (main && c.nestExpose?.length) {
        const has = (x: AnatomyPlan): Record<string, string> => Object.fromEntries(planComponentName(x).split(', ').map((v) => v.split('=') as [string, string]));
        k._asInstance(null, Object.fromEntries(Object.entries(has(main)).map(([name, value]) => [name, { type: 'VARIANT', value }])));
        k._own._variantOf = (self: Any, values: Record<string, string>): void => {
          const to = nested.find((x) => Object.entries(has(x)).every(([name, v]) => values[name] === v));
          if (!to) throw new Error('in setProperties: Unable to find a variant with those property values');
          const look = make({ ...to.root, ...Object.fromEntries(Object.entries(c).filter(([key, v]) => v !== undefined && !['children', 'bound', 'type'].includes(key))), bound: { ...to.root.bound, ...c.bound } }, type, self.parent, inner)._own;
          for (const key of Object.keys(look)) if (!['name', 'visible', 'componentPropertyReferences', 'width', 'height', 'layoutSizingHorizontal', 'layoutSizingVertical'].includes(key)) self._own[key] = look[key];
          self._kids.length = 0;
          fill(to.root, self, depth + 1, inner);
        };
      }
      const texts = Object.entries((c.nestTexts ?? {}) as Record<string, string>);
      if (texts.length) for (const [prop, words] of texts) { const def = componentDefs.find((d) => d.id === c.nestTarget)?.figmaProperties?.texts?.[prop]; const t = def && k.findAll((x: Any) => x.name === def.part)[0]; if (t) t._own.characters = words; }
    }
  };
  const set = host.node('COMPONENT_SET');
  set._own.name = id;
  // Each switch belongs to the nearest instance that holds the layer, or to the set.
  const own = new Map<string, string>();
  for (const [i, p] of plansOf(id, brand).entries()) {
    const name = planComponentName(p);
    if (!keep(name, i)) continue;
    const m = make({ ...p.root, name }, 'COMPONENT', null);
    fill(p.root, m, 0);
    for (const x of m.findAll(() => true)) for (const [field, type, value] of [['visible', 'BOOLEAN', x._own.visible], ['characters', 'TEXT', x._own.characters]] as const) {
      const prop = x._own.componentPropertyReferences?.[field];
      if (!prop) continue;
      let up = x.parent;
      while (up !== m && up.type !== 'INSTANCE') up = up.parent;
      if (up !== m) { up._asInstance(null, { ...up.componentProperties, [prop]: { type, value } }); continue; }
      if (!own.has(prop)) own.set(prop, set.addComponentProperty(prop, type, value));
      x._own.componentPropertyReferences = { ...x._own.componentPropertyReferences, [field]: own.get(prop) };
    }
    set._kids.push(m); m._setParent(set);
  }
  page._kids.push(set); set._setParent(page);
  return set;
};
