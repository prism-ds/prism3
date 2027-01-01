/** What a component's definition says that its set doesn't, for the "For agents" section of its specs sheet (#7135). Pure: the panel plans
 *  the section from it, and the main thread asks it whether a drawn sheet is behind (`specKey`). */
import { componentDefs, type ComponentDef } from '@prism3/engine/components';

export interface AgentFacts {
  /** By the name its property has in Figma: how long to make a text, where the definition says, and what a longer one does. */
  text: Readonly<Record<string, string>>;
  /** Every state, of a set with no property for them. */
  states?: string[];
  /** The ids of the components inside it, and of the ones that hold it. */
  builtFrom: string[]; usedIn: string[];
}
/** DRAFT wording. */
const PAST = { wrap: 'wraps', clamp: 'is cut after its last line', truncate: 'is cut at the edge', grow: 'makes it wider', scroll: 'scrolls' } as const;
const UNIT = { words: 'word', chars: 'character', sentences: 'sentence' } as const;

export const agentFacts = (def: ComponentDef): AgentFacts => ({
  text: Object.fromEntries(Object.entries(def.figmaProperties?.texts ?? {}).flatMap(([key, t]) => {
    const c = def.contentModel?.[key];
    if (c?.kind !== 'text' && c?.kind !== 'richText') return [];
    const b = c.budget, n = (k: number): string => `${k} ${UNIT[b!.unit]}${k === 1 ? '' : 's'}`;
    return [[t.figmaName ?? key, [...(b ? [b.max === undefined ? `${n(b.target)}${b.target === 1 ? '' : ' or fewer'}` : `about ${n(b.target)} and at most ${b.max}`] : []), PAST[c.overflow]].join(', ')]];
  })),
  ...(def.figmaProperties && !def.figmaProperties.stateAxis && def.states.length > 1 ? { states: [...def.states] } : {}),
  builtFrom: def.composition?.composesWith ?? [],
  usedIn: componentDefs.filter((d) => d.composition?.composesWith?.includes(def.id)).map((d) => d.id),
});
