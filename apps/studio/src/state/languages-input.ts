/**
 * The Languages writes (#5510, PR 11a): Arabic on and off, and its font, on the working brand's `typography.scripts`; and the
 * components it lists right to left, `rtlComponents` (PR 11b).
 * No DOM, so a Node test can import it.
 *
 * On writes the font and nothing else. Changing the font keeps the brand's own Arabic sizes, line heights and weights,
 * which Studio doesn't edit (owner decision L4 A). Off removes the whole setting, so a brand turned on and off again is
 * the brand it was (L9 A). Off also removes `rtlComponents` (#5877), which the engine refuses without a right-to-left
 * script. Every write is asked of the engine first (`commitAtomic`): refused, it returns the engine's
 * message and leaves the brand as it was. The caller rebuilds.
 */
import { currentRtlComponents, type BrandInput, type Theme } from '@prism3/engine';
import { brandState, getPath, setPath } from './store';
import { commitAtomic } from './name-refs';
import { RTL_CHOICES_DATA } from './rtl-choices-data';

type ScriptInput = NonNullable<NonNullable<NonNullable<BrandInput['typography']>['scripts']>['arabic']>;

/** The font Arabic starts with (owner decision L2 A). */
export const ARABIC_FONT = 'Noto Sans Arabic';
const PATH = 'typography.scripts.arabic';

/** The brand's Arabic setting, or undefined while it is off. */
export const arabic = (): ScriptInput | undefined => getPath(brandState, PATH) as ScriptInput | undefined;

/** How many Arabic sizes, line heights and weights the brand sets for itself. */
export const arabicOwn = (): { sizes: number; lineHeights: number; weights: number } => {
  const a = arabic();
  const n = (o: object | undefined): number => Object.keys(o ?? {}).length;
  return { sizes: Object.values(a?.sizes ?? {}).reduce((t, g) => t + n(g), 0), lineHeights: n(a?.lineHeights), weights: n(a?.weights) };
};

/** One component a brand may list right to left: its id, its name, its set's variants, and the others that set brings. */
export type RtlChoice = { readonly id: string; readonly name: string; readonly variants: number; readonly bySize: Readonly<Record<string, number>>; readonly sizeLists: readonly string[]; readonly brings: readonly string[] };

/** The variants `c`'s set holds for this brand (#6972): `componentSizes` leaves a size out unless one of the lists that
 *  keep it for this set names it, or doesn't list that component at all. Medium is always on. */
export const rtlVariants = (c: RtlChoice): number => {
  const lists = c.sizeLists.map((id) => (getPath(brandState, 'componentSizes') as Readonly<Record<string, readonly string[]>> | undefined)?.[id]);
  const off = Object.entries(c.bySize).filter(([size]) => size !== 'medium' && !lists.some((l) => !l || l.includes(size)));
  return c.variants - off.reduce((n, [, held]) => n + held, 0);
};

/** The components the brand lists to mirror (`rtlComponents`, #5877), or none. */
export const rtlListed = (): readonly string[] => currentRtlComponents((getPath(brandState, 'rtlComponents') as readonly string[] | undefined) ?? []);

/** The ones it gets: those it lists and the ones they bring, in the list's order, each with the names of the listed ones that
 *  need it. A held one stays while its holder is listed, whether or not it is listed itself. */
export const rtlChosen = (): { readonly choice: RtlChoice; readonly heldBy: readonly string[] }[] => {
  const on = rtlListed(), holders = RTL_CHOICES_DATA.filter((c) => on.includes(c.id));
  return RTL_CHOICES_DATA.map((choice) => ({ choice, heldBy: holders.filter((h) => h.brings.includes(choice.id)).map((h) => h.name) }))
    .filter(({ choice, heldBy }) => heldBy.length || on.includes(choice.id));
};

/** List `ids` as well, or take them off. Only what is ticked is stored, and an empty list is no setting at all. */
export const setRtlListed = (ids: readonly string[], on: boolean): string | null => {
  const was = rtlListed(), next = on ? [...was, ...ids.filter((id) => !was.includes(id))] : was.filter((id) => !ids.includes(id));
  return next.length === was.length ? null : commitAtomic((b) => setPath(b, 'rtlComponents', next.length ? next : undefined));
};

/** What Select all lists: every component not listed yet, but for those another one brings. */
export const rtlSelectAll = (): string[] => {
  const brought = new Set(RTL_CHOICES_DATA.flatMap((c) => c.brings)), on = rtlListed();
  return RTL_CHOICES_DATA.map((c) => c.id).filter((id) => !brought.has(id) && !on.includes(id));
};

/** Turn Arabic on with its starting font. Nothing is written while it is on already. */
export const setArabicOn = (): string | null => (arabic() ? null : commitAtomic((b) => setPath(b, PATH, { font: ARABIC_FONT })));

/** Turn Arabic off: the setting goes, with any parent it leaves empty, and the component list with it, in one write. */
export const setArabicOff = (): string | null => commitAtomic((b) => {
  setPath(b, PATH, undefined);
  setPath(b, 'rtlComponents', undefined);
});

/** Set the Arabic font. An empty name, or the one it has, writes nothing. */
export const setArabicFont = (name: string): string | null => {
  const font = name.trim();
  if (!font || !arabic() || font === arabic()!.font) return null;
  return commitAtomic((b) => setPath(b, `${PATH}.font`, font));
};

/** The languages whose text uses `font`, by name, for the typeface library's "Used by". */
export const languagesUsing = (ty: Theme['typography'], font: string): string[] =>
  (ty.scripts ?? []).filter(([, s]) => s.font === font).map(([n]) => `${n[0].toUpperCase()}${n.slice(1)}`);

/** Set by Type's link to Languages: the Brand page opens scrolled to that section. */
export let landOnLanguages = false;
export const setLandOnLanguages = (v: boolean): void => { landOnLanguages = v; };
