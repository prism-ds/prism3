/**
 * WORK KEPT FROM AN EARLIER SESSION OF THE PLUGIN (Q5976.4.5, owner decision A, 2026-12-23): what the panel sends to be kept
 * on this computer, and what it says when that comes back. `apps/plugin/src/kept-edits.ts` holds the storage, its limits and
 * which file a set belongs to. Pure: `main.ts` holds the offers and draws them in the strip.
 */
import type { BrandInput } from '@prism3/engine';
import { isSaved, provenanceOf, type Origin, type Provenance } from '../provenance';
import { savedFrom } from './reset-brand';

/** The brand part: the last brand that worked, where it came from, and the brand the file held then (null: none). */
export type KeptBrand = { readonly input: BrandInput; readonly origin: Origin; readonly baseline: BrandInput; readonly held: BrandInput | null };
/** What Start held: a pasted brief not loaded, and a file review with choices in it (`shell/start-area.ts`). */
export type KeptStart = { readonly paste?: string; readonly review?: unknown };
export type KeptWork = { readonly at: number; readonly file: string; readonly brand?: KeptBrand; readonly start?: KeptStart };
/** One set as the main thread hands it back. `sure`: kept for this file under this name. */
export type Offer = KeptWork & { readonly sure: boolean };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** The sets worth offering, over the brand the file holds now. One whose brand is already in the file has nothing in it to
 *  bring back, unless Start held something too. */
export const offersOf = (raw: readonly unknown[], fileHolds: BrandInput | null): Offer[] => raw.filter(isObj).flatMap((s) => {
  const b = isObj(s.brand) && isObj(s.brand.input) && isObj(s.brand.origin) && isObj(s.brand.baseline) ? s.brand as unknown as KeptBrand : undefined;
  const brand = b && !isSaved(b.input, fileHolds) ? b : undefined;
  const start = isObj(s.start) && (s.start.paste || s.start.review) ? s.start as KeptStart : undefined;
  return brand || start ? [{ at: Number(s.at), file: String(s.file), sure: s.sure === true, ...(brand ? { brand } : {}), ...(start ? { start } : {}) }] : [];
});

/** The kept brand, ready to open: migrated as the file's own is, with the edits counted against what the file holds now, or
 *  against what they were first counted against when it holds none. Null when this build can't open it. */
export const openable = (b: KeptBrand, fileHolds: BrandInput | null): { input: BrandInput; provenance: Provenance } | null => {
  const input = savedFrom(b.input);
  if (!input) return null;
  const from = savedFrom(b.baseline);
  return { input, provenance: fileHolds ? provenanceOf({ kind: 'file' }, fileHolds) : from ? provenanceOf(b.origin, from) : provenanceOf({ kind: 'file' }, input) };
};

/** The strip's words. DRAFT for the owner. */
const when = (at: number): string => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const list = (words: readonly string[]): string => words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
export const KEPT_COPY = {
  line: (o: Offer, fileHolds: BrandInput | null, fileName: string): string => {
    const parts = [...(o.brand ? ['theme edits'] : []), ...(o.start?.paste ? ['a pasted design.md'] : []), ...(o.start?.review ? ['a file review’s choices'] : [])];
    const what = list(parts), one = parts.length === 1 && !!o.start?.paste;
    const held = o.brand ? o.brand.held : null;
    const moved = !!o.brand && (held ? !isSaved(held, fileHolds) : fileHolds !== null);
    return `${what[0]!.toUpperCase()}${what.slice(1)} from ${when(o.at)} ${one ? 'is' : 'are'} kept on this computer and not in this file.`
      + (o.sure ? '' : o.file === fileName ? ` Another file named “${o.file}” may be where ${one ? 'it was' : 'they were'} made.` : ` Made in “${o.file}”.`)
      + (o.file === fileName && moved ? ' The file’s theme has changed since.' : '');
  },
  more: 'Prism3 keeps work that isn’t in the file for 30 days, on this computer only.',
  open: 'Bring back',
  discard: 'Discard',
  later: 'Not now',
  discarded: (o: Offer): string => `Discarded what was kept from ${when(o.at)}.`,
  undo: 'Undo',
  close: 'Close',
  cantOpen: (o: Offer): string => `This version of Prism3 can’t open the theme edits kept from ${when(o.at)}. Download them as design.md.`,
  none: 'This computer isn’t keeping your unsaved work. Update the file, or download design.md, before you close Prism3.',
  noReview: 'This file review is too large to keep on this computer. Finish it, or export the draft, before you close Prism3.',
} as const;
