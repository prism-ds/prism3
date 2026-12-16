import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, componentDefs, type ComponentDef } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { makeShim } from './component-shim';
import type { Node, Page } from './component-shim';
import { materializeForBrand } from './src/brand-def';
import { prebuildDependencies, SWAP_TARGET } from './src/build-deps';
const project = (d: ComponentDef) => figmaAnatomySet(materializeForBrand(d, null), { swapTarget: SWAP_TARGET });
const all = componentDefs.flatMap((d) => { try { return project(d); } catch { return []; } });
const page: Page = { children: [] };
const shim = makeShim({ vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))], comps: [], liveRoot: true, page, layoutModel: true } as any);
const build = (d: ComponentDef) => applyComponentPlan(project(d), shim as any, { emitAsComponents: d.figmaProperties?.emitAsComponents });
const ta = componentDefs.find((d) => d.id === 'textarea')!;
await prebuildDependencies(ta, { defs: componentDefs, project, host: shim as any, build });
const r = await build(ta);
console.log('misses', r.misses.slice(0, 3));
const set = page.children.find((c) => c.name === 'textarea') as Node;
const dump = (n: Node, d = 0): void => { console.log(' '.repeat(d * 2) + `${n.name} ${n.type} ${n.width}x${n.height} vis:${n.visible} minH:${(n as any).minHeight}`); for (const c of (n.children as Node[] | undefined) ?? []) dump(c, d + 1); };
for (const st of ['default', 'error']) {
  const m = (set.children as Node[]).find((c) => c.name === `status=${st}, footer=message, size=medium, state=rest`) ?? (set.children as Node[]).find((c) => String(c.name).includes(`status=${st}`) && String(c.name).includes('footer=message') && String(c.name).includes('size=medium') && String(c.name).includes('state=rest'));
  console.log('==', m?.name); const msg = (function f(n: Node): Node | undefined { if (n.name === 'message') return n; for (const c of (n.children as Node[]) ?? []) { const x = f(c); if (x) return x; } })(m!);
  dump(msg!); const main = (msg as any)._main ?? (msg as any).mainComponent; if (main) dump(main, 1);
}
const fm = page.children.find((c) => c.name === 'field-message') as Node;
for (const c of (fm?.children as Node[]) ?? []) dump(c);
