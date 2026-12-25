/**
 * REMAP'S MATCHES THAT WERE NEVER APPLIED, WITH NO DOM (#5563, R5 A): what is kept on this computer as somebody matches, what the
 * page offers when they come back, and what of it still fits a fresh scan. `apps/plugin/src/kept-edits.ts` holds the storage, its
 * days, its size and which file an entry belongs to. The page is `shell/remap.ts`.
 *
 *   · THE RECORD COMES FIRST (`Kept`), and the list is drawn from it (`drawn`), never the other way round. An answer is in it from when somebody
 *     matches or skips a row, and only four things take it out: another answer for that row, Clear, Discard, and a run (`afterRun`). A scan, a stopped one, a
 *     tick and closing don't: they change whether a match is on the list, wasn't reached, no longer fits, or is on layers left out.
 *   · IT IS ONLY EVER OFFERED. Continue scans the same layers again first, since they may have changed, and then fills in what
 *     was matched. A match comes back under the rule a saved one does (`savedFor`): only where its role is still what it was.
 *   · ONE FOR EACH FRAME. New matches on the same layers take the place of the ones left there before.
 *   · KEPT WHEN SOMEBODY DECIDED SOMETHING. A list that only shows what the file already holds is nothing to lose.
 */
import { keepOf, rowNow, rowOf, valueOf, type FoundKey, type Include, type LayerScan, type MatchRow, type Picks, type SavedMatch } from './remap';
import { SCOPES, type Scope } from './scan-scope';

/** What a scan read, to read it again: the same layers, whatever is selected by then. */
export type ReadAgain = { from: 'whole-file' } | { from: 'ids'; ids: string[] };
export const readAgain = (scan: LayerScan): ReadAgain => (scan.scope.from === 'whole-file' ? { from: 'whole-file' } : { from: 'ids', ids: scan.scope.ids });

/** What somebody had decided about one scan. `skips` are rows by key, and `count` is the page's (`Drawn`). */
export type Left = {
  readonly v: 1; readonly at: number; readonly file: string; readonly name: string; readonly scope: Scope; readonly read: ReadAgain;
  readonly include: Include; readonly off: readonly FoundKey[]; readonly auto: boolean; readonly matches: readonly SavedMatch[]; readonly skips: readonly string[]; readonly count: number;
};
/** THE RECORD: every match and skip, one for each row, whether or not the list can show it now. */
export type Kept = Pick<Left, 'matches' | 'skips'>;
export const NONE: Kept = { matches: [], skips: [] };
/** Hidden and locked layers both let in: every row a scan can have. */
export const WIDE: Include = { hidden: true, locked: true };
/** A scan's rows, `wide` with `WIDE`, the record, and the matches the file held as the scan landed. */
type Listed = { readonly scan: LayerScan; readonly rows: readonly MatchRow[]; readonly wide: readonly MatchRow[]; readonly kept: Kept; readonly auto: boolean; readonly file: readonly SavedMatch[] };
/** What the page draws from the record. A match that is in none of these is on layers that are left out. */
export type Drawn = {
  readonly kept: Kept; readonly picks: Picks;
  /** The matches that no longer fit, and what a stopped scan didn't reach. */
  readonly lost: readonly SavedMatch[]; readonly unread: Kept;
  /** The matches kept, but for one whose row has gone and whose role is back on another of its value. */
  readonly count: number;
};

const without = (k: Kept, row: string): Kept => ({ matches: k.matches.filter((m) => rowOf(m) !== row), skips: k.skips.filter((x) => x !== row) });
/** The record with a role for each of `rows` that has no answer in it and that `to` gives one. */
const fill = (k: Kept, rows: readonly MatchRow[], to: (r: MatchRow) => string | null | undefined, had: readonly SavedMatch[]): Kept => {
  const has = new Set([...k.matches.map(rowOf), ...k.skips]);
  const made = keepOf(rows, new Map(rows.map((r) => [r.key, (!has.has(r.key) && to(r)) || null])), false, had);
  return made.length ? { ...k, matches: [...k.matches, ...made] } : k;
};
/** An answer for one row: a role, or null to skip it. */
export const answered = (s: Listed, r: MatchRow, to: string | null): Kept => {
  const k = without(s.kept, r.key);
  return to === null ? { ...k, skips: [...k.skips, r.key] } : fill(k, [r], () => to, [...s.kept.matches, ...s.file]);
};
/** Hidden or locked layers let in or left out: a match on the list is then for each layer its row shows, if its role can go there, and rows that are
 *  new to the list bring what the file holds. */
export const ticked = (s: Listed & Pick<Drawn, 'picks'>, rows: readonly MatchRow[]): Kept => {
  const on = new Map(keepOf(rows, s.picks, false, s.kept.matches).map((m) => [rowOf(m), m])), had = new Set(s.rows.map((r) => r.key));
  return fill({ ...s.kept, matches: s.kept.matches.map((m) => on.get(rowOf(m)) ?? m) }, rows.filter((r) => !had.has(r.key)), (r) => r.saved, s.file);
};
/** The record as a scan lands: what was `left` stays, and a row with no answer takes one a match of its value gives. After a stopped scan only a match
 *  whose own row was read does that: nobody matched the other. With nothing left, the file's matches fill the list. */
export const landed = (left: Kept | null, s: Pick<Listed, 'scan' | 'rows' | 'wide' | 'file'>): Kept => {
  if (!left) return fill(NONE, s.rows, (r) => r.saved, s.file);
  const read = new Set(s.wide.map((r) => r.key)), from = s.scan.partial ? left.matches.filter((m) => read.has(rowOf(m))) : left.matches;
  return fill({ matches: left.matches, skips: left.skips }, s.rows, (r) => r.fits(from)?.id, s.file);
};
/** The list, from the record. Auto match's roles join the record here. */
export const drawn = (s: Listed): Drawn => {
  const kept = fill(s.kept, s.rows, (r) => rowNow(r, new Map(), s.auto).picked?.id, s.file), { partial } = s.scan;
  const rows = new Map(s.rows.map((r) => [r.key, r])), wide = new Map(s.wide.map((r) => [r.key, r]));
  const picks = new Map<string, string | null>(kept.skips.map((k) => [k, null])), off: SavedMatch[] = [], unread: SavedMatch[] = [];
  for (const m of kept.matches) {
    const key = rowOf(m), row = rows.get(key), all = wide.get(key), to = (row ?? all)?.fits([m]);
    if (to) { if (row) picks.set(key, to.id); }
    // A hidden or locked layer of its row may be all that was read.
    else if (partial && !(row && all?.shows(m))) unread.push(m);
    else if (row || !all) off.push(m);
  }
  const same = (m: SavedMatch): string => `${valueOf(m)}|${m.role}`, on = new Set(kept.matches.filter((m) => picks.get(rowOf(m))).map(same));
  const lost = off.filter((m) => wide.has(rowOf(m)) || !on.has(same(m)));
  return { kept, picks, lost, unread: { matches: unread, skips: partial ? kept.skips.filter((k) => !wide.has(k)) : [] }, count: kept.matches.length - off.length + lost.length };
};
/** What a run of `ran` leaves: what the scan didn't reach, and what no longer fits. What it read and was told to leave out goes (Q3 on #6549, the
 *  owner's: to keep that too, take only `ran` out of the record). A stopped scan can't say it reached all of a row that isn't on the list. */
export const afterRun = (s: Listed & Drawn, ran: readonly MatchRow[]): Kept => {
  const did = new Set(ran.map((r) => r.key)), listed = new Set(s.rows.map((r) => r.key)), stay = new Set([...s.unread.matches, ...s.lost]);
  return { ...s.unread, matches: s.kept.matches.filter((m) => !did.has(rowOf(m)) && (stay.has(m) || (s.scan.partial && !listed.has(rowOf(m))))) };
};

/** Whether a scan put matches on the record: Auto match's for rows it hadn't read, or one its own value gives. They are kept at once, as an answer is. */
export const grew = (left: Kept, now: Drawn): boolean => now.kept.matches.length > left.matches.length;

/** What to keep of a list, or null when it holds nothing that isn't in the file already. */
export const leftOf = (s: Listed & { readonly asked: { readonly scope: Scope; readonly name: string }; readonly include: Include; readonly off: ReadonlySet<FoundKey> }, at: number): Omit<Left, 'file'> | null => {
  const { kept, count } = drawn(s), rows = new Map(s.rows.map((r) => [r.key, r]));
  const inFile = (m: SavedMatch): boolean => {
    const here = s.file.filter((f) => rowOf(f) === rowOf(m)), r = rows.get(rowOf(m)), from = here.length ? here : r?.saved ? s.file.filter((f) => valueOf(f) === valueOf(m)) : [];
    return from.length > 0 && from.every((f) => f.role === m.role) && m.gave.every((v) => from.some((f) => f.gave.includes(v)));
  };
  if (!count || (kept.matches.every(inFile) && !kept.skips.some((k) => rows.get(k)?.saved || s.file.some((f) => rowOf(f) === k)))) return null;
  return { v: 1, at, name: s.asked.name, scope: s.asked.scope, read: readAgain(s.scan), count, ...kept, include: s.include, off: [...s.off], auto: s.auto };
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
