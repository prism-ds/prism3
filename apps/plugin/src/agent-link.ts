/**
 * THE AGENT LINK, MAIN-THREAD SIDE — the on/off state and TRANSPORT A, the file mailbox. (Transport B, the
 * desktop bridge, is held by the panel — `agent-bridge-relay.ts` — which reports its socket here.)
 *
 * OFF BY DEFAULT, NOT PERSISTED. The link starts off every time the plugin opens and is switched on only
 * by the owner, through the panel's control (`agent-link` message). While it is off the plugin reads and
 * writes nothing in the `prism3agent` namespace: a command sitting in a file's inbox does nothing until
 * someone with that file open turns the link on in THEIR plugin session.
 *
 * A DEVELOPMENT BUILD REMEMBERS THE SWITCH (#4994, owner decision 2026-12-06, pre-release). `dist/` keeps the owner's
 * last switch in `clientStorage` and, at launch, calls `setOn(true)` for them if they left it on (`main.ts`,
 * `AGENT_LINK_KEY`). This module is unchanged by it: the switch-on is the owner's choice replayed, and STALE ON SWITCH-ON
 * below applies to it. A release build carries none of it (`lint-release-bundle.ts`).
 *
 * THE MAILBOX. A cloud agent's only Figma access is the hosted MCP's `use_figma`, which runs plugin-API
 * JavaScript against the file — so the agent and this plugin meet in the file's root shared plugin data
 * (`MAILBOX` in `agent-protocol.ts` lists the keys and who writes each). While the link is on the plugin
 * POLLS every `MAILBOX.pollMs`, and each poll:
 *
 *   1. checks who holds the mailbox (THE HOLDER, below) and goes no further unless it is this session;
 *   2. reads `inbox` (the agent's queue), `claimed` (its own record of what it has taken) and `unread`, and clears
 *      each result that has been read (THE READ-ACK, below);
 *   3. takes the FIRST inbox entry not yet claimed — inbox order is send order, so commands run in order;
 *   4. writes the id into `claimed` BEFORE running it, so a re-poll of this session never runs it twice, and into
 *      `unread` when the entry was sent at mailbox revision 2;
 *   5. runs it through the dispatcher — at most one command per poll, and never while one is running;
 *   6. writes the result under `result:<id>` (chunked when it is past `MAILBOX.chunkBytes`), records it
 *      in `results`, and clears results older than the last `MAILBOX.keep`;
 *   7. rewrites `link` with the last command's headline.
 *
 * THE HOLDER (#4539, the owner's option A, 2026-12-07). One plugin session holds a file's mailbox, and a second one
 * with the link on in the same file claims nothing. The claim in step 4 is a read, then a write, of shared plugin
 * data with no compare-and-swap, so two sessions that both claimed could each take one id. Each session has a random
 * `session` id. The holder writes it in `link`, and rewrites `link` every `MAILBOX.beatMs` (the heartbeat: the one
 * document change the link makes while it idles). A session that switches on and finds `link` naming another session
 * is on STANDBY: it reads `link` once a poll, writes nothing to the mailbox, and its panel says another window holds
 * the mailbox. It takes over when the record is removed (the holder switched off or closed), or when the record has not
 * changed for `MAILBOX.leaseMs` by its own clock (the holder's window died). On takeover it does what a switch-on does,
 * so a command that waited in the inbox meanwhile is answered `stale`, not run. A holder that finds `link` naming
 * another session steps down to standby before it claims anything, which settles two sessions that switched on at
 * once: the last record written wins, and each sees the same one at its next poll after it arrives. Until each session
 * sees the other's record, a command sent then could still be claimed by both, so the race is narrowed to switch-on,
 * not closed. A record with no
 * `session` is from a build before #4539 and is not a lease: this session takes the mailbox, as both did before. The
 * desktop bridge (transport B) is each session's own socket with its own hold (#3297), so standby leaves it running.
 *
 * THE READ-ACK (#4747, the owner's option A, 2026-12-07). The send script stamps each entry `mailbox:
 * MAILBOX.version`. For such an entry the plugin records the id in `unread` when it claims it and stamps the stored
 * result `mailbox: 2`. A full `read` of a result that carries that stamp removes its entry from `inbox`, and the new
 * send script keeps an entry in `inbox` while its id is in `unread`, so "in `unread` and gone from the inbox" means
 * "read". At its next poll the holder clears that result and its chunks, drops the id from `results`, `claimed` and
 * `unread`, and removes each of those keys once it is empty. A `--path` read is partial and does not ack; the `done`
 * script acks a result read that way. An entry with no `mailbox` stamp came from an older send script, which drops
 * claimed entries before anything is read, so its leaving the inbox says nothing: its result is kept as before, until
 * retention drops it, and no answer an older script has not read is lost. BOUNDED: a read result is cleared at the
 * holder's first poll after the read (about `MAILBOX.pollMs`); one read while the link is off waits for the next
 * switch-on; one never read is dropped by retention after `MAILBOX.keep` newer results, as every result was before,
 * and leaves `unread` as it goes. One whose window stopped mid-command, claimed with no result, is answered `stale` by
 * the next session to take the mailbox (STALE ON SWITCH-ON), and then drains the same way.
 * An older send script run in the same file as a new one drops the new one's claimed entries too, which the plugin
 * reads as an ack: a mix of script generations in one file is outside what this promises.
 *
 * THE LINK RECORD EXISTS ONLY WHILE THE LINK IS ON (#4735). Switching the link off, or closing the plugin, removes
 * `link` rather than writing `on: false` (an agent reads a missing record as off: `tools/figma-mcp/README.md` §5), and
 * nothing writes it again until the next switch-on, not even a command that was still running at switch-off. The
 * desktop bridge (transport B) carries its results over the socket and never stores one in the file, so a bridge
 * session's only record is `link`: once the link is off, a read-only bridge session (a `scan-facts` capture) leaves
 * no `prism3agent` key behind. A session on standby removes nothing, since the record is the holder's. Mailbox results
 * stay until they are read (THE READ-ACK) or retention drops them.
 *
 * POLLING, NOT A `documentchange` LISTENER. Whether — and how fast — a write made by `use_figma` reaches
 * an open plugin session through multiplayer is untested (it is the first thing to verify live). A poll
 * reads the current value whatever route delivered it; a change listener would additionally depend on
 * the host raising an event for a shared-plugin-data write made by another client, which is a second
 * unknown stacked on the first. Under `documentAccess: dynamic-page` it would also need every page loaded.
 *
 * STALE ON SWITCH-ON. Every inbox entry already present when the owner switches the link on is answered
 * with a `stale` failure instead of being run. Turning the link on must never replay a queue somebody
 * wrote an hour ago; the agent sends after the owner says the link is on (the runbook's first step). A standby session
 * that takes the mailbox over does the same at takeover, and a standby session's own switch-on retires nothing. Taking
 * the mailbox also answers `stale` each entry that is claimed but has no result and is not running in this session: the
 * window that claimed it stopped before it answered (closed, crashed or taken over), and nothing else would ever answer
 * it, so its entry would wait in the inbox for good.
 *
 * The retention rule keeps `claimed` from growing without bound WITHOUT ever forgetting an id the inbox
 * still holds: an id leaves `claimed` only once the agent has dropped it from `inbox`.
 */
import { AGENT_PROTOCOL_VERSION, MAILBOX, commandId, failedResult, resultKey, partKey, chunkUtf8, utf8Bytes } from './agent-protocol';
import type { AgentLinkState, AgentResult, ChunkManifest } from './agent-protocol';
import type { SharedDataPort } from './persist-figma';

/** What the controller needs from the host. `schedule`/`cancel` are `setTimeout`/`clearTimeout` live. */
export type AgentLinkDeps = {
  root: SharedDataPort;
  dispatch(raw: unknown, transport: 'mailbox'): Promise<AgentResult>;
  engineVersion: string;
  build: string;
  now?: () => Date;
  schedule(fn: () => void, ms: number): unknown;
  cancel(handle: unknown): void;
  /** #6717: a command's result is in the file, and the link record after it. */
  onStored?(): void;
  /** A command ran, and the state that names it is published: its whole result, which the state sums up. */
  onRan?(r: AgentResult): void;
  /** Called whenever the published state changes (the panel's control re-renders from it). */
  onState?(s: LinkState): void;
  /** #6310: the check number, for a suite that expects one; else random. */
  check?: string;
  /** #4646 (Q2 A on #4677): the open file's name, read on each publish. Absent, or a throw, publishes null. */
  fileName?(): string | null;
  /** #4690: the commands this build answers (`AgentLinkState.commands`), read on each publish. Absent, or a throw (a suite
   *  that loads `main.ts` without the build's `PRISM3_DEV` define), publishes [], which the bridge reads as unknown. */
  commands?(): readonly string[];
  /** #4539: this session's id. Absent, a random one per launch; a suite passes its own to tell two sessions apart. */
  session?: string;
};

const readJson = (root: SharedDataPort, key: string): { ok: true; value: unknown } | { ok: false; error: string } => {
  const raw = root.getSharedPluginData(MAILBOX.ns, key);
  if (!raw) return { ok: true, value: null };
  try { return { ok: true, value: JSON.parse(raw) }; } catch (e) { return { ok: false, error: `${key}: ${(e as Error).message}` }; }
};
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const listOf = (root: SharedDataPort, key: string): string[] => { const got = readJson(root, key); return strings(got.ok ? got.value : null); };
/** Write a list of ids, or remove the key when it is empty (#4747: the mailbox leaves no empty key behind). */
const writeList = (root: SharedDataPort, key: string, ids: string[]): void => {
  if (ids.length) root.setSharedPluginData(MAILBOX.ns, key, JSON.stringify(ids));
  else if (root.getSharedPluginData(MAILBOX.ns, key)) root.setSharedPluginData(MAILBOX.ns, key, '');
};
/** #4747: whether an inbox entry was sent by a script that acks its reads (mailbox revision 2 or later). */
const acks = (entry: unknown): boolean => {
  const m = entry && typeof entry === 'object' ? (entry as { mailbox?: unknown }).mailbox : undefined;
  return typeof m === 'number' && m >= 2;
};
/** #4539: the session a `link` record names, or null when there is no record, it is off or unreadable, or it is from a
 *  build before #4539 (no `session`), none of which is a lease. */
const holderOf = (raw: string): string | null => {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { on?: unknown; session?: unknown } | null;
    return v && typeof v === 'object' && v.on === true && typeof v.session === 'string' && v.session ? v.session : null;
  } catch { return null; }
};
const newSession = (): string => `s${Date.now().toString(36)}-${Math.floor(Math.random() * 36 ** 6).toString(36).padStart(6, '0')}`;

/** Write one result, chunked when needed (parts first, manifest last). */
const writeResult = (root: SharedDataPort, r: AgentResult): void => {
  const json = JSON.stringify(r);
  if (utf8Bytes(json) <= MAILBOX.chunkBytes) {
    root.setSharedPluginData(MAILBOX.ns, resultKey(r.id), json);
    return;
  }
  const parts = chunkUtf8(json, MAILBOX.chunkBytes);
  // Parts first, manifest last: a reader that sees the manifest can rely on every part being there.
  parts.forEach((p, n) => root.setSharedPluginData(MAILBOX.ns, partKey(r.id, n), p));
  const manifest: ChunkManifest = { chunked: true, parts: parts.length, bytes: utf8Bytes(json) };
  root.setSharedPluginData(MAILBOX.ns, resultKey(r.id), JSON.stringify(manifest));
};

/** Clear a stored result and any chunks it was split into. */
const clearResult = (root: SharedDataPort, id: string): void => {
  const got = readJson(root, resultKey(id));
  const parts = got.ok && got.value && typeof got.value === 'object' && (got.value as ChunkManifest).chunked ? (got.value as ChunkManifest).parts : 0;
  for (let n = 0; n < parts; n++) root.setSharedPluginData(MAILBOX.ns, partKey(id, n), '');
  root.setSharedPluginData(MAILBOX.ns, resultKey(id), '');
};

/** Record that `id` now has a stored result, and drop the oldest past `MAILBOX.keep`. A dropped id leaves `unread`
 *  too (#4747), so the send script stops keeping its entry for a result that is gone. */
const recordResult = (root: SharedDataPort, id: string): void => {
  const ids = [...listOf(root, MAILBOX.results).filter((x) => x !== id), id];
  const dropped: string[] = [];
  while (ids.length > MAILBOX.keep) { const old = ids.shift() as string; clearResult(root, old); dropped.push(old); }
  root.setSharedPluginData(MAILBOX.ns, MAILBOX.results, JSON.stringify(ids));
  if (dropped.length) {
    const unread = listOf(root, MAILBOX.unread);
    if (unread.some((x) => dropped.includes(x))) writeList(root, MAILBOX.unread, unread.filter((x) => !dropped.includes(x)));
  }
};

/** Store a result for `r.id` and apply retention — the one way a result enters the mailbox. */
export const storeResult = (root: SharedDataPort, r: AgentResult): void => {
  writeResult(root, r);
  recordResult(root, r.id);
};

/** #4747: clear every result that has been read — an `unread` id whose entry has left `entries`, the inbox as just
 *  read — with its chunks, and drop the id from `results`, `claimed` and `unread`. Writes nothing when none was read.
 *  Returns the ids cleared. */
export const sweepRead = (root: SharedDataPort, entries: readonly unknown[]): string[] => {
  const unread = listOf(root, MAILBOX.unread);
  if (!unread.length) return [];
  const inInbox = new Set(entries.map(commandId).filter((x): x is string => x !== null));
  const read = unread.filter((id) => !inInbox.has(id));
  if (!read.length) return [];
  for (const id of read) clearResult(root, id);
  const gone = (x: string) => !read.includes(x);
  writeList(root, MAILBOX.results, listOf(root, MAILBOX.results).filter(gone));
  writeList(root, MAILBOX.claimed, listOf(root, MAILBOX.claimed).filter(gone));
  writeList(root, MAILBOX.unread, unread.filter(gone));
  return read;
};

/** The headline the panel would show for a result, for the link record. */
export const headlineOf = (r: AgentResult): string => {
  if (r.error) return `✗ ${r.error.code}`;
  const v = r.result?.verdict as { headline?: unknown; summary?: unknown } | null | undefined;
  if (v && typeof v.headline === 'string') return v.headline;
  if (v && typeof v.summary === 'string') return v.summary.slice(0, 60);
  return r.ok ? '✓ done' : '✗ failed';
};

/** The link's state as published: the protocol's, and what Start's agent card reads (#6310, Q-AG4 A). Here and not in
 *  `agent-protocol.ts`, which is the executor's, since neither field changes what a command writes. */
export type LinkState = AgentLinkState & {
  /** Four digits, random per launch. The agent reads them in `status` and says them back, so a person can see it is
   *  talking to this window: every new file is called Untitled. */
  check: string;
  /** The last request this session ran since the link was switched on, and whether its answer was read: `true` once the
   *  mailbox's read-ack cleared it (#4747), `'bridge'` for one the desktop bridge carried, which reports no read. Null
   *  before the first request, and while off. */
  heard: { at: string; cmd: string; read: boolean | 'bridge' } | null;
};

export const createAgentLink = (deps: AgentLinkDeps) => {
  const now = deps.now ?? (() => new Date());
  const { root } = deps;
  let state: LinkState = {
    v: AGENT_PROTOCOL_VERSION, on: false, since: null, engineVersion: deps.engineVersion, build: deps.build,
    pollMs: MAILBOX.pollMs, transports: { mailbox: false, bridge: false }, lastCommand: null, inboxError: null, fileName: null, commands: [],
    session: deps.session ?? newSession(), beat: null, standby: false, check: deps.check ?? String(1000 + Math.floor(Math.random() * 9000)), heard: null,
  };
  /** #6310: the mailbox command `heard` names, until its answer is read. */
  let heardId: string | null = null;
  /** The read-ack, for the panel alone: `link` is not rewritten for it, since that is a document change. */
  const noteRead = (ids: readonly string[]): void => {
    if (heardId !== null && ids.includes(heardId) && state.heard) { heardId = null; publish({ heard: { ...state.heard, read: true } }, false); }
  };
  const commands = (): string[] => {
    try { const c = deps.commands?.(); return Array.isArray(c) ? c.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
  };
  state.commands = commands();
  const fileName = (): string | null => {
    try { const n = deps.fileName?.(); return typeof n === 'string' ? n : null; } catch { return null; }
  };
  let timer: unknown = null;
  let beatTimer: unknown = null;
  let busy = false;
  /** The id this session is running now, so a switch-off and back on mid-command never answers it as an orphan. */
  let running: string | null = null;
  /** #4539, on standby: the holder's record as last read, and when (this session's clock) it was first read so. */
  let seen: { raw: string; at: number } | null = null;

  /** Write `link`, stamped with this write's time as `beat`. Only the holder calls it. */
  const writeLink = (): void => {
    state = { ...state, beat: now().toISOString() };
    try { root.setSharedPluginData(MAILBOX.ns, MAILBOX.link, JSON.stringify(state)); } catch { /* reported by status */ }
  };
  const publish = (patch: Partial<LinkState>, write = true): void => {
    state = { ...state, ...patch, fileName: fileName(), commands: commands() };
    // `link` is written on switch-on and after each command — not on every poll, which would make a
    // document change (and an undo step) every second while the link idles — and only while the link is on (#4735),
    // by the session that holds the mailbox (#4539): a standby session's write would overwrite the holder's record.
    if (write && state.on && !state.standby) writeLink();
    deps.onState?.(state);
  };
  const readLink = (): string => { try { return root.getSharedPluginData(MAILBOX.ns, MAILBOX.link); } catch { return ''; } };

  const INBOX_NEXT_STEP = 'write [ { v, id, cmd, args, issuedAt }, … ] and send again';

  /** Inbox entries in send order, plus the ids already claimed. `null` inbox means unreadable. */
  const readQueue = (): { entries: unknown[] | null; claimed: string[]; error: string | null } => {
    const inbox = readJson(root, MAILBOX.inbox);
    const claimed = readJson(root, MAILBOX.claimed);
    // DRAFT (#5320): both messages name what stopped, then the next action (voice-standard §5).
    if (!inbox.ok) return { entries: null, claimed: [], error: `the inbox is not a JSON array of commands (${inbox.error}); ${INBOX_NEXT_STEP}` };
    if (inbox.value !== null && !Array.isArray(inbox.value)) return { entries: null, claimed: [], error: `the inbox is not a JSON array of commands; ${INBOX_NEXT_STEP}` };
    return { entries: (inbox.value as unknown[] | null) ?? [], claimed: strings(claimed.ok ? claimed.value : null), error: null };
  };

  /** Take `ids`, keeping only the claims the inbox still holds (see the header's retention rule). `acked` are the ones
   *  sent at revision 2, which wait in `unread` for a read (#4747). */
  const claim = (entries: unknown[], claimed: string[], ids: string[], acked: string[] = []): void => {
    const inInbox = new Set(entries.map(commandId).filter((x): x is string => x !== null));
    const kept = [...claimed.filter((x) => inInbox.has(x) && !ids.includes(x)), ...ids];
    // `unread` first: a send script that reads between the two writes then keeps the entry, never drops one unread.
    if (acked.length) root.setSharedPluginData(MAILBOX.ns, MAILBOX.unread, JSON.stringify([...listOf(root, MAILBOX.unread).filter((x) => !acked.includes(x)), ...acked]));
    root.setSharedPluginData(MAILBOX.ns, MAILBOX.claimed, JSON.stringify(kept));
  };
  /** The result as stored: stamped `mailbox` when its entry acks reads (#4747). */
  const stamped = (r: AgentResult, entry: unknown): AgentResult => (acks(entry) ? { ...r, mailbox: MAILBOX.version } : r);

  /** Every entry that cannot be answered by id, described once. */
  const unanswerable = (entries: unknown[]): string | null => {
    const bad = entries.map((e, i) => (commandId(e) === null ? i : -1)).filter((i) => i >= 0);
    return bad.length ? `inbox entr${bad.length === 1 ? 'y' : 'ies'} ${bad.join(', ')} ha${bad.length === 1 ? 's' : 've'} no usable id and cannot be answered` : null;
  };

  /** Answer every unclaimed entry as `stale` — run once, when this session takes the mailbox. A claimed entry with no
   *  result and no run in this session (an ORPHAN: the window that claimed it stopped mid-command) is answered `stale`
   *  too, with its own reason, so its id drains from `claimed`, `unread` and `inbox` like any other (#4539). */
  const retireStale = (): number => {
    const q = readQueue();
    if (!q.entries) return 0;
    sweepRead(root, q.entries);
    const claimedNow = readQueue().claimed;
    const ids = q.entries.map(commandId).filter((id): id is string => id !== null);
    const pending = ids.filter((id) => !claimedNow.includes(id));
    const orphans = ids.filter((id) => claimedNow.includes(id) && id !== running && !root.getSharedPluginData(MAILBOX.ns, resultKey(id)));
    if (!pending.length && !orphans.length) return 0;
    const entryOf = (id: string) => q.entries!.find((e) => commandId(e) === id);
    const answered = [...pending, ...orphans];
    // Each orphan stays claimed, so it is never run; each answered revision-2 entry waits in `unread` for its read.
    claim(q.entries, claimedNow, answered, answered.filter((id) => acks(entryOf(id))));
    const at = now().toISOString();
    for (const id of answered) {
      const entry = entryOf(id) as { cmd?: unknown };
      storeResult(root, stamped(failedResult(
        { id, cmd: typeof entry?.cmd === 'string' ? entry.cmd : '', transport: 'mailbox', engineVersion: deps.engineVersion, at, fileName: fileName() },
        // The orphan's reason: owner-approved 2026-12-07 (#4539).
        pending.includes(id)
          ? { code: 'stale', message: 'this command was already in the inbox when the agent link was switched on, so it was not run — send it again' }
          : { code: 'stale', message: 'The Prism3 window that took this command stopped before answering, so it may not have finished. Check the file, then send it again if needed.' },
      ), entry));
    }
    return answered.length;
  };

  /** #4539: the heartbeat. While this session holds the mailbox it rewrites `link` every `MAILBOX.beatMs`. */
  const beat = (): void => {
    beatTimer = null;
    if (!state.on || state.standby) return;
    contend();
    if (state.standby) return;
    writeLink();
    beatTimer = deps.schedule(beat, MAILBOX.beatMs);
  };
  const stopBeat = (): void => { if (beatTimer !== null) { deps.cancel(beatTimer); beatTimer = null; } };

  /** Take the mailbox: write this session's record, clear what was read, answer what waited as stale, start the beat. */
  const acquire = (patch: Partial<LinkState> = {}): void => {
    seen = null;
    publish({ ...patch, standby: false, transports: { mailbox: true, bridge: state.transports.bridge } });
    retireStale();
    stopBeat();
    beatTimer = deps.schedule(beat, MAILBOX.beatMs);
  };
  /** Stand by: another session holds the mailbox (`raw` is its record). Nothing is written to the file. */
  const stand = (raw: string, patch: Partial<LinkState> = {}): void => {
    seen = { raw, at: now().getTime() };
    stopBeat();
    // #6310 (Q-AG4 A): what was heard was heard while this window held the mailbox, so stepping down forgets it.
    heardId = null;
    publish({ ...patch, standby: true, heard: null, inboxError: null, transports: { mailbox: false, bridge: state.transports.bridge } }, false);
  };
  /** #4539: settle who holds the mailbox, from the `link` record as it reads now. A holder steps down when the record
   *  names another session. A standby session takes over when there is no lease, or when the record has not changed for
   *  `MAILBOX.leaseMs` on this session's clock. */
  const contend = (): void => {
    const raw = readLink();
    const other = holderOf(raw);
    if (!state.standby) {
      if (other !== null && other !== state.session) stand(raw);
      return;
    }
    if (other === null || other === state.session) { acquire(); return; }
    const t = now().getTime();
    if (!seen || seen.raw !== raw) { seen = { raw, at: t }; return; }
    if (t - seen.at >= MAILBOX.leaseMs) acquire();
  };

  /** One poll: run at most one pending command. Resolves to its result, or null when there was none. */
  const poll = async (): Promise<AgentResult | null> => {
    if (!state.on || busy) return null;
    contend();
    if (state.standby) return null;
    busy = true;
    try {
      const q = readQueue();
      const inboxError = q.error ?? (q.entries ? unanswerable(q.entries) : null);
      if (inboxError !== state.inboxError) publish({ inboxError });
      if (!q.entries) return null;
      const swept = sweepRead(root, q.entries);
      if (swept.length) { q.claimed = readQueue().claimed; noteRead(swept); }
      const next = q.entries.find((e) => { const id = commandId(e); return id !== null && !q.claimed.includes(id); });
      if (next === undefined) return null;
      const id = commandId(next) as string;
      claim(q.entries, q.claimed, [id], acks(next) ? [id] : []);
      running = id;
      const r = await deps.dispatch(next, 'mailbox');
      // The dispatcher answers a bad envelope with the id it could read; the mailbox only takes entries
      // with a usable id, so the stored key and the envelope's id always agree.
      storeResult(root, stamped({ ...r, id }, next));
      heardId = id;
      publish({ lastCommand: { id, cmd: r.cmd, ok: r.ok, finishedAt: r.finishedAt, headline: headlineOf(r) }, heard: { at: r.finishedAt, cmd: r.cmd, read: state.heard?.read === true } });
      deps.onStored?.();
      deps.onRan?.({ ...r, id });
      return r;
    } finally {
      busy = false;
      running = null;
    }
  };

  const loop = (): void => {
    timer = null;
    if (!state.on) return;
    void poll().catch(() => undefined).finally(() => {
      // #5947: nor after a switch-on that was refused while this poll ran, which leaves no transport and starts none.
      if (state.on && timer === null && (state.standby || state.transports.mailbox)) timer = deps.schedule(loop, MAILBOX.pollMs);
    });
  };

  const setOn = (on: boolean): void => {
    if (on === state.on) { deps.onState?.(state); return; }
    if (timer !== null) { deps.cancel(timer); timer = null; }
    stopBeat();
    if (!on) {
      const held = !state.standby;
      // #4747: what was read since the last poll is cleared before the holder lets go.
      if (held) { try { const q = readQueue(); if (q.entries) sweepRead(root, q.entries); } catch { /* closing, or a host that refuses */ } }
      seen = null;
      heardId = null;
      publish({ on: false, since: null, standby: false, transports: { mailbox: false, bridge: false }, heard: null });
      // Removed, not rewritten as off (#4735): clearing a key is a write too, so only one that holds a record, and only
      // this session's own (#4539): a standby session leaves the holder's record alone.
      try { if (held && holderOf(readLink()) === state.session) root.setSharedPluginData(MAILBOX.ns, MAILBOX.link, ''); } catch { /* closing, or a host that refuses; the record then says on */ }
      return;
    }
    const since = now().toISOString();
    const raw = readLink();
    const other = holderOf(raw);
    if (other !== null && other !== state.session) stand(raw, { on: true, since });
    else {
      // #5947: a file that refuses the switch-on's reads leaves nothing listening. Say so (the panel's "!"), and start no
      // poll: the waiting entries were not retired, so a poll would run them. Off and on again tries afresh.
      try { acquire({ on: true, since }); } catch {
        stopBeat();
        publish({ transports: { mailbox: false, bridge: state.transports.bridge } });
        return;
      }
    }
    timer = deps.schedule(loop, MAILBOX.pollMs);
  };

  /** The panel reports its bridge socket (transport B). Only meaningful while on; off always reads false. */
  const setBridge = (connected: boolean): void => {
    const bridge = state.on && connected;
    if (bridge === state.transports.bridge) return;
    publish({ transports: { ...state.transports, bridge } });
  };

  /** Record a command transport B ran, so the link record and the panel show it like a mailbox one. */
  const noteCommand = (r: AgentResult): void => {
    publish({ lastCommand: { id: r.id, cmd: r.cmd, ok: r.ok, finishedAt: r.finishedAt, headline: headlineOf(r) }, ...(state.on ? { heard: { at: r.finishedAt, cmd: r.cmd, read: 'bridge' as const } } : {}) });
    deps.onRan?.(r);
  };

  return {
    setOn,
    setBridge,
    noteCommand,
    poll,
    /** The current published state (for `status`). */
    state: (): LinkState => state,
  };
};
