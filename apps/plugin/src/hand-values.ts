/**
 * A VALUE SOMEBODY CHANGED BY HAND IS KEPT (#678, owner decision Q-HE4 A): what Theme asks, in the step it would write a variable, before it writes it.
 *
 * WHOSE A VALUE IS. `seen` is the file as it was read just before the first write, and `moved` the places there that aren't Prism3's (`theme-edits.ts`), less the ones somebody chose Prism3's
 * for. A place in `moved` is a person's. So is any value that isn't the one `seen` has and that this run didn't write: somebody changed it in the seconds since, and nobody was shown it.
 *
 * ASKED OF THE LIVE VALUE, WITH NOTHING AWAITED between that and the write, so a value that lands while Theme runs is met as it is. Every write to a variable goes through one place
 * (`write-differs.ts`), which asks here. The writers don't know, and the components bound to a variable by its name still find it.
 *
 * WHAT IS LEFT BEHIND. The stamp beside the saved brand gets `KEPT` where a value was kept, which is no value's hash. So it is an edit at every later look, until it is what an update would write.
 */
import { valueHash, type FileValues } from './file-moved';
import type { Moved } from './theme-edits';

/** No value's: the stamp's entry for a value of a person's. */
export const KEPT = '--------';
/** A variable whose own value was left, in these of its modes, by name. */
export type KeptValue = { readonly name: string; readonly modes: readonly string[] };
export type HandValues = {
  /** Whether what `id` holds in `modeId` is a person's, and is to be left. Notes it where it is. */
  theirs(id: string, modeId: string, held: unknown, name: () => string): boolean;
  /** Prism3 wrote this there, as the file has it now. */
  wrote(id: string, modeId: string, now: unknown): void;
  /** Whether this run left the value there as a person's. */
  left(id: string, modeId: string): boolean;
  /** Whether a person's value is in any mode of it, so it isn't removed either. Notes it where it is. */
  any(id: string, name: () => string): boolean;
  /** Each kept place, by variable, for the stamp; and by name, for the result. */
  readonly places: ReadonlyMap<string, ReadonlySet<string>>;
  kept(modeName: (modeId: string) => string): KeptValue[];
};
export const handValues = (seen: FileValues | null, moved: readonly Moved[]): HandValues => {
  const theirs = new Map(moved.map((m) => [m.id, new Set(m.modes)])), own = new Map<string, string>();
  const places = new Map<string, Set<string>>(), names = new Map<string, string>();
  const note = (id: string, modeId: string, name: () => string): true => { if (!names.has(id)) names.set(id, name()); places.set(id, (places.get(id) ?? new Set()).add(modeId)); return true; };
  return {
    theirs: (id, modeId, held, name) => {
      const was = seen?.vars.get(id)?.[modeId];
      // A variable or a mode made since is this run's, or a write before this one made it.
      if (was === undefined) return false;
      const is = valueHash(held);
      if (own.get(`${id}|${modeId}`) === is) return false;
      return (theirs.get(id)?.has(modeId) ?? false) || is !== valueHash(was, true) ? note(id, modeId, name) : false;
    },
    wrote: (id, modeId, now) => { own.set(`${id}|${modeId}`, valueHash(now)); },
    left: (id, modeId) => places.get(id)?.has(modeId) ?? false,
    any: (id, name) => { const in_ = theirs.get(id); if (!in_?.size) return false; for (const m of in_) note(id, m, name); return true; },
    places,
    kept: (modeName) => [...places].map(([id, modes]) => ({ name: names.get(id)!, modes: [...modes].map(modeName) })),
  };
};

/** The result's line. DRAFT copy. */
export const keptValuesNote = (l: readonly KeptValue[]): string => (l.length
  ? `Kept your ${l.length === 1 ? 'change to 1 variable' : `changes to ${l.length} variables`}: ${l.slice(0, 3).map((x) => x.name.slice(x.name.indexOf('/') + 1)).join(', ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}` : '');
/** Every one of them, for the run log: the result names three. */
export const keptValueLines = (l: readonly KeptValue[]): string[] => l.map((x) => `[prism3 #678] ${x.name}: ${x.modes.join(', ')} kept as set by hand`);
