/**
 * EVERY COMPONENT, BUILT INTO ONE FILE AT THE DEFAULT BRAND'S OWN PX (#6198): the harness of the suites that read built
 * boxes back and hold them to a layout rule measured in real Figma. `file()` is an empty file on the stand-in with its
 * layout model on; `add` builds a component and what it nests, through the real executor. It asserts nothing.
 * `file('spacious')` is the same at another density: the plugin's own spacing for it, over the engine's tokens built at it.
 */
import { readFileSync } from 'node:fs';
import { applySpacingDensity, componentDefs, rtlSets, type AnatomyPlan, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type ComponentDef } from '@prism3/engine/components';
import { brandTheme, buildTree, type BrandInput } from '@prism3/engine';
import { applyComponentPlan } from './src/write-components';
import { prebuildDependencies } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { makeShim } from './component-shim';
import type { Node, Page } from './component-shim';


export const SWAP_TARGET = 'icon/placeholder';
type Density = 'compact' | 'comfortable' | 'spacious';
export const projected = componentDefs.filter((d) => d.figmaProperties);

const emitted = JSON.parse(readFileSync(new URL('../../packages/engine/out/prism3.tokens.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const builtAt = (density: Density): Record<string, unknown> => buildTree(brandTheme({ id: 'fit', root: 'fit', density, modes: ['light'],
  primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.006, auto: true } } as unknown as BrandInput)).tree as Record<string, unknown>;

/** What a file needs at one density: the plans, and every bound size and text line in px, as the host would resolve them.
 *  With no density, the default brand's emitted tokens. */
const worldAt = (density?: Density) => {
  const tree = density ? builtAt(density) : emitted;
  const root = tree[Object.keys(tree).find((k) => !k.startsWith('$'))!];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a DTCG tree walked by path
  const at = (from: unknown, path: string[]): any => path.reduce((n: any, k) => n?.[k], from);
  const deref = (v: unknown): unknown => {
    for (let i = 0; i < 10 && typeof v === 'string' && v.startsWith('{'); i++) v = at(tree, v.slice(1, -1).split('.'))?.$value;
    return v;
  };
  const px = (v: unknown): number => { const s = String(deref(v)); return s.endsWith('rem') ? parseFloat(s) * 16 : parseFloat(s); };
  const project = (d: ComponentDef) => figmaAnatomySet(materializeForBrand(density ? applySpacingDensity(d, density) : d, null), { swapTarget: SWAP_TARGET });
  const all = projected.flatMap(project);
  const vars = [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
  const styles = [...new Set(all.flatMap((p) => planTextStyles(p.root)))];
  const typed = styles.map((st) => {
    const t = deref(at(root, ['type', ...st.split('/')])?.$value) as { fontSize?: unknown; lineHeight?: unknown } | undefined;
    return [st, { fontSize: px(t?.fontSize), line: px(t?.fontSize) * Number(deref(t?.lineHeight)) }] as const;
  }).filter(([, t]) => Number.isFinite(t.line));
  return {
    project, vars, styles, effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    varPx: Object.fromEntries(vars.map((n) => [n, px(at(root, n.split('/'))?.$value)] as const).filter(([, v]) => Number.isFinite(v))),
    textLineBox: Object.fromEntries(typed.map(([st, t]) => [st, t.line])),
    styleMetrics: Object.fromEntries(typed.map(([st, t]) => [st, { fontSize: t.fontSize, lineHeight: { unit: 'PIXELS' as const, value: t.line } }])),
  };
};
const worlds = new Map<Density | undefined, ReturnType<typeof worldAt>>();

export const file = (density?: Density) => {
  const { project, ...facts } = worlds.get(density) ?? worlds.set(density, worldAt(density)).get(density)!;
  const page: Page = { children: [] };
  const shim = makeShim({ ...facts, comps: [SWAP_TARGET], liveRoot: true, page, layoutModel: true, stretchFloorsHug: true });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  const build = (d: ComponentDef) => applyComponentPlan(project(d), shim as any, { emitAsComponents: d.figmaProperties?.emitAsComponents });
  /** A component's right-to-left set and what it nests, its left-to-right parts already in the file. */
  const addRtl = async (id: string): Promise<void> => {
    for (const s of rtlSets([id], projected.map((d) => materializeForBrand(d, null)), { swapTarget: SWAP_TARGET }))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural
      if (!page.children.some((c) => c.name === s.name)) await applyComponentPlan(s.plans as AnatomyPlan[], shim as any, {});
  };
  return { page, addRtl, async add(d: ComponentDef) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural
    await prebuildDependencies(d, { defs: componentDefs, project, host: shim as any, build });
    if (!page.children.some((c) => c.name === d.id)) await build(d);
  } };
};
export const kidsOf = (n: Node | undefined): Node[] => ((n?.children ?? []) as Node[]);
export const setOf = (page: Page, id: string): Node | undefined => page.children.find((c) => c.name === id && c.type === 'COMPONENT_SET');
export const named = (n: Node | undefined, name: string): Node | undefined =>
  !n ? undefined : n.name === name ? n : kidsOf(n).map((c) => named(c, name)).find(Boolean);
export const switchOf = (n: Node): string | undefined => (n.componentPropertyReferences as { visible?: string } | null | undefined)?.visible;
