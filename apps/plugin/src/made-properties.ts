/**
 * THE PROPERTIES PRISM3 MADE ON A SET (#5895).
 *
 * An update used to delete every component property its plan doesn't have, a designer's own included, and Figma drops a
 * property's value on every instance with it. Nothing on the host says who made a property, so the set keeps a record: the
 * full key (`label#12:3`) of each one Prism3 made. An update deletes or retypes only a property in that record, or one
 * `COMPONENT_RENAMES` names as removed. Any other stays and is named.
 *
 * The key holds the name and Figma's own id, so a property a designer deleted and made again, or renamed, isn't in the
 * record. A copy of a set whose properties took new ids isn't either. Both are kept, the safe side of not knowing.
 *
 * A set from before the record has none. Its first update or build records the properties its plan has, which the update
 * wires as its own; anything else on it is kept, since no one can say who made it.
 */
import { COMPONENT_RENAMES, formerDefIds, type ComponentRename } from '@prism3/engine';
import { planSetProperties, type AnatomyPlan } from '@prism3/engine/components';
import { NS } from './persist-figma';

export const MADE_KEY = 'madeProperties';
type Defs = Record<string, { type?: string }>;
type Host = { getSharedPluginData?(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void; componentPropertyDefinitions?: unknown };
const bare = (key: string): string => key.replace(/#[^#]*$/, '');
const idOf = (key: string): string => key.slice(bare(key).length);

/** The set's record, or `null` where it has none this version can read. Never throws. */
export const readMade = (set: unknown): string[] | null => {
  try {
    const v = JSON.parse((set as Host).getSharedPluginData?.(NS, MADE_KEY) || 'null') as unknown;
    return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : null;
  } catch { return null; }
};

/** The keys of the set's own properties, its variant axes left out. Empty where the host won't give them. */
export const propertyKeys = (set: unknown): string[] => {
  try { const d = ((set as Host).componentPropertyDefinitions ?? {}) as Defs; return Object.keys(d).filter((k) => d[k].type !== 'VARIANT'); } catch { return []; }
};

/**
 * Record what Prism3 made, after it wrote the set: each property in the record already, and of the ones the plan has,
 * each one the write renamed (a rename keeps the id), each one that wasn't there `before` it, and, on a set with no
 * record, each one. A property already there and not in the
 * record is someone's own under a name the plan now wants, so it isn't claimed. Never throws: with no record, an update
 * keeps what it can't place.
 */
export const recordMade = (set: unknown, plans: readonly AnatomyPlan[], before: readonly string[]): void => {
  try {
    const was = readMade(set), had = new Set(before), ids = new Set(was?.map(idOf));
    const wanted = new Set(planSetProperties(plans as AnatomyPlan[]).map((p) => p.name));
    const now = propertyKeys(set).filter((k) => (was?.includes(k) ?? false) || (wanted.has(bare(k)) && (!was || !had.has(k) || ids.has(idOf(k)))));
    if (JSON.stringify(now) !== JSON.stringify(was)) (set as Host).setSharedPluginData?.(NS, MADE_KEY, JSON.stringify(now));
  } catch { /* the set is written, and the record is bookkeeping */ }
};

/** The key to delete for a property the plan removes: the recorded one of that name, else the only one. Two of a name with
 *  no record can't be told apart, so neither goes. */
export const madeKeyOf = (name: string, keys: readonly string[], made: readonly string[] | null): string | undefined => {
  const of = keys.filter((k) => bare(k) === name);
  return of.find((k) => made?.includes(k)) ?? (of.length === 1 ? of[0] : undefined);
};

/** Whether the ledger names `name` as a property Prism3 made on this def and has since removed or renamed. */
export const ledgerNames = (def: string, name: string, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): boolean => {
  const ids = [def, ...formerDefIds(def, ledger)];
  return ledger.some((r) => ids.includes(r.def) && ((r.kind === 'property' && r.property === name) || (r.kind === 'property-rename' && r.from === name) || (r.kind === 'slot' && r.booleans.includes(name))));
};
