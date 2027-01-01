/**
 * A MODE SOMEBODY RENAMED IS STILL THE ONE PRISM3 WROTE (#7104). Everything here finds a mode by name: the writers (`claimModes`), Clean up, the build's
 * pins, the style guides, the specs. So a `dark` renamed "Night" read as gone: Theme added a second `dark` beside it, and the layers set to "Night" stayed on
 * values nothing updates.
 *
 * THE RECORD: the name Theme wrote each of its modes under, by the mode's id, on its collection (`modes:names`). An id outlives a rename. Read through
 * `asWritten`, a renamed mode has the name it was written under, and everything above works as it did. IN FIGMA IT KEEPS THE PERSON'S NAME: nothing
 * renames it, a rename Theme makes itself (`rename-modes.ts`) moves the record alone, and the result says which mode is which.
 *
 * AN AGENT'S PASTE has no room for these stand-ins in its scripts. The one place a writer claims a mode reads the record itself (`modesAsWritten`, `write-figma.ts`).
 *
 * ANOTHER MODE A PERSON MADE UNDER THE OLD NAME isn't Prism3's while the record names one that is, so it reads under a name no plan has and is left alone.
 *
 * A COLLECTION WITH NO RECORD, last written before this, can't say which mode was renamed, or whether it was deleted. Theme adds the mode, as it always
 * did, and the result says so (`lostModesOf`). That run leaves the record.
 */
import { facade } from './host-facade';
import { MODES_NAMES_KEY, modeNamesKept, ownedModeIds, plannedModeNames, provenModeIds, type VarCollection, type VarMode } from './write-figma';
import type { ThemeHost } from './theme-ports';

type Named = { readonly modes: readonly VarMode[]; getSharedPluginData?(namespace: string, key: string): string };
const namesOf = (c: Named): Map<string, string> | null => {
  const l = modeNamesKept(c as unknown as VarCollection);
  return l.length ? new Map(l.flatMap((x, i): [string, string][] => (i % 2 ? [] : [[x, l[i + 1] ?? '']]))) : null;
};
/** The modes of `c` with each renamed one under the name it was written under. `own`: the ids Prism3 wrote, where one is a second by that name, which an earlier version or its paste added
 *  beside the renamed one. Clean up offers that one, by this name (DRAFT). */
const written = (modes: readonly VarMode[], names: ReadonlyMap<string, string>, own: readonly string[]): VarMode[] => {
  const ours = new Set(modes.flatMap((m) => names.get(m.modeId) ?? []));
  return modes.map((m) => { const was = names.get(m.modeId); return was !== undefined ? { ...m, name: was } : ours.has(m.name) ? { ...m, name: `${m.name} ${own.includes(m.modeId) ? '(added since)' : "(not Prism3's)"}` } : m; });
};
/** A mode Prism3 wrote as `from` that somebody has since named `to`. */
export type NamedMode = { collection: string; from: string; to: string };
/** `wrote`: the ids of the modes this run wrote, so one it left alone (a brand's since taken out) isn't said to be updated. */
export const renamedModesOf = (c: Named & { name: string }, wrote: ReadonlySet<string>): NamedMode[] => {
  const names = namesOf(c);
  return names ? c.modes.flatMap((m) => { const from = names.get(m.modeId); return from !== undefined && from !== m.name && wrote.has(m.modeId) ? [{ collection: c.name, from, to: m.name }] : []; }) : [];
};

const real = new WeakMap<object, object>();
/** The host's own collection behind one `asWritten` gave, for a call that takes it. */
export const ofHost = <C>(c: C): C => (real.get(c as object) ?? c) as C;
/** The collection as Prism3 wrote it: itself, where nobody renamed a mode of it. `of`: the names being looked for, where that is known, so a mode nothing
 *  looks for any more reads under the name it has, which is the one a person is shown. */
export const asWritten = <C extends Named>(c: C, of?: ReadonlySet<string>): C => {
  const all = namesOf(c), names = all && of ? new Map([...all].filter(([, n]) => of.has(n))) : all;
  if (!names || !c.modes.some((m) => (names.get(m.modeId) ?? m.name) !== m.name)) return c;
  const out = facade(c as unknown as VarCollection, {
    renameMode: (id: string, to: string): void => {
      const col = c as unknown as VarCollection, was = names.get(id), now = col.modes.find((m) => m.modeId === id)?.name;
      names.set(id, to);
      if (was === undefined || was === now) col.renameMode(id, to);
    },
  });
  Object.defineProperty(out, 'modes', { configurable: true, enumerable: true, get: () => written(c.modes, names, ownedModeIds(c as unknown as VarCollection)) });
  real.set(out, c);
  return out as unknown as C;
};
/** `host` for a Theme run, its collections as Prism3 wrote them: itself, where nobody renamed a mode. */
export const hostAsWritten = async (host: ThemeHost, of: ReadonlySet<string>): Promise<ThemeHost> => {
  const cols = await host.variables.getLocalVariableCollectionsAsync();
  if (!cols.some((c) => asWritten(c, of) !== c)) return host;
  // One reading a collection for the run, so a rename Theme makes is seen by what reads it next.
  const seen = new Map<string, VarCollection>();
  const one = (c: VarCollection): VarCollection => { if (!seen.has(c.id)) seen.set(c.id, asWritten(c, of)); return seen.get(c.id)!; };
  return facade(host as object, { variables: facade(host.variables as object, {
    getLocalVariableCollectionsAsync: async () => (await host.variables.getLocalVariableCollectionsAsync()).map(one),
    createVariable: (name: string, c: VarCollection, type: Parameters<ThemeHost['variables']['createVariable']>[2]) => host.variables.createVariable(name, ofHost(c), type),
  }) }) as ThemeHost;
};
/** Leave the record, after a run: each of Prism3's own modes, by the name `c` reads it under, where that is one Theme gives (`of`). Any other name is a person's: the mode keeps the one it was written
 *  under, or had as the run started (`before`, by id), which a rename made while the run went on doesn't change. One this run added that reads otherwise already is left out, and the next run says so. */
export const noteModeNames = (c: VarCollection, of: ReadonlySet<string>, before: ReadonlyMap<string, string>): void => {
  try {
    const own = new Set(ownedModeIds(c)), was = namesOf(c), now = new Map(ofHost(c).modes.map((m) => [m.modeId, m.name] as const));
    // A second one by a name that is taken is no mode of Theme's, and the name it is read under is none it has.
    const second = (m: VarMode): boolean => !was?.has(m.modeId) && !!was && now.get(m.modeId) !== m.name;
    const left = new Map<string, string>(), taken = new Set<string>();
    // The ones that were here first, so a mode added beside one renamed in the meantime doesn't take its name.
    for (const m of [...c.modes].sort((a, b) => +before.has(b.modeId) - +before.has(a.modeId))) if (own.has(m.modeId) && !second(m)) {
      const name = of.has(m.name) ? m.name : was?.get(m.modeId) ?? before.get(m.modeId);
      if (name !== undefined && !taken.has(name)) { left.set(m.modeId, name); taken.add(name); }
    }
    const text = JSON.stringify(c.modes.flatMap((m) => (left.has(m.modeId) ? [m.modeId, left.get(m.modeId)!] : [])));
    if (own.size && c.getSharedPluginData?.('prism3', MODES_NAMES_KEY) !== text) c.setSharedPluginData?.('prism3', MODES_NAMES_KEY, text);
  } catch { /* best effort, as the other records on a collection */ }
};

/** A mode the last run planned that is there no more, beside one of Prism3's that no record names, under a name it didn't plan: every mode in a file from before the record, and one an agent's paste or
 *  a run that stopped added since. Theme is about to add `name` again, and nobody can say whether one of `beside` is it. */
export type LostMode = { collection: string; name: string; beside: string[] };
export const lostModesOf = (collections: readonly VarCollection[], planned: readonly { collection: string; names: readonly string[] }[]): LostMode[] => collections.flatMap((c) => {
  const last = plannedModeNames(c), now = new Set(planned.filter((p) => p.collection === c.name).flatMap((p) => p.names)), named = namesOf(c);
  if (!last) return [];
  const own = provenModeIds(c), beside = ofHost(c).modes.filter((m) => own.includes(m.modeId) && !named?.has(m.modeId) && !last.includes(m.name) && !now.has(m.name)).map((m) => m.name);
  return beside.length ? last.filter((n) => now.has(n) && !c.modes.some((m) => m.name === n)).map((name) => ({ collection: c.name, name, beside })) : [];
});

/** The collections, named up to three. */
const on = (l: readonly { collection: string }[]): string => {
  const all = [...new Set(l.map((x) => x.collection))], shown = all.length > 3 ? all.slice(0, 2) : all.slice(0, -1), last = all.length > 3 ? `${all.length - 2} more collections` : all[all.length - 1]!;
  return shown.length ? `${shown.join(', ')} and ${last}` : last;
};
/** One clause a pair of names, with the collections it is in. */
const grouped = <T extends { collection: string }>(l: readonly T[], say: (x: T) => string): string => {
  const by = new Map<string, T[]>();
  for (const x of l) by.set(say(x), [...(by.get(say(x)) ?? []), x]);
  return [...by].map(([s, xs]) => `${s} on ${on(xs)}`).join(', ');
};
/** The result's lines. DRAFT copy. */
export const renamedModesNote = (l: readonly NamedMode[]): string => (l.length ? `Updated ${l.length === 1 ? 'a mode' : 'modes'} somebody renamed, and kept the new ${l.length === 1 ? 'name' : 'names'}: ${grouped(l, (x) => `${x.to}, which Prism3 wrote as ${x.from},`)}` : '');
export const lostModesNote = (l: readonly LostMode[]): string => (l.length
  ? `Added ${grouped(l, (x) => x.name)} again, since no mode there has that name. If you renamed it (${[...new Set(l.flatMap((x) => x.beside))].join(', ')}), layers set to yours stay on it and it no longer updates. From now on a mode you rename keeps updating` : '');
