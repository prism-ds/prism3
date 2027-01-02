/**
 * EVERY REASON THE UPDATE GIVES FOR LEAVING A SET AS IT IS (#6824), in one list. Studio words each on the set's row
 * (`blockedWhy`), and `apps/studio/test-update-reasons.ts` reads this list, so one with no words there fails by name.
 *
 * A NEW REASON GOES HERE. The check's lists take only a `Reason`, and only this file makes one, so a sentence written where it is
 * used doesn't compile (`typecheck-plugin`). Studio matches the text, so a reworded reason needs its match there reworded too.
 * One that carries an error takes the error itself and writes it with `failureDetail`, so no caller can pass Figma's message raw.
 */
import { failureDetail } from './host-detail';

declare const listed: unique symbol;
export type Reason = string & { readonly [listed]: true };

const s = (k: number): string => (k === 1 ? '' : 's');
const are = (k: number): string => (k === 1 ? 'is' : 'are');
const all = {
  // What somebody did to the set. #5928, DRAFT: a variant property Prism3 didn't make, and one of its own that somebody renamed.
  ownAxis: (name: string) => `the set has a variant property named "${name}" that Prism3 didn't make, and an update would remove it. Remove it yourself to update this set, or turn the set's updates off`,
  renamedAxis: (name: string, was: string) => `the set has a variant property named "${name}", and Prism3's own "${was}" is missing. If it was renamed, rename it back to update this set, or turn the set's updates off`,
  // #5895, DRAFT: a second property under one of Prism3's names, and one of another type under a name the plan needs.
  twin: (name: string) => `the set has a property named "${name}" that Prism3 didn't make, and Prism3 uses that name here. Rename yours, then check again`,
  ownProperty: (name: string) => `Prism3 needs a property named "${name}", and the set has one of another type that Prism3 can't tell it made. Rename or delete that one, then check again`,
  // #6417, DRAFT: words typed over a text whose property the update takes away. `was`: Prism3's own, where known.
  losesWords: (name: string, was?: string) => `It waits, because the update removes the property "${name}", and would lose the words typed there. Copy the words you need, then ${was === undefined ? 'delete that property' : `set it back to "${was}"`} and run Update file again`,
  sameCoordinate: (k: number, coord: string, ids: string) => `${k} variants share the coordinate ${coord} (${ids}) — the set is refused rather than one picked`,
  unlikeAxes: (lists: string) => `the variants disagree on the axis list (${lists}), so Figma cannot read the set's properties (#1780)`,
  noDefinitions: () => "the set's property definitions could not be read",
  collapse: () => 'an axis Prism3 removed would collapse variants onto one coordinate, and they cannot stay in the set',
  unstamped: (k: number, some: string) => `the axes change, and ${k} variant${s(k)} not built by Prism3 would be left on the old ones (${some})`,
  renameClash: (from: string, to: string) => `renaming ${from} would give it the name of another variant (${to})`,
  sameName: (k: number, name: string) => `${k} sets are named ${name}`,
  // #6521, DRAFT: Prism3 built no variant of it, so it is somebody's own.
  notPrism3s: (name: string) => `The set named ${name} isn't one Prism3 built, so it was left as it is. Rename it to have Prism3 build its own`,
  // #6824, DRAFT: the check a person saw no longer describes this set.
  // #7203, DRAFT: the variants edited since, where the check's own edits tell them apart.
  changed: (edited: readonly string[] = []) => `It changed in the file since the check${edited.length ? ` (edited: ${edited.slice(0, 3).join('; ')}${edited.length > 3 ? ` and ${edited.length - 3} more` : ''})` : ''}, so it was left as it is. Open Update file again to see what changes now`,
  // #7086, DRAFT.
  breaksMore: () => 'After Theme ran, this update would break more in files that use this library than was listed before, so it was left as it is. Open Update file again to see the changes and decide',
  // What the file lacks for the plans.
  theme: () => 'Waits for Theme: this file has no Arabic type yet',
  earlier: (name: string) => `It nests ${name}, which this file holds as an earlier component. Update ${name} in the same run`,
  absent: (names: string, build: string) => `Not in this file: ${names}. Build ${build} first, then run Update file again`,
  variables: (k: number, some: string) => `${k} variable${s(k)} Prism3 binds ${are(k)} not in this file (${some})`,
  textStyles: (k: number, some: string) => `text style${s(k)} not in this file: ${some}`,
  effectStyles: (k: number, some: string) => `effect style${s(k)} not in this file: ${some}`,
  swaps: (k: number, some: string) => `component${s(k)} Prism3 swaps to ${are(k)} not in this file: ${some}`,
  fonts: (some: string) => `fonts: ${some} will not load, so text could not be written`,
  partOff: (name: string) => `${name} is part of this component now, and its updates are off. Turn them on first`,
  // #2456, #6758: what it waits for, and what couldn't be read. DRAFT.
  unread: (e: unknown) => `It waits, because Prism3 couldn't read it (${failureDetail(e)})`,
  unreadIn: (name: string, e: unknown) => `It waits for ${name}, because Prism3 couldn't read it (${failureDetail(e)})`,
  losesBanners: (some: string) => `It waits, because it would lose text edited by hand on the banners in ${some}. Reset that text, then run Update file again`,
  losesToasts: (some: string) => `It waits, because it would lose text edited by hand on the toasts in ${some}. Reset that text, then run Update file again`,
  losesItems: (some: string) => `It waits, because it would lose text edited by hand on the items in ${some}. Reset that text, then run Update file again`,
  losesLines: (k: number, some: string) => `It waits, because it would lose lines on ${k === 1 ? 'a sheet' : 'sheets'} edited by hand: ${some}. Copy the words you need, delete ${k === 1 ? 'that sheet' : 'those sheets'}, then run Update file again`,
  // Prism3's own faults. Nothing a person did or can put right.
  notCoordinate: (name: string) => `Prism3 names a variant that is not a coordinate: ${name}`,
  contradicts: (why: string) => `Prism3's properties for this set contradict each other: ${why}`,
  ledger: (why: string) => `Prism3 couldn't follow its own renames for this set: ${why}`,
  noPlan: (e: unknown) => `the engine could not plan it (${failureDetail(e)})`,
};
type Say<F> = F extends (...a: infer A) => string ? (...a: A) => Reason : never;
export const WHY = all as unknown as { readonly [K in keyof typeof all]: Say<(typeof all)[K]> };
