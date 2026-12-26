/**
 * WORK NOT IN THE FILE YET, KEPT ON THIS COMPUTER (Q5976.4.5, owner decision A, 2026-12-23).
 *
 * Closing a Figma plugin ends it: `figma.on('close')` can't wait, ask or cancel (`agent-run-notice.ts`). So the panel sends
 * its unsaved work as the person works (`keep-edits`), this module keeps it in `figma.clientStorage`, which is per person
 * and per computer, and the next time the file is opened the panel offers it (`kept-edits`). It is never applied by itself,
 * and never written to the file.
 *
 * ONE ENTRY A SESSION. Each opening of the plugin writes under a key of its own, so two windows never write over each
 * other's work, and one that failed to read has nothing to wipe. Another session's entry is only ever changed by an answer to
 * its offer (`gone`), and only while it is still what was offered: a window still open can have saved since.
 *
 * WHICH FILE. Figma gives a public plugin no file id. A file Prism3 has written to can carry a random one in its plugin
 * data (`prism3:file-id`, `main.ts`), and a duplicate carries the same one. A file with none is known by its name, because
 * a session that has written nothing to a file writes no id to it (#4720). So work found by its name, or made in a file of
 * another name, is marked `sure: false`, and the panel says where it was made. Such work may still be another file's, so an
 * answer here never deletes it: it only stops being offered in this file (`not`, this file's id, or its name in a duplicate).
 *
 * LIMITS. An entry is dropped `KEEP_DAYS` after its last edit, and the offer says so. One can take `KEEP_BYTES`; Figma
 * gives a plugin 5 MB in all. Over it, the file review's scan is left out first, and the panel is told what was not kept,
 * so it never passes for kept. An entry in a form this build doesn't know is left as it is until its days are up.
 *
 * Pure over `KeptStore`, so `test-kept-edits.ts` runs it over a map.
 */

/** The slice of `figma.clientStorage` this reads and writes. */
export interface KeptStore {
  getAsync(key: string): Promise<unknown>;
  setAsync(key: string, value: unknown): Promise<void>;
  deleteAsync(key: string): Promise<void>;
  keysAsync(): Promise<string[]>;
}
/** One session's unsaved work. What it holds beside `at` and `file` is the panel's own (`state/kept-work.ts`). */
type Entry = { readonly at: number; readonly file: string; readonly id?: string | null; readonly not?: readonly string[]; readonly start?: { readonly paste?: string; readonly review?: unknown } };
export type KeptOffer = Entry & { readonly key: string; readonly sure: boolean };
/** What the last write kept: everything, all but the file review, or nothing. */
export type Kept = 'all' | 'no-review' | 'none';

export const KEEP_DAYS = 30;
export const KEEP_BYTES = 1_000_000;
export const EDITS_PREFIX = 'prism3:kept-edits:';
/** #5563: Remap's matches that were never applied, kept by the same rules under their own keys (`state/remap-left.ts` in Studio). */
export const REMAP_PREFIX = 'prism3:remap-left:';
const DAY = 86_400_000;

const entryOf = (v: unknown): Entry | null => (!!v && typeof v === 'object' && Number.isFinite((v as Entry).at) && typeof (v as Entry).file === 'string' ? v as Entry : null);
const withoutReview = (e: Entry): Entry => {
  const { start, ...rest } = e;
  return start?.paste ? { ...rest, start: { paste: start.paste } } : rest;
};

export type KeptEdits = {
  /** What other sessions kept for this file, newest first. `ok` is false when some of it could not be read. */
  readonly read: () => Promise<{ sets: KeptOffer[]; ok: boolean }>;
  /** This session's whole state: its own work, by key, and the keys of the offers that have been answered. Calling it again
   *  with a key no longer answered puts that entry back. Runs in order, and only the latest one waiting. */
  readonly keep: (own: Readonly<Record<string, unknown>>, gone: readonly string[]) => Promise<Kept>;
};

export const createKeptEdits = (store: KeptStore, file: { id: () => string | null; name: () => string; now: () => number }, session: string, prefix: string = EDITS_PREFIX): KeptEdits => {
  /** The other sessions' entries, as they were offered. */
  const offered = new Map<string, Entry>();
  const answered = new Set<string>();
  /** What this session has written, by key, as text. */
  const wrote = new Map<string, string>();
  let last: Promise<unknown> = Promise.resolve();
  let turn = 0;
  let was: Kept = 'all';

  const isSure = (e: Entry): boolean => !!e.id && e.file === file.name();
  const keepOwn = async (own: Readonly<Record<string, unknown>>): Promise<Kept> => {
    let kept: Kept = 'all';
    for (const [key, raw] of Object.entries(own)) {
      const e = entryOf(raw);
      if (!e || !key.startsWith(session)) continue;
      let fits: Entry = { ...e, id: file.id() };
      if (JSON.stringify(fits).length > KEEP_BYTES) { fits = withoutReview(fits); if (kept === 'all') kept = 'no-review'; }
      const text = JSON.stringify(fits);
      if (text.length > KEEP_BYTES) { kept = 'none'; continue; }
      if (wrote.get(key) !== text) { await store.setAsync(prefix + key, fits); wrote.set(key, text); }
    }
    for (const key of [...wrote.keys()]) if (!(key in own)) { await store.deleteAsync(prefix + key); wrote.delete(key); }
    return kept;
  };
  const answer = async (gone: readonly string[]): Promise<void> => {
    for (const [key, e] of offered) {
      if (gone.includes(key) === answered.has(key)) continue;
      const at = prefix + key, there = entryOf(await store.getAsync(at));
      if (answered.has(key)) { if (!there || there.at === e.at) await store.setAsync(at, e); answered.delete(key); continue; }
      const here = e.id ? file.name() : file.id();
      if (there?.at === e.at) {
        if (isSure(e)) await store.deleteAsync(at);
        else if (here) await store.setAsync(at, { ...there, not: [...(there.not ?? []), here] });
        else continue;   // nothing yet tells this file from another of its name, so it is asked about again
      }
      answered.add(key);
    }
  };

  return {
    read: async () => {
      const now = file.now(), id = file.id(), name = file.name();
      let ok = true;
      /** Once more each, since a storage that is busy answers the second time. */
      const twice = async <T>(f: () => Promise<T>): Promise<T | null> => { try { return await f(); } catch { try { return await f(); } catch { ok = false; return null; } } };
      for (const at of (await twice(() => store.keysAsync()) ?? []).filter((k) => k.startsWith(prefix))) {
        const e = entryOf(await twice(() => store.getAsync(at)));
        const key = at.slice(prefix.length);
        if (!e || key.startsWith(session)) continue;
        // Work past its days goes, whichever file it was made in.
        if (now - e.at >= KEEP_DAYS * DAY) { await twice(() => store.deleteAsync(at)); continue; }
        if (![id, name].some((x) => x && e.not?.includes(x)) && (e.id ? e.id === id : e.file === name)) offered.set(key, e);
      }
      const sets = [...offered].map(([key, e]) => ({ ...e, key, sure: isSure(e) }));
      return { sets: sets.sort((a, b) => b.at - a.at), ok };
    },
    keep: (own, gone) => {
      const mine = ++turn;
      const done = last.then(async () => {
        if (mine !== turn) return was;   // a newer one is waiting behind this
        // This session's own work first: an offer brought back is let go only once the work holding it is safe.
        try { was = await keepOwn(own); if (was !== 'none') await answer(gone); } catch { was = 'none'; }
        return was;
      });
      last = done;
      return done;
    },
  };
};
