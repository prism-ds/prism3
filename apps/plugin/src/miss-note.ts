/**
 * #6972: a set's misses as the one line on screen, with a width Figma didn't keep on a layer inside a nested component
 * (`nestFill`) counted as a size and not as a binding. Here and not in `apply-summary.ts`, which the component executor
 * reaches.
 */
import { missesLine } from './apply-summary';

const SIZE_MISS = /\.nestFill\.\S+ -> DISCARDED/;

/** DRAFT: the sizes' sentence. The bindings' is `missesLine`'s (owner decision on #4364). */
export const missNoteOf = (misses: readonly string[]): string => {
  const sizes = misses.filter((m) => SIZE_MISS.test(m)).length;
  return [missesLine(misses.length - sizes), sizes ? `⚠ ${sizes} layer size${sizes === 1 ? '' : 's'} Figma didn't keep.` : ''].filter(Boolean).join(' ');
};
