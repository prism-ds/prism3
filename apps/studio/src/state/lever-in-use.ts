/**
 * The brand value a lever is running on (#6062). DOM-free, so `test-lever-in-use.ts` imports it in Node.
 *
 * A personality word fills levers nobody has set ("generous" sets density to spacious), and the engine does the filling
 * as it reads the input, so the working brand's own field stays empty. A control that read only that field fell back to
 * the plain default and showed Comfortable beside a spacious preview. So the value comes from the engine's own resolver
 * (`resolveVocabulary`, the first thing `brandTheme` runs), and so does the word that set it.
 */
import { leverManifest, resolveVocabulary } from '@prism3/engine';
import { brandState, getPath } from './store';

/** What lever `key` is running on: the brand's own value, else a personality word's, else the default. `word` is the
 *  personality word it comes from, or null when the brand sets it or nothing does. */
export const leverInUse = (key: string): { readonly value: unknown; readonly word: string | null } => {
  let r: ReturnType<typeof resolveVocabulary> | null = null;
  // An unknown word or stop is the engine's refusal, which the error line already says; the field then reads as written.
  try { r = resolveVocabulary(brandState); } catch { /* refused */ }
  return { value: getPath(r?.input ?? brandState, key) ?? leverManifest.find((l) => l.key === key)?.default, word: r?.filled[key] ?? null };
};
