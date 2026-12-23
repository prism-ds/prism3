/**
 * The Languages writes (#5510, PR 11a): Arabic on and off, and its font, on the working brand's `typography.scripts`.
 * No DOM, so a Node test can import it.
 *
 * On writes the font and nothing else. Changing the font keeps the brand's own Arabic sizes, line heights and weights,
 * which Studio doesn't edit (owner decision L4 A). Off removes the whole setting, so a brand turned on and off again is
 * the brand it was (L9 A). Off also removes `rtlComponents` (#5877), which the engine refuses without a right-to-left
 * script. Every write is asked of the engine first (`commitAtomic`): refused, it returns the engine's
 * message and leaves the brand as it was. The caller rebuilds.
 */
import type { BrandInput, Theme } from '@prism3/engine';
import { brandState, getPath, setPath } from './store';
import { commitAtomic } from './name-refs';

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

/** The components the brand lists to mirror (`rtlComponents`, #5877; chosen in `design.md` until PR 11b), or none. */
export const rtlListed = (): readonly string[] => (getPath(brandState, 'rtlComponents') as readonly string[] | undefined) ?? [];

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
