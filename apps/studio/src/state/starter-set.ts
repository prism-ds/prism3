/**
 * THE STARTER SET (#5484, Q-FR3 A, the owner, 2026-12-24): the twelve components a new file begins with, between none and all
 * of them. ONE LIST, with no DOM: Updates offers it in a file that isn't set up, Components while the file holds none, and
 * Start's third step will (PR 7). The names and their order are the owner's.
 *
 * Checkbox, Radio and Switch are families. Each stands for the set its family's others are nested in, which is what ticking
 * the family in Components adds. A build adds the sets these nest as it always does (`neededOf`), so the run can write more
 * than twelve sets.
 */
import type { Catalog } from './component-catalog';

export const STARTER_SET = [
  ['button', 'Button'], ['text-field', 'Text field'], ['select', 'Select'], ['checkbox-group', 'Checkbox'], ['radio-group', 'Radio'], ['switch-row', 'Switch'],
  ['link', 'Link'], ['tag', 'Tag'], ['banner', 'Banner'], ['dialog', 'Dialog'], ['tabs', 'Tabs'], ['toast', 'Toast'],
] as const;

/** The starter sets a file could still add, in the list's order. */
export const starterToAdd = (catalog: Catalog, present: readonly string[]): string[] =>
  STARTER_SET.map(([id]) => id).filter((id) => !present.includes(id) && catalog.some((e) => e.id === id && e.buildable));

const names = STARTER_SET.map(([, name]) => name);
/** Every word is DRAFT for the owner, from the approved drawings' own. */
export const STARTER_COPY = {
  add: 'Add the starter set',
  noneTitle: 'No components in this file yet',
  noneLine: `Tick the ones you need, or begin with ${names.length} that most screens use.`,
  holds: `The starter set is ${names.length} that most screens use: ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}.`,
} as const;
