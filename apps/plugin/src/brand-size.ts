/**
 * #6020: A BRAND TOO LARGE TO STORE, refused before Theme writes anything.
 *
 * The file keeps the brand as one shared-data entry (`persist-figma.ts`), and Figma throws on an entry over 100 kB. The save
 * comes last, so a brand with a very large icon set had every variable written and then was not kept: a new file reopened
 * as if it had no brand. Its own file, not `persist-figma.ts`: the component executor reads that one.
 */
import { serializeBrandInput, type BrandInput } from '@prism3/engine';
import { utf8Bytes } from './agent-protocol';
import { KEY, NS } from './persist-figma';

/** The most one entry holds, its namespace, key and value together. */
const ENTRY_MAX = 100_000;
/** What the brand takes, and what its icons take of that, in bytes. */
export type BrandSize = { readonly bytes: number; readonly icons: number; readonly max: number };

/** The size of a brand the file can't store, or null when it fits. */
export const brandTooLarge = (input: BrandInput): BrandSize | null => {
  const bytes = utf8Bytes(NS) + utf8Bytes(KEY) + utf8Bytes(serializeBrandInput(input));
  return bytes > ENTRY_MAX ? { bytes, icons: input.icons ? utf8Bytes(JSON.stringify(input.icons)) : 0, max: ENTRY_MAX } : null;
};

/** The refusal, one plain line. DRAFT, except its closing "then run Update file again" (approved by the owner, 2027-01-01). It names the icons when they are most of the brand. */
export const brandSizeLine = (s: BrandSize): string => {
  const kb = (n: number): string => `${Math.ceil(n / 1000).toLocaleString('en-US')} kB`;
  const icons = s.icons > s.bytes / 2;
  return `This brand is ${kb(s.bytes)}, and Figma stores at most ${kb(s.max)} for it in a file.${icons ? ` Its icons take ${kb(s.icons)}.` : ''} Nothing was written. ${icons ? 'Use fewer or simpler icons' : 'Make the brand smaller'}, then run Update file again.`;
};
