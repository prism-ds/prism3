/**
 * Prism3 engine — THE RIGHT-TO-LEFT COMPONENTS SETTING (`rtlComponents`, #5510 PR 5; owner decisions 2026-12-21, Q2 A and Q3 A).
 *
 *   rtlComponents: [text-field, checkbox-group]
 *
 * Each component listed gets a right-to-left set beside its own, named `rtl/<component>`. The setting adds sets and
 * changes none, so a brand without it builds the same bytes. `rtl-plan.ts` makes the sets; this file holds what a brand
 * may ask for and refuses the rest by name. It reads no component definition, so the brand build can check the setting.
 *
 * PURE: no `node:*`, no import of the component catalog.
 */
import { followDefRenames } from './def-renames';

/** The components a brand may list, the ones a listed component nests first. A row's `cut` names the only values its set
 *  is built at on an axis: Textarea offers no footer, or the message and the counter (Q2 A). A component joins by a row
 *  here once its `mirror` data is complete (#5657), which `test.ts` holds each row to. */
export const RTL_CHOICES: Readonly<Record<string, { cut?: Readonly<Record<string, readonly string[]>> }>> = {
  'text-field': {}, select: {}, textarea: { cut: { footer: ['none', 'both'] } }, 'password-field': {}, 'card-number-field': {}, 'number-input': {},
  'checkbox-row': {}, 'radio-row': {}, 'checkbox-group': {}, 'radio-group': {}, 'choice-tile': {}, 'choice-tile-group': {},
  'switch-row': {},
};

/** #6653: the list as it reads today. A brand saved before a component was renamed lists its old id: that is read as
 *  today's, and every save writes today's. Two different ids of one component name it once; an entry written twice is kept
 *  twice, so it is saved as it is and refused by name. Every reader of the list reads it here. */
export const currentRtlComponents = (ids: readonly string[]): string[] => {
  const now = ids.map((id) => (typeof id === 'string' ? followDefRenames(id) : id));
  return now.filter((id, i) => !now.some((other, j) => j < i && other === id && ids[j] !== ids[i]));
};

/** What a right-to-left set's name starts with, and what a hidden part's starts with (the `_` keeps it unpublished). */
export const RTL_SET_PREFIX = 'rtl/';
export const RTL_PART_PREFIX = '_rtl/';

/** The name of `id`'s right-to-left set, or `undefined` where the component can't have one. `hasOwnProperty`, so an inherited key
 *  (`constructor`) finds nothing. */
export const rtlSetName = (id: string): string | undefined => (Object.prototype.hasOwnProperty.call(RTL_CHOICES, id) ? `${RTL_SET_PREFIX}${id}` : undefined);

/** Every refusal for the field, by name; empty when it is valid. `scripts` is the brand's `typography.scripts`: every
 *  script the engine takes reads right to left, so any one of them will do. An empty list is the setting turned off. */
export const rtlComponentsErrors = (input: unknown, scripts: object | undefined): string[] => {
  if (input === undefined) return [];
  if (!Array.isArray(input)) return ['rtlComponents: must be a list of components, such as [text-field]'];
  const names = Object.keys(RTL_CHOICES);
  const e = input.flatMap((id, i) => (typeof id !== 'string' || !names.includes(followDefRenames(id)) ? [`rtlComponents: ${JSON.stringify(id)} has no right-to-left version; choose from ${names.join(', ')}`]
    : input.indexOf(id) < i ? [`rtlComponents: lists '${id}' twice`] : []));
  if (input.length && !Object.keys(scripts ?? {}).length) e.push('rtlComponents: needs a right-to-left script; set typography.scripts.arabic first');
  return e;
};
