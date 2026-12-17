/**
 * Whether the engine takes a brand, asked as the store's own rebuild asks it (`store.ts` `resolve`): the theme, then
 * the preview resolution, which resolves every mode and has one refusal of its own (the shadow mode-entry shape).
 * Every writer that validates a brand before the store sees it asks THIS, so none checks something weaker than what
 * the next rebuild will (#4548 mode off, #4549 design.md import). `brandTheme` alone, or `resolveAllModes` alone,
 * lets through a brand the store then refuses while it holds the previous one.
 *
 * Throws the engine's error; `engineRefusal` returns its message. Never touches the working brand (`input` is cloned).
 */
import { brandTheme, resolvePreview, type BrandInput } from '@prism3/engine';

export const assertEngineTakes = (input: BrandInput): void => { resolvePreview(brandTheme(structuredClone(input))); };

export const engineRefusal = (input: BrandInput): string | null => {
  try { assertEngineTakes(input); return null; } catch (e) { return (e as Error).message; }
};
