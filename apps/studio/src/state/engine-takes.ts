/**
 * Whether the engine takes a brand, asked as the store's own rebuild asks it (`store.ts` `resolve`): the theme, then
 * the preview resolution, which resolves every mode and has one refusal of its own (the shadow mode-entry shape).
 * The writers that ask THIS are `commitAtomic` (and so mode off, #4548), the design.md import (#4549) and Reset's
 * `savedFrom` (#5509), so none checks something weaker than what the next rebuild will. `brandTheme` alone, or
 * `resolveAllModes` alone, lets through a brand the store then refuses while it holds the previous one.
 *
 * THE RESTORE DOES NOT ASK IT, ON PURPOSE (#5509). The `restore-input` reduce and the restore-failure reason ask
 * `brandTheme` alone, so a file's brand that only the resolution refuses still LOADS, as `restoreFailure`'s `unresolved`:
 * the writes are off, Export holds the brand, and an edit that fixes it turns them back on (#1989, #1994). Asked this
 * way it would be `rejected` instead: the demo on screen, and nothing in the panel to fix.
 *
 * Throws the engine's error; `engineRefusal` returns its message. Never touches the working brand (`input` is cloned).
 */
import { brandTheme, resolvePreview, type BrandInput } from '@prism3/engine';

export const assertEngineTakes = (input: BrandInput): void => { resolvePreview(brandTheme(structuredClone(input))); };

export const engineRefusal = (input: BrandInput): string | null => {
  try { assertEngineTakes(input); return null; } catch (e) { return (e as Error).message; }
};
