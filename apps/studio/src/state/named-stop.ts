/**
 * A slider lever's value as a number, when the brief wrote it as a word (#5996).
 *
 * A `design.md` may set a slider lever by one of its named stops (`hue: cool`, `radiusScale: soft`), and the engine turns
 * the word into its number while it builds. The working brand keeps the word, so a reading of it here goes through this.
 * The words and numbers are the engine's own table, which the lever manifest carries as `stops` (`vocabulary.ts`,
 * `SLIDER_STOPS`). The brand is never rewritten: the word stays in the brief until someone moves the slider.
 */
import { leverManifest } from '@prism3/engine';

export const stopNumber = (key: string, v: unknown): number =>
  (typeof v === 'string' ? leverManifest.find((l) => l.key === key)?.stops?.[v] : undefined) ?? Number(v);
