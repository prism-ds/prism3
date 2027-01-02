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
/** DRAFT wording. What a longer text does. */
export const PAST = { wrap: 'wraps', clamp: 'is cut after its last line', truncate: 'is cut at the edge', grow: 'makes it wider', scroll: 'scrolls' } as const;
const UNIT = { words: 'word', chars: 'character', sentences: 'sentence' } as const;

/** `3 words`. */
export const counted = (n: number, unit: keyof typeof UNIT): string => `${n} ${UNIT[unit]}${n === 1 ? '' : 's'}`;

export const agentFacts = (def: ComponentDef): AgentFacts => ({
  text: Object.fromEntries(Object.entries(def.figmaProperties?.texts ?? {}).flatMap(([key, t]) => {
    const c = def.contentModel?.[key];
    if (c?.kind !== 'text' && c?.kind !== 'richText') return [];
    const b = c.budget;
    return [[t.figmaName ?? key, [...(b ? [b.max === undefined ? `${counted(b.target, b.unit)}${b.target === 1 ? '' : ' or fewer'}` : `about ${counted(b.target, b.unit)} and at most ${b.max}`] : []), PAST[c.overflow]].join(', ')]];
  })),
  ...(def.figmaProperties && !def.figmaProperties.stateAxis && def.states.length > 1 ? { states: [...def.states] } : {}),
  builtFrom: def.composition?.composesWith ?? [],
  usedIn: componentDefs.filter((d) => d.composition?.composesWith?.includes(def.id)).map((d) => d.id),
});
