/**
 * LABELS AN UPDATE'S REDRAW WOULD DRAW OVER (#6823). The redraw clears what is tagged with the set's def
 * (`canvas-furniture.ts`, `clearFurniture`), so labels drawn before the def was renamed (`page-nav-item`) stayed under
 * the new ones. Before the redraw, this takes the ones on the set's own page or frame that are tagged with this set, or
 * with an earlier name of the def and no other set there. Labels beside another set that is still there are that set's.
 * Only Prism3's own tagged nodes go. Outside the executor, so no member reads as due for it.
 */
import { currentDefId } from '@prism3/engine';
import { readTag } from './canvas-furniture';

type N = Parameters<typeof readTag>[0];
export const clearLeftLabels = (set: unknown, defId: string): number => {
  const s = set as N, kids = [...((s.parent as { children?: readonly N[] } | null | undefined)?.children ?? [])];
  const others = new Set(kids.filter((c) => c.type === 'COMPONENT_SET' && c.id !== s.id).map((c) => String(c.id)));
  let n = 0;
  for (const c of kids) {
    const t = readTag(c);
    // Under the def's own name the redraw clears them itself.
    if (!t || t.def === defId || !(t.set === String(s.id) || (currentDefId(t.def) === defId && !others.has(t.set)))) continue;
    c.remove?.();
    n++;
  }
  return n;
};
