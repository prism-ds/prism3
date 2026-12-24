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
/** `from`: the kept work this was brought back from, each as its key and the time it was read (`stamp`), so that copy isn't
 *  offered beside it. What its window saved since is newer work of its own. */
export type KeptWork = { readonly v: 1; readonly at: number; readonly file: string; readonly from?: readonly string[]; readonly brand?: KeptBrand; readonly start?: KeptStart };
/** One entry as the main thread hands it back. `sure`: made in this file, under this name. */
export type Offer = KeptWork & { readonly key: string; readonly sure: boolean };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** The entries this build can read. One it can't, such as a newer version's, is never offered and never answered, so it
 *  stays where it is. */
export const offersOf = (raw: readonly unknown[]): Offer[] => raw.filter(isObj).flatMap((s) => {
  const b = s.brand, w = s.start;
  if (s.v !== 1 || typeof s.key !== 'string' || (!b && !w)) return [];
  if (b && !(isObj(b) && isObj(b.input) && isObj(b.origin) && isObj(b.baseline))) return [];
  if (w && !(isObj(w) && (w.paste || w.review))) return [];
  return [{ v: 1 as const, key: s.key, at: Number(s.at), file: String(s.file), sure: s.sure === true, from: Array.isArray(s.from) ? s.from.map(String) : [],
    ...(b ? { brand: b as unknown as KeptBrand } : {}), ...(w ? { start: w as KeptStart } : {}) }];
});

/**
 * WHAT HAS BECOME OF EACH OFFER in this session. Kept work leaves the storage in three ways only: it is discarded, Update file
 * has written it, or the file it was surely made in already holds it. Bringing it back is none of these: until then its entry
 * stays, so Undo load, a load over it, or closing the plugin finds it again.
 */
export type KeptBook = {
  readonly hear: (offers: readonly Offer[], session: string) => void;
  /** The offer to draw, over what the file holds and what is on screen. */
  readonly next: (fileHolds: BrandInput | null, onScreen: BrandInput) => Offer | undefined;
  readonly later: (o: Offer) => void;
  readonly discard: (o: Offer) => void;
  /** The last one discarded, until it is undone or closed. */
  readonly discarded: () => Offer | null;
  readonly undoDiscard: () => void;
  readonly closeDiscarded: () => void;
  /** `o` is on screen now, and what this session keeps comes from it. */
  readonly opened: (o: Offer) => void;
  /** The brand on screen was replaced: a brand brought back is on offer again. */
  readonly replaced: () => void;
  /** What the work on screen comes from, as `stamp` names it; `wrote` ends it, once Update file has written that work. */
  readonly from: () => string[];
  readonly wrote: (from: readonly string[]) => void;
  /** Keep this session's own work that is about to leave the screen as an entry of its own, for the next opening. */
  readonly aside: (w: KeptWork) => string;
  /** That work is back on screen (Undo load). */
  readonly back: (key: string) => void;
  /** What the storage should hold: this session's entries, and the offers answered. */
  readonly state: (now: KeptWork | null) => { own: Record<string, KeptWork>; gone: string[] };
};
export const createKeptBook = (): KeptBook => {
  let offers: readonly Offer[] = [], mine = '', n = 0, last: { offer: Offer; keys: string[] } | null = null;
  /** An entry as it was read: a window still open can have saved the same key since. */
  const stamp = (o: Offer): string => `${o.key}@${o.at}`;
  const later = new Set<string>(), gone = new Set<string>(), open = new Map<string, Offer>(), kept = new Map<string, KeptWork>();
  const from = (): string[] => [...new Set([...open.values()].flatMap((o) => [stamp(o), ...(o.from ?? [])]))];
  /** The older copies of `o` that are surely this file's too. */
  const older = (o: Offer): string[] => offers.filter((x) => x.sure && o.from?.includes(stamp(x))).map((x) => x.key);
  return {
    hear: (os, session) => { offers = os; mine = session; for (const o of os) if (o.sure) for (const k of older(o)) gone.add(k); },
    next: (fileHolds, onScreen) => offers.find((o) => {
      if (gone.has(o.key) || later.has(o.key) || open.has(o.key) || from().includes(stamp(o))) return false;
      if (offers.some((x) => !gone.has(x.key) && x.from?.includes(stamp(o)))) return false;
      if (!o.brand || o.start) return true;
      // Work the file holds is finished with only when it is surely this file's: another of the same name still needs its own.
      if (isSaved(o.brand.input, fileHolds)) { if (o.sure) gone.add(o.key); return false; }
      return !isSaved(o.brand.input, onScreen);
    }),
    later: (o) => { later.add(o.key); },
    discard: (o) => { last = { offer: o, keys: [o.key, ...older(o)].filter((k) => !gone.has(k)) }; for (const k of last.keys) gone.add(k); },
    discarded: () => last?.offer ?? null,
    undoDiscard: () => { for (const k of last?.keys ?? []) gone.delete(k); last = null; },
    closeDiscarded: () => { last = null; },
    opened: (o) => { open.set(o.key, o); },
    replaced: () => { for (const [k, o] of open) if (o.brand) open.delete(k); },
    from,
    wrote: (keys) => { for (const o of offers) if (keys.includes(stamp(o))) { gone.add(o.key); open.delete(o.key); } },
    aside: (w) => { const k = `${mine}-${++n}`; kept.set(k, w); return k; },
    back: (k) => { kept.delete(k); },
    state: (now) => ({
      own: Object.fromEntries([...(now ? [[mine, { ...now, from: from() }] as const] : []), ...kept]),
      gone: [...gone],
    }),
  };
};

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
  notRead: 'Prism3 couldn’t read the work kept on this computer. It is still there: close Prism3 and open it again.',
  cantOpen: (o: Offer): string => `This version of Prism3 can’t open the theme edits kept from ${when(o.at)}. Download them as design.md.`,
  none: 'This computer isn’t keeping your unsaved work. Update the file, or download design.md, before you close Prism3.',
  noReview: 'This file review is too large to keep on this computer. Finish it, or export the draft, before you close Prism3.',
} as const;
