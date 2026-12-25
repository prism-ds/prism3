/**
 * THE COLOR NAMES UNDER `overrides` (#6376). The engine skips an override on a name it has no color for, because a stored
 * brand has to open, so a misspelled one did nothing without a word. The schema can't hold the list: which colors a brand
 * has depends on its settings. So the names are read off the brand itself, built without its overrides, and checked where a
 * brand is written or imported: `validateBrandInput` (the CLI and the MCP) and Studio's import. `brandTheme` doesn't ask.
 * Pure: it reaches the studio and plugin panel bundles.
 */
import { SUBTLE_INK, resolveAllModes } from './modes';
import { nearest } from './nearest';
import { brandTheme } from './theme';
import type { BrandInput } from './theme';

/** A color the engine leaves out for a setting, or sets itself, and refuses an override on in words that say why. */
const refusedElsewhere = (k: string): boolean => SUBTLE_INK.test(k) || /^(?:inverse\.)?interactive\.[^.]+\.(?:hover|subtle)-fill\./.test(k);

/** One refusal for each override whose name is no color of this brand's, with the name it may have meant. DRAFT words. A
 *  brand refused for another reason gives none: that refusal is `brandTheme`'s to make. */
export const overrideNameErrors = (input: BrandInput): string[] => {
  const named = Object.entries(input.overrides ?? {}).filter(([, own]) => Object.keys(own ?? {}).length);
  if (!named.length) return [];
  let modes;
  try { modes = resolveAllModes(brandTheme({ ...input, overrides: undefined })); } catch { return []; }
  return named.flatMap(([mode, own]) => {
    const known = Object.keys(modes.find((m) => m.mode === mode)?.roles ?? {});
    return !known.length ? [] : Object.keys(own ?? {}).filter((k) => !known.includes(k) && !refusedElsewhere(k)).map((k) => {
      const near = nearest(k, known);
      return `overrides.${mode}.${k}: this brand has no color by this name.${near ? ` Did you mean ${near}?` : ''}`;
    });
  });
};

/** Refuse a brand someone is importing if an override names no color of its own. */
export const assertOverrideNames = (input: BrandInput): void => {
  const [bad] = overrideNameErrors(input);
  if (bad) throw new Error(bad);
};
