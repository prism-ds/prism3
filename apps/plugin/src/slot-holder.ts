/**
 * WHO PUT AN INSTANCE WHERE IT IS (#5922), for an update that carries placed instances across itself.
 *
 * An instance inside another follows the component that holds it: that component's own update moves it, and a fill of its
 * own would cut it loose. But an instance somebody put in another instance's SLOT is theirs, and no component holds it. So
 * "is there an instance above it" isn't the question.
 *
 *   follows   the nearest instance above is reached without passing a slot, or some instance above holds it in its own
 *             main: a slot's default items. Figma names a layer of an instance `I<instance>;<layer in the main>` (read the
 *             same way in `size-usage.ts`), so that layer is looked for in the main by its id.
 *   its own   in a slot, and in no main above it.
 *
 * What can't be read is taken as following, as every instance inside another was before this.
 */
type Up = { id?: unknown; type?: unknown; parent?: Up | null; children?: readonly Up[]; getMainComponentAsync?(): Promise<Up | null> };
const bare = (n: Up): string => String(n.id ?? '').replace(/^I/, '');
const holds = (n: Up, id: string): boolean => (n.children ?? []).some((c) => bare(c) === id || holds(c, id));

export const followsHolder = async (inst: unknown): Promise<boolean> => {
  try {
    let slot = false;
    for (let p = (inst as Up).parent; p; p = p.parent) {
      if (p.type === 'SLOT') slot = true;
      if (p.type !== 'INSTANCE') continue;
      if (!slot) return true;
      const at = `${bare(p)};`;
      if (!bare(inst as Up).startsWith(at)) continue;
      const main = await p.getMainComponentAsync?.();
      if (!main || holds(main, bare(inst as Up).slice(at.length))) return true;
    }
    return false;
  } catch { return true; }
};
