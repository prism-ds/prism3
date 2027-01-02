/**
 * A VALUE SOMEBODY CHANGED BY HAND IS KEPT (#678, owner decision Q-HE4 A): what Theme asks, in the step it would write a variable, before it writes it.
 *
 * WHOSE A VALUE IS. `seen` is the file as it was read just before the first write, and `moved` the places there that aren't Prism3's (`theme-edits.ts`), less the ones somebody chose Prism3's
 * for. A place in `moved` is a person's. So is any value that isn't the one `seen` has and that this run didn't write: somebody changed it in the seconds since, and nobody was shown it.
 *
 * ASKED OF THE LIVE VALUE, WITH NOTHING AWAITED between that and the write, so a value that lands while Theme runs is met as it is. Every write to a variable goes through one place
 * (`write-differs.ts`), which asks here. The writers don't know, and the components bound to a variable by its name still find it.
 *
 * WHAT IS LEFT BEHIND. A value is Prism3's only if Prism3 wrote it. So the stamp beside the saved brand gets `KEPT`, which is no value's hash, at every place that was a person's and that this run didn't
 * write: one it was to leave, and one it had no reason to reach, as in a brand or a mode taken off. The same where nothing said whose a value was (`doubt`). Each is then an edit at every later look, until it
 * is what an update writes, and it is named and kept when a later update reaches it.
 */
import { valueHash, type FileValues } from './file-moved';
import { countOf } from './count-of';
import type { Moved } from './theme-edits';

/** No value's: the stamp's entry for a value of a person's. */
export const KEPT = '--------';
/** A variable whose own value was left, in these of its modes, by name. */
export type KeptValue = { readonly name: string; readonly modes: readonly string[]; /** A style, which has no modes. */ readonly style?: true };
export type HandValues = {
  /** Whether what `id` holds in `modeId` is a person's, and is to be left. Notes it where it is. */
  theirs(id: string, modeId: string, held: unknown, name: () => string): boolean;
  /** Whether what is at this place is still a person's, as far as this run has got: left, or theirs as it began and not set since. The plain value under a link they took off is one: the run hasn't come to the link yet. */
  still(id: string, modeId: string): boolean;
  /** A writer has been at this place, and left no value of a person's there: what it holds is Prism3's. */
  settled(id: string, modeId: string): void;
  /** A link not made, since it would lead back to its own variable through one a person set. */
  looped(name: string): void;
  readonly loops: ReadonlySet<string>;
  /** Prism3 wrote this there, as the file has it now. */
  wrote(id: string, modeId: string, now: unknown): void;
  /** Whether this run left the value there as a person's. */
  left(id: string, modeId: string): boolean;
  /** Whether a person's value is in any mode of it, so it isn't removed either. Notes it where it is. */
  any(id: string, name: () => string): boolean;
  /** Each place left as a person's, by variable; each the stamp marks, which is those and the ones no writer reached; and by name, for the result. */
  readonly places: ReadonlyMap<string, ReadonlySet<string>>;
  marks(): ReadonlyMap<string, ReadonlySet<string>>;
  kept(modeName: (modeId: string) => string): KeptValue[];
};
/** `moved`: what this run is to leave. `was`: every place that wasn't Prism3's as it began, the ones Prism3's was chosen for included, and those nobody can vouch for. */
export const handValues = (seen: FileValues | null, moved: readonly Moved[], was: readonly Moved[] = moved): HandValues => {
  const theirs = new Map(moved.map((m) => [m.id, new Set(m.modes)])), own = new Map<string, string>();
  const began = new Set(was.flatMap(({ id, modes }) => modes.map((m) => `${id}|${m}`))), done = new Set<string>(), loops = new Set<string>();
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
    still: (id, modeId) => (places.get(id)?.has(modeId) ?? false) || (began.has(`${id}|${modeId}`) && !own.has(`${id}|${modeId}`)),
    settled: (id, modeId) => { done.add(`${id}|${modeId}`); },
    looped: (name) => { loops.add(name); },
    loops,
    left: (id, modeId) => places.get(id)?.has(modeId) ?? false,
    any: (id, name) => { const in_ = theirs.get(id); if (!in_?.size) return false; for (const m of in_) note(id, m, name); return true; },
    places,
    marks: () => {
      const out = new Map([...places].map(([id, modes]) => [id, new Set(modes)]));
      for (const { id, modes } of was) for (const m of modes) if (!done.has(`${id}|${m}`)) out.set(id, (out.get(id) ?? new Set()).add(m));
      return out;
    },
    kept: (modeName) => [...places].map(([id, modes]) => ({ name: names.get(id)!, ...(modes.has('') ? { modes: [], style: true as const } : { modes: [...modes].map(modeName) }) })),
  };
};

/** The result's line. DRAFT copy. */
export const keptValuesNote = (l: readonly KeptValue[]): string => (l.length
  ? `Kept your ${l.length === 1 ? 'change' : 'changes'} to ${countOf(l.filter((x) => !x.style).length, l.filter((x) => x.style).length)}: ${l.slice(0, 3).map((x) => (x.style ? x.name : x.name.slice(x.name.indexOf('/') + 1))).join(', ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}` : '');
/** DRAFT: a link this run left out (`looped`). The value is the same, and the link is made once theirs doesn't lead back. */
export const loopedNote = (l: readonly string[]): string => (l.length
  ? `Left ${l.length === 1 ? '1 variable' : `${l.length} variables`} unlinked, since the link would lead back to ${l.length === 1 ? 'it' : 'them'} through your changes: ${l.slice(0, 3).map((x) => x.slice(x.indexOf('/') + 1)).join(', ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}` : '');
/** Every one of them, for the run log: the result names three. */
export const keptValueLines = (l: readonly KeptValue[]): string[] => l.map((x) => `[prism3 #678] ${x.name}: ${x.style ? 'the style' : x.modes.join(', ')} kept as set by hand`);
