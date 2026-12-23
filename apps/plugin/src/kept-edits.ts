/**
 * WORK NOT IN THE FILE YET, KEPT ON THIS COMPUTER (Q5976.4.5, owner decision A, 2026-12-23).
 *
 * Closing a Figma plugin ends it: `figma.on('close')` can't wait, ask or cancel (`agent-run-notice.ts`). So the panel sends
 * its unsaved work as the person works (`keep-edits`), this module keeps it in `figma.clientStorage`, which is per person
 * and per computer, and the next time the file is opened the panel offers it (`kept-edits`). It is never applied by itself,
 * and never written to the file.
 *
 * WHICH FILE. Figma gives a public plugin no file id. A file Prism3 has written to can carry a random one in its plugin
 * data (`prism3:file-id`, `main.ts`), and a duplicate carries the same one. A file with none is known by its name, because
 * a session that has written nothing to a file writes no id to it (#4720). So a set found under a name, or kept in a file
 * of another name, is marked `sure: false`, and the panel says where it was made.
 *
 * LIMITS. A set is dropped `KEEP_DAYS` after its last edit, and the offer says so. One file's work can take `KEEP_BYTES`;
 * Figma gives a plugin 5 MB in all. Over it, the file review's scan is left out first, and the panel is told what was not
 * kept, so it never passes for kept.
 *
 * Pure over `KeptStore`, so `test-kept-edits.ts` runs it over a map.
 */

/** The slice of `figma.clientStorage` this reads and writes. */
export interface KeptStore {
  getAsync(key: string): Promise<unknown>;
  setAsync(key: string, value: unknown): Promise<void>;
  deleteAsync(key: string): Promise<void>;
  keysAsync?(): Promise<string[]>;
}
/** One session's unsaved work. `brand` and `start` are the panel's own, read back by it (`state/kept-work.ts`). */
export type KeptSet = { readonly at: number; readonly file: string; readonly brand?: unknown; readonly start?: { readonly paste?: string; readonly review?: unknown } };
/** What the last write kept: everything, all but the file review, or nothing. */
export type Kept = 'all' | 'no-review' | 'none';

export const KEEP_DAYS = 30;
export const KEEP_BYTES = 1_000_000;
const PREFIX = 'prism3:kept-edits:';
const DAY = 86_400_000;

const isSet = (v: unknown): v is KeptSet => !!v && typeof v === 'object'
  && Number.isFinite((v as KeptSet).at) && typeof (v as KeptSet).file === 'string';
const setsIn = (v: unknown, now: number): KeptSet[] => (Array.isArray(v) ? v.filter(isSet) : []).filter((s) => now - s.at < KEEP_DAYS * DAY);
const withoutReview = (s: KeptSet): KeptSet => {
  const { start, ...rest } = s;
  return start?.paste ? { ...rest, start: { paste: start.paste } } : rest;
};
const size = (v: unknown): number => JSON.stringify(v).length;

export type KeptEdits = {
  /** What was kept for this file, newest first. `ok` is false when the storage could not be read. */
  readonly read: () => Promise<{ sets: Array<KeptSet & { sure: boolean }>; ok: boolean }>;
  /** Keep exactly `sets` for this file, newest first; none clears it. Writes run in order, and only the latest one waiting. */
  readonly keep: (sets: readonly unknown[]) => Promise<Kept>;
};

export const createKeptEdits = (store: KeptStore, file: { id: () => string | null; name: () => string; now: () => number }): KeptEdits => {
  const byName = (): string => `${PREFIX}name:${file.name()}`;
  /** Sets read from under this file's name. Another file can have that name, so they stay under it. */
  const named = new Map<number, string>();
  /** The keys this session has written, so one that ends up empty is removed. */
  const wrote = new Set<string>();
  let last: Promise<unknown> = Promise.resolve();
  let turn = 0;
  let was: Kept = 'all';

  const write = async (sets: readonly KeptSet[]): Promise<Kept> => {
    const id = file.id();
    const here = id ? `${PREFIX}id:${id}` : byName();
    const at = new Map<string, KeptSet[]>([[here, []]]);
    for (const k of wrote) at.set(k, []);
    for (const s of sets) { const k = named.get(s.at) ?? here; at.set(k, [...(at.get(k) ?? []), s]); }
    let kept: Kept = 'all';
    for (const [key, all] of at) {
      if (!all.length) { await store.deleteAsync(key); wrote.delete(key); continue; }
      let fits = all;
      if (size(fits) > KEEP_BYTES) { fits = all.map(withoutReview); kept = 'no-review'; }
      if (size(fits) > KEEP_BYTES) return 'none';
      await store.setAsync(key, fits);
      wrote.add(key);
    }
    return kept;
  };

  return {
    read: async () => {
      const now = file.now();
      try {
        // Work past its days goes, whichever file it was made in.
        for (const key of (await store.keysAsync?.() ?? []).filter((k) => k.startsWith(PREFIX))) {
          if (!setsIn(await store.getAsync(key), now).length) await store.deleteAsync(key);
        }
        const id = file.id(), name = byName();
        const own = id ? setsIn(await store.getAsync(`${PREFIX}id:${id}`), now) : [];
        const same = setsIn(await store.getAsync(name), now);
        for (const s of same) named.set(s.at, name);
        if (own.length) wrote.add(`${PREFIX}id:${id}`);
        if (same.length) wrote.add(name);
        const sets = [...own.map((s) => ({ ...s, sure: s.file === file.name() })), ...same.map((s) => ({ ...s, sure: false }))];
        return { sets: sets.sort((a, b) => b.at - a.at), ok: true };
      } catch { return { sets: [], ok: false }; }
    },
    keep: (raw) => {
      const mine = ++turn;
      const sets = raw.filter(isSet);
      const done = last.then(async () => {
        if (mine !== turn) return was;   // a newer one is waiting behind this
        try { was = await write(sets); } catch { was = 'none'; }
        return was;
      });
      last = done;
      return done;
    },
  };
};
