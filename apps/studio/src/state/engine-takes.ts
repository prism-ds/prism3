/**
 * Whether the engine takes a brand, asked as the store's own rebuild asks it (`store.ts` `resolve`): the theme, then
 * the preview resolution, which resolves every mode and has one refusal of its own (the shadow mode-entry shape).
 * The writers that ask THIS are `commitAtomic` (and so mode off, #4548) and the design.md import (#4549), so neither
 * checks something weaker than what the next rebuild will. `brandTheme` alone, or `resolveAllModes` alone, lets
 * through a brand the store then refuses while it holds the previous one. Not every writer asks it yet: the
 * `restore-input` reduce, the restore-failure reason and `savedFrom` still check `brandTheme` alone (#5509).
 *
 * Throws the engine's error; `engineRefusal` returns its message. Never touches the working brand (`input` is cloned).
 */
import { brandTheme, resolvePreview, type BrandInput } from '@prism3/engine';

export const assertEngineTakes = (input: BrandInput): void => { resolvePreview(brandTheme(structuredClone(input))); };

export const engineRefusal = (input: BrandInput): string | null => {
  try { assertEngineTakes(input); return null; } catch (e) { return (e as Error).message; }
};
