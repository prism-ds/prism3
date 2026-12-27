/**
 * WHAT FIGMA LISTS SET OVER A TEXT STYLE ON A RUN (`StyledTextSegment.textStyleOverrides`), for every text stand-in (#6758).
 * Plain strings, as Figma was seen returning them on 2026-12-27 and as the sample on its docs page shows. Its typings say
 * `{ type }` objects; the stand-ins did too, so no test saw the check fail. `test-text-overrides.ts` refuses one typed anywhere else.
 */
export const textStyleOverrides = (...types: ('SEMANTIC_ITALIC' | 'SEMANTIC_WEIGHT' | 'HYPERLINK' | 'TEXT_DECORATION')[]): string[] => [...types];
/** What Figma lists on a run that is a link: the link, and its underline. */
export const LINKED = ['HYPERLINK', 'TEXT_DECORATION'] as const;
