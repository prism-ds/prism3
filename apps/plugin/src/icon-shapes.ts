/**
 * THE LAYERS INSIDE AN ICON THAT TAKE ITS COLOR (#5636): a vector, and a combined shape, which Figma draws in its own fill. An icon somebody drew
 * as one held no vector, so nothing colored it, and a disabled field kept it dark. The writer, the hand-edit reading and the check of what is
 * drawn ask here, so none of them misses a layer another one writes.
 */
/** The first `EXECUTOR_REVISION` that colors a combined shape: on a variant it wrote, one in another color than the part's was put there. */
export const COLORED_SINCE = 133;
export const isCombined = (n: { type?: unknown }): boolean => n.type === 'BOOLEAN_OPERATION';
export const takesInk = (n: { type?: unknown }): boolean => { const t = n.type; return t === 'VECTOR' || t === 'BOOLEAN_OPERATION'; };
