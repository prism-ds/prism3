/**
 * EVERY COMPONENT, BUILT INTO ONE FILE AT THE DEFAULT BRAND'S OWN PX (#6198): the harness of the suites that read built
 * boxes back and hold them to a layout rule measured in real Figma. `file()` is an empty file on the stand-in with its
 * layout model on; `add` builds a component and what it nests, through the real executor. It asserts nothing.
 */
import { readFileSync } from 'node:fs';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type ComponentDef } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { prebuildDependencies } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { makeShim } from './component-shim';
import type { Node, Page } from './component-shim';


export const SWAP_TARGET = 'icon/placeholder';
export const project = (d: ComponentDef) => figmaAnatomySet(materializeForBrand(d, null), { swapTarget: SWAP_TARGET });
export const projected = componentDefs.filter((d) => d.figmaProperties);

// THE DEFAULT BRAND'S OWN PX, as the host would resolve them: every bound size, and each text style's line.
const emitted = JSON.parse(readFileSync(new URL('../../packages/engine/out/prism3.tokens.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const root = emitted[Object.keys(emitted).find((k) => !k.startsWith('$'))!];
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a DTCG tree walked by path
const at = (tree: unknown, path: string[]): any => path.reduce((n: any, k) => n?.[k], tree);
const deref = (v: unknown): unknown => {
  for (let i = 0; i < 10 && typeof v === 'string' && v.startsWith('{'); i++) v = at(emitted, v.slice(1, -1).split('.'))?.$value;
  return v;
};
const px = (v: unknown): number => { const s = String(deref(v)); return s.endsWith('rem') ? parseFloat(s) * 16 : parseFloat(s); };
const plansOf = new Map(projected.map((d) => [d.id, project(d)] as const));
const all = [...plansOf.values()].flat();
const vars = [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
const styles = [...new Set(all.flatMap((p) => planTextStyles(p.root)))];
export const varPx = Object.fromEntries(vars.map((n) => [n, px(at(root, n.split('/'))?.$value)] as const).filter(([, v]) => Number.isFinite(v)));
const typeOf = (st: string): { fontSize: number; line: number } => {
  const t = deref(at(root, ['type', ...st.split('/')])?.$value) as { fontSize?: unknown; lineHeight?: unknown } | undefined;
  return { fontSize: px(t?.fontSize), line: px(t?.fontSize) * Number(deref(t?.lineHeight)) };
};
const typed = styles.map((st) => [st, typeOf(st)] as const).filter(([, t]) => Number.isFinite(t.line));
const textLineBox = Object.fromEntries(typed.map(([st, t]) => [st, t.line]));
const styleMetrics = Object.fromEntries(typed.map(([st, t]) => [st, { fontSize: t.fontSize, lineHeight: { unit: 'PIXELS' as const, value: t.line } }]));

export const file = () => {
  const page: Page = { children: [] };
  const shim = makeShim({
    vars, styles, effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))], comps: [SWAP_TARGET],
    liveRoot: true, page, layoutModel: true, stretchFloorsHug: true, varPx, textLineBox, styleMetrics,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  const build = (d: ComponentDef) => applyComponentPlan(project(d), shim as any, { emitAsComponents: d.figmaProperties?.emitAsComponents });
  return { page, async add(d: ComponentDef) {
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
