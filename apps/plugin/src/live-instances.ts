/**
 * THE INSTANCES OF A COMPONENT THAT ARE STILL IN THE FILE (#5896). Figma goes on listing the ones inside a component that was deleted, an
 * update's own merges included (seen live, JOB 181): it has no parent, is on no page, and nobody can find it. So whatever is
 * counted, named, moved or waited for from `getInstancesAsync` is read through here. One reader isn't: `keep-default.ts`, which is executor
 * code, and only miscounts (#6792).
 */
type Placed = { parent?: unknown; type?: unknown; removed?: unknown };
/** Whether a node is deleted, or inside something that is: the top of what holds it is no page that is still there. Only where
 *  Figma says there is no parent; one that can't be read is not known to be gone. */
export const outOfFile = (n: unknown): boolean => {
  try { let p = n as Placed; while (p.parent) p = p.parent as Placed; return p.parent === null && p.type !== 'DOCUMENT' && (p.type !== 'PAGE' || p.removed === true); } catch { return false; }
};
export const inFile = <T>(list: readonly T[] | null | undefined): T[] => (list ?? []).filter((i) => !outOfFile(i));
export const instancesInFile = async <T>(m: { getInstancesAsync?(): Promise<readonly T[]> } | null | undefined): Promise<T[]> => inFile(await m?.getInstancesAsync?.());
