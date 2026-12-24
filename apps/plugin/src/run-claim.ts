/**
 * ONE WRITE AT A TIME ACROSS PRISM3 WINDOWS (#5894).
 *
 * `run-guard.ts` holds one write at a time inside one plugin window. Two people with Prism3 open on one file each have
 * their own, so both updates ran, both added the same missing variant, and Figma could no longer read the set. So a write
 * also puts a claim in the file: which window, who, which operation. Any other window reads it and refuses its own write,
 * naming them. The agent link keeps its holder the same way (`agent-link.ts`, #4539).
 *
 * WHEN A CLAIM IS LIVE. The window rewrites it every `BEAT_MS` while its write runs. Another window can't trust that
 * machine's clock to the minute, so it goes by its own: a claim it has seen unchanged for `LEASE_MS` is dead (the window
 * closed or crashed), and so is one older than `DEAD_MS` on the clock it carries, so yesterday's crash never holds up
 * today. A hidden Figma window runs a timer up to a minute late, which `LEASE_MS` allows for.
 *
 * TWO THAT START AT ONCE. Plugin data has no compare-and-swap, and a write takes a moment to reach the other window. So a
 * run writes its claim, waits `SETTLE_MS` and reads it back: the last claim to land is the one both windows end up with,
 * and the other gives way before it has written anything else. The other window can start at any time until it sees the
 * first claim, and its own then takes as long again to arrive, so the wait covers a delay of half its length each way. This
 * narrows the gap, and can't close it: with a longer delay, or someone working offline, both can still run. `lost` says so
 * to a run that can stop.
 *
 * BETWEEN TWO STEPS. The claim stays for `QUIET_MS` after a write, so Update file's next step finds it still there: it
 * doesn't wait again, and nobody can start in between.
 *
 * Nothing here writes a layer. The claim is cleared `QUIET_MS` after the write ends, and at once when the plugin closes.
 */
import { NS } from './persist-figma';
import { TITLE, isWriteCmd, type WriteCmd } from './run-guard';

export const CLAIM_KEY = 'writeClaim';
export const BEAT_MS = 5_000;
export const LEASE_MS = 150_000;
export const DEAD_MS = 600_000;
export const SETTLE_MS = 1_100;
/** How long the claim stays after a write: long enough for a run's next step. No other timer has this length, which two
 *  suites tell it by. */
export const QUIET_MS = 1_200;

export type Claim = { session: string; by: string; cmd: WriteCmd; at: number };
type Deps = {
  root: { getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
  by: () => string;
  /** The wall clock, `wait`, the beat's timer and the one that clears the claim. A suite passes its own. */
  now?: () => number; wait?: (ms: number) => Promise<void>; every?: (fn: () => void, ms: number) => () => void;
  after?: (fn: () => void, ms: number) => () => void; session?: string;
};

/** DRAFT: the refusal's words when another Prism3 window holds the file. */
export const claimMessage = (c: Claim): string =>
  `${c.by} is running ${TITLE[c.cmd]} on this file in another Prism3 window. Try again when it finishes. If that window has closed, keep Prism3 open and try again in 3 minutes.`;
/** DRAFT: why an update stopped at a set, as the clause its line gives. */
export const claimStop = (c: Claim): string => `because ${c.by} is running ${TITLE[c.cmd]} on this file in another Prism3 window`;

export const createRunClaim = (d: Deps) => {
  const now = d.now ?? ((): number => new Date().getTime());
  const wait = d.wait ?? ((ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }));
  const every = d.every ?? ((fn: () => void, ms: number): (() => void) => {
    let h: ReturnType<typeof setTimeout>;
    const next = (): void => { h = setTimeout(() => { fn(); next(); }, ms); };
    next();
    return () => clearTimeout(h);
  });
  const after = d.after ?? ((fn: () => void, ms: number): (() => void) => { const h = setTimeout(fn, ms); return () => clearTimeout(h); });
  const session = d.session ?? `w${now().toString(36)}-${Math.floor(Math.random() * 36 ** 6).toString(36)}`;
  let seen: { raw: string; at: number } | null = null;
  let mine: { token: object; cmd: WriteCmd; stop: () => void } | null = null;
  /** The clear a finished write still owes. */
  let owed: (() => void) | null = null;

  const raw = (): string => { try { return d.root.getSharedPluginData(NS, CLAIM_KEY) || ''; } catch { return ''; } };
  const put = (v: string): void => { try { d.root.setSharedPluginData(NS, CLAIM_KEY, v); } catch { /* a host that refuses: the window's own guard still holds */ } };
  const parse = (s: string): Claim | null => {
    try {
      const c = JSON.parse(s) as Partial<Claim> | null;
      return c && typeof c.session === 'string' && typeof c.cmd === 'string' && isWriteCmd(c.cmd) && typeof c.at === 'number'
        ? { session: c.session, by: typeof c.by === 'string' && c.by ? c.by : 'Someone', cmd: c.cmd, at: c.at } : null;
    } catch { return null; }
  };
  /** Another window's claim, while it is live, or `null`. */
  const other = (): Claim | null => {
    const r = raw(), c = parse(r), t = now();
    if (!c || c.session === session) { seen = null; return null; }
    if (seen?.raw !== r) seen = { raw: r, at: t };
    return t - seen.at >= LEASE_MS || t - c.at >= DEAD_MS ? null : c;
  };
  const write = (cmd: WriteCmd): void => put(JSON.stringify({ session, by: d.by(), cmd, at: now() } satisfies Claim));
  const clear = (): void => { owed?.(); owed = null; if (parse(raw())?.session === session) put(''); };
  const drop = (token: object): void => {
    if (mine?.token !== token) return;
    mine.stop(); mine = null;
    owed = after(clear, QUIET_MS);
  };
  return {
    other,
    /** Claim the file for `cmd`. The token releases it (`drop`); a claim is another window's, which got there first. */
    async take(cmd: WriteCmd): Promise<{ token: object } | { held: Claim }> {
      const token = {}, fresh = !(mine || owed) || parse(raw())?.session !== session;
      owed?.(); owed = null;
      mine?.stop();
      // A beat never writes over another window's live claim: that one landed last, so this run has lost the file.
      mine = { token, cmd, stop: every(() => { if (!other()) write(cmd); }, BEAT_MS) };
      write(cmd);
      if (fresh) {
        await wait(SETTLE_MS);
        const held = other();
        if (held) { drop(token); return { held }; }
      }
      return { token };
    },
    drop,
    /** The claim that took the file from this window's running write, or `null`. */
    lost: (): Claim | null => (mine ? other() : null),
    /** The plugin is closing. */
    close: (): void => { mine?.stop(); mine = null; clear(); },
  };
};
