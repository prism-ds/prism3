/** What a component's definition says that its set doesn't, for the "For agents" section of its specs sheet (#7135). Pure: the panel plans
 *  the section from it, and the main thread asks it whether a drawn sheet is behind (`specKey`). */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';

export interface AgentFacts {
  /** Each text it holds: how long to make it, where the definition says, and what a longer one does. */
  text: string[];
  /** The ids of the components inside it, and of the ones that hold it. */
  builtFrom: string[]; usedIn: string[];
}
/** DRAFT wording. */
const PAST = { wrap: 'wraps', clamp: 'is cut after its last line', truncate: 'is cut at the edge', grow: 'makes it wider', scroll: 'scrolls' } as const;
const UNIT = { words: 'word', chars: 'character', sentences: 'sentence' } as const;

export const agentFacts = (def: ComponentDef): AgentFacts => ({
  text: Object.entries(def.contentModel ?? {}).flatMap(([name, c]) => {
    if (c.kind !== 'text' && c.kind !== 'richText') return [];
    const b = c.budget, n = (k: number): string => `${k} ${UNIT[b!.unit]}${k === 1 ? '' : 's'}`;
    return [[name, ...(b ? [b.max === undefined ? `${n(b.target)}${b.target === 1 ? '' : ' or fewer'}` : `about ${n(b.target)} and at most ${b.max}`] : []), PAST[c.overflow]].join(', ')];
  }),
  builtFrom: def.composition?.composesWith ?? [],
  usedIn: componentDefs.filter((d) => d.composition?.composesWith?.includes(def.id)).map((d) => d.id),
});
