/**
 * THE TABLES A STYLE GUIDE RUN KEPT BECAUSE SOMEBODY CHANGED THEM (#7203), for the run's finished row: the run's details
 * name them already. Here and not in `style-guide.ts`, which the component executor reaches.
 */
import { ASIDE } from './shown-words';
import type { StyleGuideResult } from './style-guide';

/** DRAFT. Undefined where it kept none. Three names, then how many more, as the run's details list them. */
export const guidesKept = (r: Pick<StyleGuideResult, 'swapped' | 'kept'>): string | undefined => {
  const changed = [...(r.swapped?.kept ?? []).filter((x) => !x.endsWith(ASIDE.unsure)), ...r.kept.filter((k) => k.reason === 'edited').map((k) => k.name)];
  if (!changed.length) return undefined;
  const named = changed.length > 3 ? `${changed.slice(0, 3).join(', ')} and ${changed.length - 3} more` : changed.join(', ');
  return `Kept ${changed.length} table${changed.length === 1 ? '' : 's'} you changed: ${named}`;
};
