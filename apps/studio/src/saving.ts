/**
 * WHETHER THIS BROWSER IS KEEPING THE BRAND (#6055, #6060): the one place the web Studio opens the browser's storage,
 * reads the saved brand and writes it, and the one that knows whether the last write was kept.
 *
 *   · Site data can be blocked, so that reading `localStorage` throws. `openStore` reads it once and gives null.
 *   · A write can fail (the space is full). The editor goes on, and `state()` says `off` until a write is kept.
 *   · Another tab can have saved since. Every tab writes the whole brand to the same key, so a write then would replace
 *     that tab's work. This tab stops writing and says `other-tab`, until someone chooses which brand to keep.
 *   · The brand a removal took (#4472) is stored beside the brand it was taken from, so it follows the same rule: a tab
 *     that isn't saving leaves the other tab's copy alone, and writes its own once its brand is written.
 *
 * `persist-local.ts` holds the format. Nothing here touches the DOM, so `test-saving.ts` runs two savers over one store.
 */
import { brandTheme, resolvePreview, serializeBrandInput, toDesignMd, type BrandInput } from '@prism3/engine';
import { BRAND_KEY, clearInput, persistInput, REMOVED_KEY, removedEntry, restoreRemoved, restoreSession, type LocalStore, type Removed } from './persist-local';
import type { Origin, Provenance } from './provenance';
import { migrateStoredInput } from './state/legacy-input';
import { resolvedModes } from './state/verdict';

/** The browser's storage, or null when it is blocked: reading the property itself throws then. */
export const openStore = (): LocalStore | null => { try { return window.localStorage; } catch { return null; } };

/** A brand's theme, and what the pages draw from it. */
export type Made = { readonly theme: ReturnType<typeof brandTheme>; readonly rp: ReturnType<typeof resolvePreview> };

/** What the browser holds. `text` is the stored entry as it is, for a brand this build can't open. */
export type Saved =
  | { readonly kind: 'none' }
  | { readonly kind: 'brand'; readonly input: BrandInput; readonly origin: Origin; readonly baseline: BrandInput; readonly notes: readonly string[]; readonly icons: boolean; readonly look: boolean;
    /** `input` as the check worked it out, so opening it doesn't work it out again (#6132). */
    readonly made: Made }
  /** The engine refuses it (#1989). */
  | { readonly kind: 'refused'; readonly input: BrandInput; readonly message: string }
  /** Not a brand this build can read: damaged, or stored by another version (#6060). */
  | { readonly kind: 'unreadable'; readonly text: string };

/** Resolved, the two calls `initSession` makes: `brandTheme` alone lets through a brand `resolvePreview` refuses (#1989).
 *  Throws what the engine refuses it with. */
const make = (b: BrandInput): Made => { const theme = brandTheme(b); return { theme, rp: resolvePreview(theme, undefined, resolvedModes(theme)) }; };

/** The saved brand, ready to open.
 *
 *  #5068: a brand saved before a validation tightened is migrated the way a Figma file's is (#4206, `legacy-input.ts`),
 *  before it is checked. A current brand comes through as the same object, untouched. The baseline is migrated on every
 *  read, on its own and silently: it is only measured against, never shown. A compliant brand beside an old-style baseline
 *  would otherwise lose its baseline to the refusal below, its origin would drop to `file`, and edits made before the
 *  reload would stop counting (#3880; review of #5087, case B).
 *
 *  #3880 (owner decision A): the brand comes back with the origin and baseline it was persisted beside, so a reload changes
 *  nothing about what is dirty: edits made before it still ask before a load replaces them. A baseline the engine now
 *  refuses is not kept: the brand is then its own baseline, origin `file`. */
export const readSaved = (store: LocalStore | null): Saved => {
  let stored: ReturnType<typeof restoreSession>;
  try { stored = store ? restoreSession(store) : null; } catch { return { kind: 'none' }; }
  if (!stored) return { kind: 'none' };
  if ('text' in stored) return { kind: 'unreadable', ...stored };
  const mg = migrateStoredInput(stored.input);
  const input = mg.input as BrandInput;
  const own = stored.baseline === stored.input;
  const baseline = own ? input : migrateStoredInput(stored.baseline).input as BrandInput;
  let kept = own, made: Made;
  // The baseline first: `resolvedModes` holds one theme, and the one opened is the one read next.
  if (!own) try { make(baseline); kept = true; } catch { /* refused: not kept */ }
  try { made = make(input); } catch (e) { return { kind: 'refused', input: stored.input, message: (e as Error).message }; }
  return { kind: 'brand', made, input, origin: kept ? stored.origin : { kind: 'file' }, baseline: kept ? baseline : input, notes: mg.notes, icons: !!mg.icons, look: !!mg.look };
};

/** A saved brand Studio couldn't open, as a file: a refused one as design.md, the format Import reads back, and one this
 *  build can't read as its own text. */
export const savedFile = (s: Extract<Saved, { kind: 'refused' | 'unreadable' }>): readonly [name: string, text: string, mime: string] =>
  s.kind === 'unreadable' ? ['saved-brand.json', s.text, 'application/json'] : briefFile(s.input);
/** A brand as the design.md Import reads back. */
export const briefFile = (input: BrandInput): readonly [name: string, text: string, mime: string] =>
  [`${String(input.id || 'saved-brand').trim().replace(/\s+/g, '-') || 'saved-brand'}.design.md`, toDesignMd(input), 'text/markdown'];

/** `on`: the last write was kept, or there has been none. */
export type SavingState = 'on' | 'off' | 'other-tab';
export type Saver = {
  readonly state: () => SavingState;
  readonly save: (input: BrandInput, provenance: Provenance) => void;
  /** Another tab changed the storage (the browser's `storage` event). */
  readonly heard: () => void;
  /** Open what the other tab saved: read it and, when this build can open it, let this tab save after it. */
  readonly takeOther: () => Saved;
  /** Keep this tab's brand: write it over what the other tab saved. */
  readonly keepMine: (input: BrandInput, provenance: Provenance) => void;
  /** Keep the removed brand this tab offers back, or null once the offer ends (#4472). */
  readonly keepUndo: (r: Removed | null) => void;
  /** The removed brand the store holds, read once as this tab opens. The caller checks it still stands. */
  readonly takeUndo: () => Removed | null;
  /** Clear the saved brand this tab read. One another tab has saved since is left alone. */
  readonly clear: () => void;
};

/** One tab's saver over `store`. `changed` is called when `state` moves. */
export const createSaver = (store: LocalStore | null, changed: () => void): Saver => {
  const held = (): string | null => { try { return store?.getItem(BRAND_KEY) ?? null; } catch { return null; } };
  /** The entry this tab last read or wrote. Anything else in the store is another tab's. */
  let mine = held();
  let state: SavingState = 'on';
  /** The last save another tab's brand held back: written if that brand turns out to be this tab's after all. */
  let missed: readonly [BrandInput, Provenance] | null = null;
  const move = (to: SavingState): void => { if (state !== to) { state = to; changed(); } };
  /** Another tab's brand is in the store. A store another tab cleared holds nothing to replace. */
  const others = (): boolean => { const now = held(); return now !== null && now !== mine; };
  /** #4472: the entry this tab offers back, and the one it last read from or wrote to the store: the only one it removes. */
  let undo: string | null = null;
  let wrote: string | null = null;
  const putUndo = (): void => {
    if (!store) return;
    try {
      const now = store.getItem(REMOVED_KEY);
      if (undo !== null) { if (now !== undo) store.setItem(REMOVED_KEY, undo); }
      else if (wrote !== null && now === wrote) store.removeItem(REMOVED_KEY);
      wrote = undo;
    } catch { /* no room, or blocked: the offer holds for this session only */ }
  };
  const write = (input: BrandInput, provenance: Provenance): void => {
    missed = null;
    const kept = !!store && persistInput(store, input, provenance);
    mine = held();
    if (kept) putUndo();
    move(kept ? 'on' : 'off');
  };
  return {
    state: () => state,
    save: (input, provenance) => {
      // Both tabs holding the same brand is no conflict.
      if (others() && held() !== serializeBrandInput(input)) { missed = [structuredClone(input), provenance]; move('other-tab'); return; }
      write(input, provenance);
    },
    heard: () => {
      if (others()) move('other-tab');
      else if (state === 'other-tab') { if (missed) write(...missed); else { putUndo(); move('on'); } }
    },
    takeOther: () => { const s = readSaved(store); if (s.kind === 'brand') { mine = held(); missed = null; move('on'); } return s; },
    keepMine: write,
    keepUndo: (r) => { undo = r && removedEntry(r); if (state !== 'other-tab' && !others()) putUndo(); },
    takeUndo: () => {
      if (!store) return null;
      const r = restoreRemoved(store);
      if (r) wrote = undo = removedEntry(r);
      return r;
    },
    // Returned before `mine` moves: taken as read, the other tab's brand would be replaced by this tab's next save.
    clear: () => { if (!store || others()) return; clearInput(store); mine = held(); undo = wrote = null; },
  };
};
