/**
 * REMAP'S MATCHES THAT WERE NEVER APPLIED, WITH NO DOM (#5563, R5 A): what is kept on this computer as somebody matches, what the
 * page offers when they come back, and what of it still fits a fresh scan. `apps/plugin/src/kept-edits.ts` holds the storage, its
 * days, its size and which file an entry belongs to. The page is `shell/remap.ts`.
 *
 *   · IT IS ONLY EVER OFFERED. Continue scans the same layers again first, since they may have changed, and then fills in what
 *     was matched. A match comes back under the rule a saved one does (`matchRows`): only where its role is still what it was.
 *     What doesn't fit is counted and said.
 *   · WHAT A STOPPED SCAN DIDN'T REACH IS KEPT, and said as that: nothing shows that it no longer fits. An answer on the shorter list
 *     keeps it too, and a run of that list leaves it here.
 *   · ONE FOR EACH FRAME. New matches on the same layers take the place of the ones left there before.
 *   · KEPT WHEN SOMEBODY DECIDED SOMETHING. A list that only shows what the file already holds is nothing to lose.
 *   · A TICK TAKEN OFF LOSES NOTHING. A match in a category that is off, or on hidden or locked layers since left out, is kept and
 *     counted with the rest, and handed to the next scan of the same layers.
 *   · It goes when a run has changed a layer, when it is discarded, or after its days.
 */
import { rowNow, rowOf, keepOf, matchRows, type FoundKey, type Include, type LayerScan, type MatchRow, type MatchTargets, type Picks, type SavedMatch } from './remap';
import { SCOPES, type Scope } from './scan-scope';

/** What a scan read, to read it again: the same layers, whatever is selected by then. */
export type ReadAgain = { from: 'whole-file' } | { from: 'ids'; ids: string[] };
export const readAgain = (scan: LayerScan): ReadAgain => (scan.scope.from === 'whole-file' ? { from: 'whole-file' } : { from: 'ids', ids: scan.scope.ids });

/** What somebody had decided about one scan. `skips` are rows by key, and `count` the matches its page showed. */
export type Left = {
  readonly v: 1; readonly at: number; readonly file: string; readonly name: string; readonly scope: Scope; readonly read: ReadAgain;
  readonly include: Include; readonly off: readonly FoundKey[]; readonly auto: boolean; readonly matches: readonly SavedMatch[]; readonly skips: readonly string[]; readonly count: number;
};
/** Matches and skips a stopped scan read no layer for. `held`: nothing had been decided that the file doesn't hold, so they start no
 *  entry of their own. */
export type Unread = Pick<Left, 'matches' | 'skips'> & { readonly held?: boolean };
type Decided = { readonly asked: { readonly scope: Scope; readonly name: string }; readonly scan: LayerScan; readonly include: Include; readonly rows: readonly MatchRow[]; readonly wide: readonly MatchRow[]; readonly off: ReadonlySet<FoundKey>; readonly picks: Picks; readonly auto: boolean; readonly unread: Unread;
  /** The matches the scan began with, the entry's and the file's (`keepOf`). */
  readonly had: readonly SavedMatch[] };

/** Hidden and locked layers both let in: every row a scan can have. */
export const WIDE: Include = { hidden: true, locked: true };
/** The rows only `wide` has: they are not on the list, so Auto match says nothing of them. */
const outside = (rows: readonly MatchRow[], wide: readonly MatchRow[]): MatchRow[] => { const has = new Set(rows.map((r) => r.key)); return wide.filter((r) => !has.has(r.key)); };
/** A list's rows, and after them the ones only `wide` has. */
export const allOf = (rows: readonly MatchRow[], wide: readonly MatchRow[]): MatchRow[] => [...rows, ...outside(rows, wide)];

/** What has been decided: the list's own, whatever is ticked, and what a stopped scan didn't reach, unless its row has turned up since and has an answer. */
export const decidedOf = (s: Pick<Decided, 'rows' | 'wide' | 'picks' | 'auto' | 'include' | 'off' | 'unread' | 'had'>): Pick<Left, 'matches' | 'skips' | 'include' | 'off' | 'auto'> => {
  const matches = [...keepOf(s.rows, s.picks, s.auto, s.had), ...keepOf(outside(s.rows, s.wide), s.picks, false, s.had)], skips = allOf(s.rows, s.wide).filter((r) => s.picks.get(r.key) === null).map((r) => r.key), has = new Set([...matches.map(rowOf), ...skips]);
  return { matches: [...matches, ...s.unread.matches.filter((m) => !has.has(rowOf(m)))], skips: [...skips, ...s.unread.skips.filter((k) => !has.has(k))], include: s.include, off: [...s.off], auto: s.auto };
};

/** What a stopped scan didn't reach, once the list has an answer: a row given one now goes by that from then on, though only a hidden
 *  layer of it was read. */
export const unreached = (s: Pick<Decided, 'unread' | 'picks'>): Unread => ({ ...s.unread, matches: s.unread.matches.filter((m) => !s.picks.has(rowOf(m))) });

/** What a list began with, once it lets other layers in or leaves some out: what has been decided so far takes its place there. */
export const hadNow = (s: Parameters<typeof decidedOf>[0]): SavedMatch[] => {
  const id = (m: SavedMatch): string => `${rowOf(m)}|${m.role}`, now = decidedOf(s).matches, has = new Set(now.map(id));
  return [...now, ...s.had.filter((m) => !has.has(id(m)))];
};

/** What to keep of a list, or null when it holds nothing that isn't in the file already. */
export const leftOf = (s: Decided, at: number): Omit<Left, 'file'> | null => {
  const same = (auto: boolean) => (r: MatchRow): boolean => { const to = s.picks.has(r.key) ? s.picks.get(r.key) : rowNow(r, s.picks, auto).picked?.id; return to === undefined || to === r.saved; };
  if ((s.unread.held || !s.unread.matches.length) && s.rows.every(same(s.auto)) && outside(s.rows, s.wide).every(same(false))) return null;
  const own = decidedOf(s), count = own.matches.length;
  if (!count) return null;
  return { v: 1, at, name: s.asked.name, scope: s.asked.scope, read: readAgain(s.scan), count, ...own };
};

/** What was left, over a fresh scan's `rows` (`allOf`): each match that still fits and each skip, how many matches don't, and, of a scan that was
 *  stopped, the ones it read no layer for. */
export const leftBack = (left: Pick<Left, 'matches' | 'skips' | 'include'>, scan: LayerScan, own: ReadonlySet<string>, targets: MatchTargets | null, rows: readonly MatchRow[]): { picks: Picks; lost: number; unread: Unread } => {
  // After a stopped scan a match answers only for what was read: its value may be on a row that was too, and nobody matched that one.
  const read = new Set(rows.map((r) => r.key)), from = scan.partial ? left.matches.filter((m) => read.has(rowOf(m))) : left.matches;
  const shown = matchRows(scan, own, targets, left.include, from), fits = new Map(allOf(shown, matchRows(scan, own, targets, WIDE, from)).map((r) => [r.key, r.saved]));
  const picks = new Map<string, string | null>();
  for (const r of rows) {
    const to = fits.get(r.key);
    if (left.skips.includes(r.key)) picks.set(r.key, null);
    else if (to) picks.set(r.key, to);
  }
  // A match is back on a row of its own, or, in a whole scan, on another of the same value: its layers may be told apart another way now.
  const id = (m: Pick<SavedMatch, 'group' | 'value' | 'role'>): string => JSON.stringify([m.group, m.value, m.role]), on = keepOf(rows, picks, false, []), got = new Set(on.map(id)), there = new Set(on.map((m) => rowOf(m) + id(m)));
  const missing = left.matches.filter((m) => (scan.partial || !got.has(id(m))) && !there.has(rowOf(m) + id(m)));
  // Only a hidden or locked layer of its row was read, and it doesn't fit that one: the layers it was made for weren't reached.
  const listed = new Set(shown.map((r) => r.key));
  const unread = scan.partial ? { matches: missing.filter((m) => !listed.has(rowOf(m))), skips: left.skips.filter((k) => !read.has(k)) } : { matches: [], skips: [] };
  return { picks, lost: missing.length - unread.matches.length, unread };
};

/** One entry as the page lists it. `from`: the file it was made in when that isn't surely this one, and whether that has this one's
 *  name; such an entry can't be deleted from here, only put aside (`kept-edits.ts`). `gone`: just discarded, or put aside. */
export type LeftEntry = { readonly key: string; readonly left: Left; readonly from: { readonly file: string; readonly same: boolean } | null; readonly gone: boolean };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** An entry another session kept, or null when this build can't read it: it is then never offered, and never answered. */
const leftFrom = (x: unknown): { key: string; sure: boolean; left: Left } | null => {
  if (!isObj(x) || x.v !== 1 || typeof x.key !== 'string' || typeof x.file !== 'string' || typeof x.name !== 'string' || typeof x.at !== 'number' || typeof x.count !== 'number') return null;
  const r = x.read, i = x.include;
  if (!SCOPES.includes(x.scope as Scope) || !isObj(r) || !(r.from === 'whole-file' || (r.from === 'ids' && Array.isArray(r.ids))) || !isObj(i)) return null;
  if (![x.off, x.matches, x.skips].every(Array.isArray) || !(x.matches as unknown[]).every((m) => isObj(m) && Array.isArray(m.gave))) return null;
  return { key: x.key, sure: x.sure === true, left: x as unknown as Left };
};

export type LeftBook = {
  /** What other sessions left, and the key this session's own start with. */
  readonly hear: (m: { file: string; session: string; sets: readonly unknown[] }) => void;
  readonly list: () => LeftEntry[];
  /** Keep `left` as `key`, or as a new entry; null lets `key` go. The entry's key, or null. */
  readonly keep: (key: string | null, left: Omit<Left, 'file'> | null) => string | null;
  /** Its matches are in the file, or its place is taken. */
  readonly drop: (key: string | null) => void;
  /** Take one off the list, until it is put back or the list is left (`settle`). */
  readonly discard: (key: string) => void;
  readonly putBack: () => void;
  readonly settle: () => void;
  /** What the main thread is told; null until this session has its key. */
  readonly state: () => { own: Record<string, Left>; gone: string[] } | null;
};
export const createLeftBook = (): LeftBook => {
  let session: string | null = null, file = '', made = 0;
  const own = new Map<string, Left>();
  const offers = new Map<string, { sure: boolean; left: Left }>();
  const gone = new Set<string>();
  let thrown: string | null = null;
  const same = (a: ReadAgain, b: ReadAgain): boolean => JSON.stringify(a) === JSON.stringify(b);
  const drop = (key: string | null): void => { if (key === null) return; if (!own.delete(key) && offers.has(key)) gone.add(key); };
  const settle = (): void => { const k = thrown; thrown = null; drop(k); };
  return {
    drop, settle,
    hear: (m) => {
      session ??= m.session;
      file = m.file;
      for (const o of m.sets.map(leftFrom)) if (o) offers.set(o.key, o);
      // One of this session's took the place of an offer that hadn't come yet.
      for (const l of own.values()) for (const [k, o] of offers) if (o.sure && same(o.left.read, l.read)) gone.add(k);
    },
    list: () => [
      ...[...own].map(([key, left]) => ({ key, left, from: null, gone: key === thrown })),
      ...[...offers].filter(([key]) => !gone.has(key)).map(([key, o]) => ({ key, left: o.left, from: o.sure ? null : { file: o.left.file, same: o.left.file === file }, gone: key === thrown })),
    ].sort((a, b) => b.left.at - a.left.at),
    keep: (key, left) => {
      if (!left) { drop(key); return null; }
      const at = key !== null && own.has(key) ? key : `.${++made}`;
      if (at !== key) {
        for (const [k, l] of [...own]) if (same(l.read, left.read)) own.delete(k);
        for (const [k, o] of offers) if (k === key || (o.sure && same(o.left.read, left.read))) gone.add(k);
      }
      own.set(at, { ...left, file });
      return at;
    },
    discard: (key) => { settle(); thrown = key; },
    putBack: () => { thrown = null; },
    state: () => (session === null ? null : {
      own: Object.fromEntries([...own].filter(([k]) => k !== thrown).map(([k, l]) => [`${session}${k}`, { ...l, file }])),
      gone: [...gone, ...(thrown !== null && offers.has(thrown) ? [thrown] : [])],
    }),
  };
};
