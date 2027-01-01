/**
 * THE ICONS A SWAP PROPERTY OFFERS FIRST, AND WHO CHOSE THEM (#4164, #5929, owner decision Q-HE8 A).
 *
 * Prism3 writes every core icon in the file as the preferred values of each of its icon swaps. A person can set their own there, such as the five
 * icons a brand wants used. So the set records what Prism3 last wrote on each property, by the property's id: a list that isn't that one is
 * somebody's, and stays. With nothing recorded, one that isn't what Prism3 would write today can't be told from a person's, so it stays too. An
 * empty list holds nobody's choice, and is filled: clearing it is how to have Prism3's back.
 *
 * Its own file, since the executor writes by it and the check reads by it.
 */
import { ICON_PLACEHOLDER } from '@prism3/engine/components';
import { hashOf, propId } from './member-baseline';
import { NS } from './persist-figma';

/** What Prism3 last wrote, by property id: a hash of the components' keys, in order. */
export const OPTIONS_KEY = 'madeOptions';
type Option = { type: 'COMPONENT'; key: string };
type Options = readonly { readonly key?: unknown }[] | undefined;
type Host = { getSharedPluginData?(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void };
type Comp = { readonly name?: unknown; readonly key?: unknown };

/** What Prism3 offers on a swap whose default is `target`: each component named as it is before the slash, in name order, but the placeholder
 *  (owner decision 2026-11-20). `twice`: names two components have, left out. `any`: does the file hold one at all? */
export const iconOptions = (comps: readonly Comp[], target: string): { options: Option[]; twice: string[]; any: boolean } => {
  const prefix = target.slice(0, target.indexOf('/') + 1), byName = new Map<string, Comp[]>();
  for (const c of comps) { const name = String(c.name ?? ''); if (name.startsWith(prefix)) byName.set(name, [...(byName.get(name) ?? []), c]); }
  const names = [...byName.keys()].filter((n) => n !== ICON_PLACEHOLDER).sort();
  return { options: names.flatMap((n) => { const l = byName.get(n)!; return l.length === 1 && l[0].key ? [{ type: 'COMPONENT' as const, key: String(l[0].key) }] : []; }), twice: names.filter((n) => byName.get(n)!.length > 1), any: byName.size > 0 };
};

const keysOf = (l: Options): string[] => (l ?? []).map((v) => String(v.key));
const printOf = (l: Options): string => hashOf(keysOf(l));
/** The record on the set. Empty where there is none, or none this version can read. Never throws. */
export const optionsMade = (set: unknown): Record<string, string> => {
  try {
    const v = JSON.parse((set as Host).getSharedPluginData?.(NS, OPTIONS_KEY) || '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, string> : {};
  } catch { return {}; }
};
/** Whose list a property holds: Prism3's, or nobody's (`null`), somebody's (`changed`), or not known (`unrecorded`). `today` is what Prism3 would write now:
 *  a list that is just that is Prism3's whatever the record says, as where somebody added a new icon by hand. */
export const optionsWas = (key: string, now: Options, made: Readonly<Record<string, string>> | undefined, today: () => Options): 'changed' | 'unrecorded' | null =>
  !now?.length || made?.[propId(key)] === printOf(now) || printOf(now) === printOf(today()) ? null : made && propId(key) in made ? 'changed' : 'unrecorded';
/** Record the list a property holds once Prism3 has written it, in the same turn. Never throws. */
export const recordOptions = (set: unknown, key: string, options: Options): void => {
  try {
    const was = optionsMade(set), print = printOf(options);
    if (was[propId(key)] !== print) (set as Host).setSharedPluginData?.(NS, OPTIONS_KEY, JSON.stringify({ ...was, [propId(key)]: print }));
  } catch { /* read as with none */ }
};
