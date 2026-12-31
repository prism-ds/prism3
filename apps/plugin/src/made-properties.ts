/**
 * THE PROPERTIES PRISM3 MADE ON A SET (#5895).
 *
 * An update used to delete every component property its plan doesn't have, a designer's own included, and Figma drops a
 * property's value on every instance with it. Nothing on the host says who made a property, so the set keeps a record: the
 * full key (`label#12:3`) of each one Prism3 made. An update deletes or retypes only a property in that record, or one
 * `COMPONENT_RENAMES` names as removed, on a set with no record: where there is one, it alone answers, since a designer can
 * give their own property a name the ledger holds. Any other stays and is named.
 *
 * The key holds the name and Figma's own id, so a property a designer deleted and made again, or renamed, isn't in the
 * record. Both are kept, the safe side of not knowing. A copy of a set whose properties took new ids records its own at its
 * next update. Until then it reads as a set whose recorded properties were all deleted: nothing on it is known to be
 * Prism3's, and the ledger isn't asked.
 *
 * THE RECORD NAMES ITS SET TOO (#6143), as a last entry with no `#`: `set:12:3`. A designer who replaces every property leaves a
 * record that shares no id with the set, as a copy's does, and that alone can't say which of the two it is. Where it names this
 * set, none of the properties there is Prism3's, so each default is the designer's, kept and named. An older Prism3 passes over
 * the entry, and a record from before it reads as it did.
 *
 * A set from before the record has none. Its first update or build records the properties its plan has, which the update
 * wires as its own; anything else on it is kept, since no one can say who made it.
 *
 * AND WHAT EACH DEFAULT WAS WHEN PRISM3 WROTE IT (#6417), in a record of its own (`madeDefaults`), by the property's id. In Figma a
 * layer linked to a text property shows that property's default, and typing in it changes the default, so words typed over a label are
 * a default that isn't the one recorded. An update keeps such a default, and names it. A switch's default is held the same way. A swap's
 * isn't here: it is a node id, and #6953 has it.
 */
import { COMPONENT_RENAMES, formerDefIds, renameProperty, sourceIdOf, type ComponentRename } from '@prism3/engine';
import { planSetProperties, type AnatomyPlan } from '@prism3/engine/components';
import { UPDATING_KEY } from './member-baseline';
import { bareName as bare, linkCounts, twinsOn, type LinkNode } from './own-links';
import { NS } from './persist-figma';

export const MADE_KEY = 'madeProperties';
/** #6417: the defaults Prism3 wrote, by property id. */
export const DEFAULTS_KEY = 'madeDefaults';
type Defs = Record<string, { type?: string; defaultValue?: unknown }>;
type Host = { getSharedPluginData?(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void; componentPropertyDefinitions?: unknown };
const idOf = (key: string): string => key.slice(bare(key).length);
const OWN = 'set:';
const ownEntry = (set: unknown): string => `${OWN}${String((set as { id?: unknown }).id ?? '')}`;

/** The set's record, or `null` where it has none this version can read, or one that shares no property id with the set and
 *  doesn't name it: a copy whose properties took new ids, which it says nothing about. Never throws. */
export const readMade = (set: unknown): string[] | null => {
  try {
    const v = JSON.parse((set as Host).getSharedPluginData?.(NS, MADE_KEY) || 'null') as unknown;
    if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) return null;
    const ids = new Set(propertyKeys(set).map(idOf)), made = v.filter((k) => !k.startsWith(OWN));
    return made.length && ids.size && !v.includes(ownEntry(set)) && !made.some((k) => ids.has(idOf(k))) ? null : made;
  } catch { return null; }
};

/** What a check reads (#5895): the record, or an empty one where the set holds one that says nothing of the properties there
 *  now, as a copy does, so none is taken for Prism3's.
 *  `null` only where the set holds no record at all. */
export const madeOn = (set: unknown): string[] | null => {
  try { return readMade(set) ?? ((set as Host).getSharedPluginData?.(NS, MADE_KEY) ? [] : null); } catch { return null; }
};

/** #6417: the default Prism3 last wrote on each property, by its id. Empty where none is recorded. Never throws. */
export const defaultsMade = (set: unknown): Record<string, unknown> => {
  try {
    const v = JSON.parse((set as Host).getSharedPluginData?.(NS, DEFAULTS_KEY) || '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
  } catch { return {}; }
};
/** #6417: whose a property's default is, where it isn't the plan's: Prism3's from an earlier version (`null`), somebody's (`changed`), or
 *  not known, with nothing recorded (`unrecorded`). `former` is a default Prism3 is known to have given it. */
export const defaultWas = (key: string, now: unknown, made: Readonly<Record<string, unknown>> | undefined, former?: unknown): 'changed' | 'unrecorded' | null =>
  made && idOf(key) in made ? ([made[idOf(key)]].flat().includes(now) ? null : 'changed') : former !== undefined && former === now ? null : 'unrecorded';
/** #6417: THE WORDS PRISM3 GAVE EACH TEXT PROPERTY IT HAS SINCE REMOVED, by the set and the property's name. A file from before the record can't say whose
 *  the words are, so an untouched set is told by these. A text property removed with no row here holds such a set until somebody answers. */
const FORMER_WORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  toast: { message: 'Status message' }, 'list-item': { label: 'List item', text: 'List item' }, banner: { '↳ title text': 'Title', 'title text': 'Title' },
};
/** #6417: a text property an update would take away, with words that aren't Prism3's: `was` is what Prism3 wrote, where that is known. `null` where nothing
 *  of anybody's goes. Prism3 can't keep them: the property goes from every variant, and the layer with it or back to its own words. */
export const wordsLost = (def: string, name: string, key: string, now: unknown, made: Readonly<Record<string, unknown>> | undefined): { was?: string } | null => {
  const former = FORMER_WORDS[sourceIdOf(def)]?.[name];
  if (!defaultWas(key, now, made, former)) return null;
  const was = [made?.[idOf(key)]].flat().pop() ?? former;
  return was === undefined ? {} : { was: String(was) };
};
/** #6417: before a default is written, both the one it has and the one it gets are Prism3's, in the same turn. So a file closed before `recordMade` reads
 *  either as Prism3's own. */
export const aboutToWrite = (set: unknown, key: string, now: unknown, to: unknown): void => {
  try { (set as Host).setSharedPluginData?.(NS, DEFAULTS_KEY, JSON.stringify({ ...defaultsMade(set), [idOf(key)]: [now, to] })); } catch { /* as with none */ }
};
/** #6417: THE WORDS A SET'S OWN TEXTS SAY where an update keeps them, by the plan's property: a default somebody changed, one nothing says Prism3
 *  wrote, or a property of somebody's own under that name. Every variant shows them, so none is wrong for it. */
export const keptWords = (def: string, set: { definitions: Defs | null; made?: readonly string[]; defaultsMade?: Readonly<Record<string, unknown>> }, plans: readonly AnatomyPlan[], ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Map<string, string> => {
  const out = new Map<string, string>(), texts = Object.entries(set.definitions ?? {}).filter(([, d]) => d.type === 'TEXT');
  if (!texts.length) return out;
  try {
    for (const w of planSetProperties(plans as AnatomyPlan[])) if (w.type === 'TEXT') for (const [k, d] of texts) {
      const name = bare(k);
      if ((name === w.name || renameProperty(def, name, ledger) === w.name) && d.defaultValue !== w.default && ((set.made && !set.made.includes(k)) || defaultWas(k, d.defaultValue, set.defaultsMade))) out.set(w.name, String(d.defaultValue));
    }
  } catch { /* the check says what is wrong with the plans */ }
  return out;
};
/** #6417: `plan` as this set shows it: each text linked to a property in `words` says what that holds. For comparing with the file, never for writing. */
export const withWords = (plan: AnatomyPlan, words: ReadonlyMap<string, string>): AnatomyPlan => {
  if (!words.size) return plan;
  const at = (n: AnatomyPlan['root']): AnatomyPlan['root'] => {
    const said = n.propertyRef?.field === 'characters' ? words.get(n.propertyRef.prop) : undefined;
    return { ...n, ...(said === undefined ? {} : { textDefault: said }), children: n.children.map(at) };
  };
  return { ...plan, root: at(plan.root) };
};
/** #6417: record each default on the set that is the plan's. One that isn't was kept, so what the record says of it stands. */
const recordDefaults = (set: unknown, plans: readonly AnatomyPlan[], ours: readonly string[]): void => {
  const defs = ((set as Host).componentPropertyDefinitions ?? {}) as Defs, was = defaultsMade(set), out: Record<string, unknown> = {};
  const want = new Map(planSetProperties(plans as AnatomyPlan[]).flatMap((p) => (p.type === 'TEXT' || p.type === 'BOOLEAN' ? [[p.name, p.default] as const] : [])));
  for (const k of ours) {
    const id = idOf(k), now = defs[k]?.defaultValue;
    if (now !== undefined && want.get(bare(k)) === now) out[id] = now;
    else if (id in was) out[id] = was[id];
  }
  const record = JSON.stringify(out);
  if (record !== JSON.stringify(was)) (set as Host).setSharedPluginData?.(NS, DEFAULTS_KEY, record);
};

/** The keys of the set's own properties, its variant axes left out. Empty where the host won't give them. */
export const propertyKeys = (set: unknown): string[] => {
  try { const d = ((set as Host).componentPropertyDefinitions ?? {}) as Defs; return Object.keys(d).filter((k) => d[k].type !== 'VARIANT'); } catch { return []; }
};

/** #5930: the plan's properties the set holds two or more of, each sorted into Prism3's and somebody's (`twinsOn`). Read off the
 *  live set. Never throws. */
export const twinsOf = (set: unknown, plans: readonly AnatomyPlan[], made: readonly string[] | null): ReturnType<typeof twinsOn> => {
  try {
    const members = ((set as { children?: readonly LinkNode[] }).children ?? []).map((c) => ({ name: String(c.name ?? ''), root: c }));
    return twinsOn(members, ((set as Host).componentPropertyDefinitions ?? {}) as Defs, planSetProperties(plans as AnatomyPlan[]), plans, made,
      () => !((set as { children?: readonly Host[] }).children ?? []).some((c) => !!c.getSharedPluginData?.(NS, UPDATING_KEY)));
  } catch { return new Map(); }
};

/** #5930: Prism3's own second slot properties, which the write about to run merges and deletes. Asked before it: after it no layer
 *  uses one, and one whose delete Figma refused then reads as a designer's. */
export const leftoverSlots = (set: unknown, plans: readonly AnatomyPlan[], made: readonly string[] | null): string[] => [...twinsOf(set, plans, made).values()].flatMap((t) => t.leftover);

/** Of the second slot properties on the set after a write, the ones still Prism3's: a `leftover` from before it, and one it
 *  made. */
export const slotsLeft = (set: unknown, plans: readonly AnatomyPlan[], before: readonly string[], leftover: readonly string[]): string[] => {
  try {
    const twins = twinsOf(set, plans, null);
    if (!twins.size) return [];   // nothing doubled: no layer is read
    const defs = ((set as Host).componentPropertyDefinitions ?? {}) as Defs, used = linkCounts(((set as { children?: readonly LinkNode[] }).children ?? []));
    return [...twins.values()].flatMap((t) => [...t.leftover, ...t.theirs.filter((k) => !used.has(k))]).filter((k) => leftover.includes(k) || (defs[k]?.type === 'SLOT' && !before.includes(k)));
  } catch { return []; }
};

/**
 * Record what Prism3 made, after it wrote the set: each property in the record already, and of the ones the plan has,
 * each one the write renamed (a rename keeps the id), each one that wasn't there `before` it, and, on a set with no
 * record, each one, but of two of one name only Prism3's (#5930), with any second slot of its own that is still there
 * (`slotsLeft`), so the next write can delete it. A property already there and not in the
 * record is someone's own under a name the plan now wants, so it isn't claimed. Never throws: with no record, an update
 * keeps what it can't place.
 */
export const recordMade = (set: unknown, plans: readonly AnatomyPlan[], before: readonly string[], leftover: readonly string[] = []): void => {
  try {
    const was = readMade(set), had = new Set(before), ids = new Set(was?.map(idOf));
    // A slot property has its layer's name until the build renames it, which a stop can come before (#5577).
    const wanted = new Set(planSetProperties(plans as AnatomyPlan[]).flatMap((p) => (p.type === 'SLOT' && p.layer ? [p.name, p.layer] : [p.name])));
    const left = slotsLeft(set, plans, before, leftover);
    const theirs = was ? [] : [...twinsOf(set, plans, null).values()].flatMap((t) => t.theirs);
    const now = propertyKeys(set).filter((k) => left.includes(k) || !theirs.includes(k) && ((was?.includes(k) ?? false) || (wanted.has(bare(k)) && (!was || !had.has(k) || ids.has(idOf(k))))));
    // One of Prism3's that someone renamed stays in the record under its own name, so the next check can still say so.
    const held = new Set(now.map(idOf)), here = new Set(propertyKeys(set).map(idOf));
    now.push(...(was ?? []).filter((k) => here.has(idOf(k)) && !held.has(idOf(k))));
    // #6143: with every one of Prism3's gone, the record keeps their keys, so the next check still knows none there is Prism3's.
    const record = JSON.stringify([...(now.length ? now : was ?? []), ownEntry(set)]);
    if (record !== (set as Host).getSharedPluginData?.(NS, MADE_KEY)) (set as Host).setSharedPluginData?.(NS, MADE_KEY, record);
    recordDefaults(set, plans, now);
  } catch { /* the set is written, and the record is bookkeeping */ }
};

/** #5895: the name Prism3 gave a property someone has since renamed, or `undefined` where the record doesn't hold its id. */
export const madeNameOf = (key: string, made: readonly string[] | undefined): string | undefined => {
  const k = made?.find((x) => idOf(x) === idOf(key));
  return k && k !== key ? bare(k) : undefined;
};

/** The key to delete for a property the plan removes: the recorded one of that name, else the only one. Two of a name with
 *  no record can't be told apart, so neither goes. */
export const madeKeyOf = (name: string, keys: readonly string[], made: readonly string[] | null): string | undefined => {
  const of = keys.filter((k) => bare(k) === name);
  return of.find((k) => made?.includes(k)) ?? (of.length === 1 ? of[0] : undefined);
};

/** #6417: the defaults that are today's, recorded on a set an update has no other work on, so the next version knows them for Prism3's. Never throws. */
export const noteDefaults = (set: unknown, plans: readonly AnatomyPlan[]): void => {
  try {
    const made = madeOn(set);
    recordDefaults(set, plans, made ? propertyKeys(set).filter((k) => made.includes(k)) : propertyKeys(set));
  } catch { /* read as with none */ }
};

/** Whether the ledger names `name` as a property Prism3 made on this def and has since removed or renamed. */
export const ledgerNames = (def: string, name: string, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): boolean => {
  const ids = [def, ...formerDefIds(def, ledger)].map(sourceIdOf);
  return ledger.some((r) => ids.includes(r.def) && ((r.kind === 'property' && r.property === name) || (r.kind === 'property-rename' && r.from === name) || (r.kind === 'slot' && r.booleans.includes(name))));
};

/** #5928: whether the ledger says Prism3 took the variant property `axis` off this def. `lint-component-renames.ts` holds the
 *  ledger to an entry for each one that goes, so any other a set has beyond its plan is someone's own. */
export const ledgerDropsAxis = (def: string, axis: string, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): boolean => {
  const ids = [def, ...formerDefIds(def, ledger)].map(sourceIdOf);
  return ledger.some((r) => ids.includes(r.def) && ((r.kind === 'merge' && r.axis === axis) || (r.kind === 'drop' && r.axis === axis && r.value === undefined)));
};
