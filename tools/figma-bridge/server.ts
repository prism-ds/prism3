/**
 * figma-bridge — the agent link's TRANSPORT B: a local MCP server that drives the RUNNING Prism3 plugin in
 * the owner's Figma desktop app over a localhost WebSocket. For large sweeping tests from a Claude Code
 * session on the owner's machine; the file mailbox (`tools/figma-mcp/agent-link.ts`) is for small tests
 * from a cloud session. Both speak ONE protocol — `apps/plugin/src/agent-protocol.ts` — and this server
 * adds nothing to it: it builds the command envelope, hands it to the plugin, and returns the plugin's
 * result envelope unchanged.
 *
 *   npx tsx tools/figma-bridge/server.ts [--port 17331] [--grace-ms 120000] [--config <file>] [--rotate] [--pair] [--record <file>] [--elicit-timeout-ms 600000] [--save-root <dir>]   (or PRISM3_BRIDGE_PORT, PRISM3_BRIDGE_GRACE_MS, PRISM3_BRIDGE_CONFIG, PRISM3_BRIDGE_SAVE_ROOT)
 *   PRISM3_BRIDGE_ARM=0|1|2 picks what a fresh agent is shown, for the adherence test (#3440; unset is 2, today's bridge).
 *
 * TWO SIDES, ONE PROCESS:
 *   · stdio MCP on the official SDK (`@modelcontextprotocol/server`, #4646; the engine's handshake rule and protocol
 *     constants are imported from `packages/engine/mcp.ts`) with four tools — `figma_status`,
 *     `figma_run {cmd, args, timeoutMs}` (a plain call, or a task when the client asks for one, #4646 step 1; an
 *     `update-components` confirm that overwrites hand edits, and a `prune` confirm, ask the person first, by elicitation,
 *     #4646 step 3; so does an update confirm that brings unrecorded members to the plan or marks members deprecated, #4688),
 *     `figma_logs {since, limit}` and `figma_result {id}`;
 *   · a WebSocket server on 127.0.0.1 (RFC 6455, hand-rolled on `node:http` + `node:crypto` — no `ws`
 *     package). The plugin's UI iframe connects to it while the owner has the agent link switched on, and
 *     relays each command to the main thread's dispatcher (`apps/plugin/src/agent-bridge-relay.ts`).
 *
 * The plugin connects to the DEFAULT port only: the manifest names `ws://localhost:17331` in
 * `allowedDomains` (the network build, "Prism3 Studio", since #3147), and Figma refuses any origin it does not list. `--port` exists for the test suite
 * and for a collision; using another port with the real plugin needs that manifest entry changed too.
 *
 * WIRE between this server and the plugin (JSON text frames):
 *   server → plugin   { type: 'command', command: AgentCommand }
 *   server → plugin   { type: 'challenge', v: 1, nonce } (first, on every connection) · { type: 'paired', token, proof } · { type: 'welcome', proof }
 *   plugin → server   { type: 'pair', proof, clientNonce } · { type: 'hello', state, held?, proof, clientNonce } · { type: 'state', state } · { type: 'result', result }
 *                     { type: 'progress', id, progress } · { type: 'log', id, line }
 *
 * PAIRING (#3204, the owner's Q3204.1 A; the flow and the hash: `apps/plugin/src/bridge-auth.ts`). A connection is not
 * the plugin until it proves the pairing token against the challenge's nonce. Until then it is sent no command, and it
 * replaces no one; a connection that sends anything else first, or a wrong proof, is closed. The token is derived from a
 * random secret kept in a user-only file (mode 0600, `bridgeConfigPath`), so pairing survives restarts; `--rotate`
 * makes a new secret, and every paired plugin then asks for a code again. A one-time pairing code is issued only on
 * demand, from a `figma_status` call while no plugin is connected or a `--pair` start, and lives 10 minutes (Q3204.5 A,
 * `createPairing`). It is printed on stderr and `figma_status` names it, since an MCP host may not show stderr. The
 * plugin asks for it the first time it connects on a machine and keeps the token it is given in `figma.clientStorage`.
 *
 * THE SERVER PROVES ITSELF TOO (#3697 R8, the owner's A). The plugin sends its own `clientNonce` with its pair and its
 * hello; the `paired` answer carries an HMAC of it keyed by the code just spent, and the `welcome` one keyed by the token
 * (`welcomeProof`, `pairedProof` in `bridge-auth.ts`, computed here with `node:crypto`). The plugin hears neither without
 * a proof that verifies, so a process squatting on the port cannot drive the open file. A hello or pair without a
 * well-formed `clientNonce` is refused like a wrong proof: the plugin that sends it would refuse the answer anyway.
 *
 * One plugin connection at a time (a newer PAIRED one replaces the older), one command in flight at a time.
 *
 * ONE BRIDGE, TWO FILES (#3297). The replaced connection is closed with `CLOSE.held` (4409), not 1000, so its relay knows
 * another paired instance holds the bridge. That relay's later hellos carry `yield: true`: a yielding hello with a valid
 * proof is refused with `CLOSE.held` while a plugin is attached, and attaches as usual once none is. Without it, two
 * files with the link on evicted each other on every retry. A hello without `yield` (the holder's own reconnect, #2497)
 * still replaces. The proof is checked the same either way: pairing is unchanged.
 *
 * A COMMAND SAYS WHICH FILE IT IS FOR (#3299). The plugin's connection moves to another file when one closes, so every
 * command that can write names its `file`, and is refused, unsent, when another one is connected (`addressRefusal`, and
 * why the rule is this one: `apps/plugin/src/agent-file.ts`). It is checked when the call arrives and again as the command
 * leaves the queue. The command carries the `window` it was checked against, which the plugin's relay checks too.
 *
 * A RECONNECT KEEPS A COMMAND IN FLIGHT (#2497). The plugin's socket can drop while a long command runs (a
 * ~6-minute update-components did). The waiting call is not failed: it waits `graceMs` for the plugin to come
 * back. The relay's `hello` names the ids it `held` (running, or a result kept for re-sending) and then re-sends
 * its kept results; a result is matched by id, resolves the call once, and a repeat is logged and ignored. A
 * command is never sent twice. One the new connection does not hold (it never reached the plugin, or the
 * plugin reloaded) fails at the hello with the reason, and one whose plugin does not come back fails at the
 * end of the grace. The wire gains only the optional `held`; the command and result envelopes are
 * unchanged, so `AGENT_PROTOCOL_VERSION` stays 1.
 * Bound to the loopback addresses only — 127.0.0.1, and ::1 where the host has it, because `localhost`
 * resolves to either depending on the machine. An upgrade whose `Origin` is not `null` is refused with 403 (#3147). That
 * keeps out an ordinary web page's own script, but not a page's sandboxed iframe, whose origin is `null` too (the review
 * of #3204 showed one connecting): the pairing proof above is what tells the plugin apart. The bind and the origin check
 * stay as defense in depth. stdout is the MCP channel; everything human-readable goes to stderr.
 */
import { createServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { appendFileSync, chmodSync, closeSync, fchmodSync, fstatSync, constants as fsConstants, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { LATEST_PROTOCOL_VERSION, META } from '../../packages/engine/mcp';
import { AGENT_PROTOCOL_VERSION, AGENT_COMMANDS, SCAN_FACTS, TABLES_NEED_A_PERSON, type DevCmd } from '../../apps/plugin/src/agent-protocol';
import { misplacedArg, nearestKey } from '../../apps/plugin/src/agent-args';
import { readsOnly } from '../../apps/plugin/src/agent-file';
import { BRIDGE_PORT } from '../../apps/plugin/src/agent-bridge-relay';
import { CLIENT_NONCE_RE, CODE_ALPHABET, CODE_LENGTH, CLOSE, HELLO_LABEL, PAIR_LABEL, PAIRED_LABEL, TOKEN_LABEL, WELCOME_LABEL, formatCode } from '../../apps/plugin/src/bridge-auth';
import type { AgentCommand, AgentResult, AgentLinkState, AgentProgress } from '../../apps/plugin/src/agent-protocol';
// Types only, erased at run time: the SDK itself is loaded by `import()` where the MCP server is made (#4646).
import type { JSONRPCMessage, Server, Transport } from '@modelcontextprotocol/server';
import { ENGINE_VERSION } from '@prism3/engine/version';
import { isEntry } from '../../packages/engine/entry-point';

/** The plugin connects here — read from the relay, which the manifest's `allowedDomains` entry matches (#3147). */
export const DEFAULT_PORT = BRIDGE_PORT;
export const SERVER_INFO = { name: 'prism3-figma-bridge', version: ENGINE_VERSION };

/* ── what an agent reads on connecting (#3300) ──────────────────────────────────────────────────────── */

/**
 * The note a fresh agent reads before its first command: the rules that matter in a Figma file and where to read more.
 * The owner's text, approved verbatim (Q3300.1 A); change it only with the owner. Sent from this one constant in three
 * places — the `initialize` and `server/discover` results (`instructions`) and `figma_status`'s `readFirst` — because
 * the bridge answered Claude Code at `2024-11-05` until #4646 step 1 (#3109), a version older than the `instructions`
 * field, and a host may still not show it. `figma_status` says "Call first", so the text arrives either way.
 *
 * Product-agent channel, not the payload channel (docs/voice-standard.md §4): no RFC 2119 words. Kept short because
 * hosts truncate long server instructions; `test-agent-bridge.ts` caps it at 1,200 characters (`instructions/length`).
 * It does not say "don't reset overrides" on purpose: the rebind skill §4 tells the agent to reset them after a swap,
 * and only the bridge's own commands never do.
 */
export const BRIDGE_INSTRUCTIONS = [
  'Prism3 bridge. Each command runs in the Prism3 plugin, in the Figma file the owner has open. In that file:',
  '- Never detach a Prism3 instance. Detach only a legacy instance you are replacing.',
  '- Keep hand edits: change only the layers and fields the task names.',
  '- Pages whose name contains FINAL, locked layers and `Original · …` copies are read-only.',
  "- On a library instance, change component properties only: no fills, padding, radius or size. Spacing goes on the parent's auto layout, bound to a `space.*` variable.",
  "- Bind semantic roles by exact name (`color.*`, `space.*`), never `core.*` primitives. Read a role's `avoid_when` before you use it.",
  '- Save a named version before a write. Never delete a page.',
  'Start with figma_status, then figma_run `context`. Full rules: prism3://skills/prism3-rebind and prism3://skills/prism3-build-ui. Each command, with what it writes and refuses: prism3://commands.',
  // #4875 (owner decision 2026-12-03 A): wording approved by the owner (2026-12-03).
  'After a run the owner started from the panel, or when they mention Activity or a result, run `activity` instead of asking them to paste it.',
].join('\n');

/**
 * The five static resources (Q3300.3 A): files from the checkout this server runs in, read once at start and stamped
 * with `ENGINE_VERSION`, so "build time" is the checkout's commit. Each `path` is under `skills/` or `docs/public/`,
 * text that is already public (`resources/public-only`, §6 of the proposal); nothing is read live from the Figma file
 * (the file's own context is the `context` command's, Q3300.2 A). Paths are relative to the repository root.
 */
export const RESOURCES = [
  { uri: 'prism3://skills/prism3-rebind', path: 'skills/prism3-rebind/SKILL.md', mimeType: 'text/markdown', name: 'prism3-rebind skill', description: 'How to move a Figma file onto Prism3 without detaching: the mapping pass, the traps, the audit.' },
  { uri: 'prism3://skills/prism3-build-ui', path: 'skills/prism3-build-ui/SKILL.md', mimeType: 'text/markdown', name: 'prism3-build-ui skill', description: "How to bind Prism3's semantic roles by name, honor `avoid_when` and check contrast." },
  { uri: 'prism3://commands', path: 'docs/public/reference/commands.json', mimeType: 'application/json', name: 'commands.json', description: 'Every agent-link command with its args, what it writes and what it refuses, and every MCP tool.' },
  { uri: 'prism3://figma-conventions', path: 'docs/public/reference/figma-conventions.json', mimeType: 'application/json', name: 'figma-conventions.json', description: 'How a Prism3 Figma file is laid out and named: pages, sets, the `_` prefix, slots, variables.' },
  { uri: 'prism3://llms.txt', path: 'docs/public/llms.txt', mimeType: 'text/plain', name: 'llms.txt', description: 'The index of the public Prism3 docs.' },
] as const;

/** URIs this bridge once served under another name (#3412). A read of one still fails with resource-not-found, but
 *  the error names the new URI, so an agent holding an old note can find the file. */
export const RENAMED_RESOURCES: Record<string, string> = { 'prism3://skills/prism3-consume': 'prism3://skills/prism3-build-ui' };

/** MCP's resource-not-found error code. */
export const RESOURCE_NOT_FOUND = -32002;

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
type Loaded = { text: string } | { error: string };
let loadedResources: Map<string, Loaded> | null = null;
/** Read every resource once (the first call, made at start) and keep it; a file that cannot be read is kept as its error,
 *  so `resources/read` names it rather than the server failing to start. */
export const loadResources = (root = REPO_ROOT): Map<string, Loaded> => {
  if (loadedResources) return loadedResources;
  loadedResources = new Map(RESOURCES.map((r) => {
    try { return [r.uri, { text: readFileSync(join(root, r.path), 'utf8') }] as const; }
    catch (e) { return [r.uri, { error: `cannot read ${r.path} — ${(e as Error).message}` }] as const; }
  }));
  return loadedResources;
};

/**
 * THE BRIDGE'S HANDSHAKE (#4646 step 1, and the owner's note on #4646 of 2026-11-27). Until then it answered by the
 * engine server's rule, `2024-11-05` to every handshake client (#3109). Tasks and Elicitation are newer-revision features
 * a client uses only with a server that answers its revision, so the bridge now answers with the revision the client
 * asked for whenever the SDK speaks it (this list, which is the SDK's handshake list), so an older client keeps
 * `2024-11-05`, and answers anything else with the newest, `2025-11-25`. It never answers `2026-07-28`, the revision with
 * no `initialize`, which Claude Code refuses (#3109). The engine's `mcp.ts` keeps answering `2024-11-05`:
 * `HANDSHAKE_PROBES` holds both servers' answers as literals, and the bridge suite's `handshake/<version>` arms hold the
 * capabilities each revision gets.
 */
export const BRIDGE_HANDSHAKE_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05', '2024-10-07'] as const;
/** Every revision the bridge names: the 2026 one for `server/discover`, then the handshake ones. */
export const BRIDGE_PROTOCOL_VERSIONS = [LATEST_PROTOCOL_VERSION, ...BRIDGE_HANDSHAKE_VERSIONS] as const;
/** The revision the bridge answers an `initialize` with. */
export const negotiateBridgeHandshake = (want: unknown): string =>
  typeof want === 'string' && (BRIDGE_HANDSHAKE_VERSIONS as readonly string[]).includes(want) ? want : BRIDGE_HANDSHAKE_VERSIONS[0];
/** The first revision that defines Tasks (`2025-11-25`): only a session at it or later is offered them. */
export const TASKS_SINCE = '2025-11-25';

/**
 * ELICITATION (#4646 step 3). The bridge asks the person through the client before a write that discards their work:
 * an `update-components` confirm that overwrites hand edits, and (the owner's Q1 A on #4677) a `prune` confirm.
 * Elicitation is a CLIENT capability: the server declares nothing for it, so `capabilitiesFor` is unchanged and an
 * `initialize` answer looks the same with or without it. The bridge asks only a session that negotiated
 * `ELICITATION_SINCE` or later AND whose client declared form elicitation (`elicitation: {}`, the `2025-06-18` form, or
 * `elicitation: { form: {} }`). Any other session gets today's behavior: the preview, then a confirm that echoes its
 * `previewHash`. Every arm asks, like tasks (the owner's Q1 A on #4654): it is how a write is gated, not what an agent is
 * shown.
 */
export const ELICITATION_SINCE = '2025-06-18';
/** Whether a session is asked: its negotiated revision and the client's declared capabilities. Pure. */
export const elicitsFor = (revision: string | undefined, client: unknown): boolean => {
  if (revision === undefined || revision < ELICITATION_SINCE) return false;
  const e = (client as { elicitation?: unknown } | undefined)?.elicitation;
  if (e === null || typeof e !== 'object' || Array.isArray(e)) return false;
  return Object.keys(e).length === 0 || (e as { form?: unknown }).form !== undefined;
};
/** How long the bridge waits for the person's answer before it writes nothing. `--elicit-timeout-ms` changes it, for the
 *  test suite's real-timeout arm (#4678). */
export const ELICIT_TIMEOUT_MS = 10 * 60_000;

/** The commands whose confirm can overwrite hand edits: `update-components`, and `update-file` (#4994 PR A), which hands
 *  its `choices` to the same update. */
export const OVERWRITE_CMDS: readonly string[] = ['update-components', 'update-file'];
/** The first use (#4646 step 3): an `update-components` or `update-file` confirm that overwrites hand edits, for every set
 *  or for one. */
export const overwritesHandEdits = (cmd: unknown, args: unknown): boolean => {
  if (!OVERWRITE_CMDS.includes(cmd as string) || args === null || typeof args !== 'object') return false;
  const a = args as { confirm?: unknown; choices?: { handEdits?: unknown; sets?: Record<string, { handEdits?: unknown } | undefined> } };
  if (a.confirm !== true || !a.choices || typeof a.choices !== 'object') return false;
  return a.choices.handEdits === 'overwrite' || Object.values(a.choices.sets ?? {}).some((s) => s?.handEdits === 'overwrite');
};
/**
 * One set of a check, as the update readers need it (#5111). `name` is how the question names the set: the Figma set name
 * for `update-components`, the def id for `update-file`, as its approved question has always named it. They are one
 * string for every def: a set is named for its plan's component (`set.name = plan.component` in the executor), which is the
 * def id, so `update-file`'s per-set choices are matched by `def` as the apply matches them by set name (#5114; the plugin's
 * `test-update-set-names.ts` holds the two equal for every def). `skip`: the check found the set blocked or its updates
 * off, so the confirm leaves it as it is and the question does not name it (#5111).
 */
type CheckRow = { name: unknown; skip: boolean; handEdited: unknown; noBaseline: unknown; drop: unknown };
const readRows = (check: AgentResult | null): CheckRow[] | null => {
  const d = (check?.result as { data?: { update?: { sets?: unknown }; updateFile?: { sets?: unknown; groups?: { off?: unknown; blocked?: unknown } } } } | undefined)?.data;
  if (Array.isArray(d?.update?.sets)) {
    return (d!.update!.sets as { set?: unknown; blockers?: unknown; updatesOff?: unknown; counts?: { handEdited?: unknown; noBaseline?: unknown; drop?: unknown } }[]).map((s) => ({
      name: s.set,
      skip: (Array.isArray(s.blockers) && s.blockers.length > 0) || !!s.updatesOff,
      handEdited: s.counts?.handEdited, noBaseline: s.counts?.noBaseline, drop: s.counts?.drop,
    }));
  }
  if (Array.isArray(d?.updateFile?.sets)) {
    const listed = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
    const off = listed(d!.updateFile!.groups?.off), blocked = listed(d!.updateFile!.groups?.blocked);
    return (d!.updateFile!.sets as { def?: unknown; blocked?: unknown; handEdited?: unknown; noBaseline?: unknown; drop?: unknown }[]).map((s) => ({
      name: s.def,
      skip: s.blocked === true || (typeof s.def === 'string' && (off.includes(s.def) || blocked.includes(s.def))),
      handEdited: s.handEdited, noBaseline: s.noBaseline, drop: s.drop,
    }));
  }
  return null;
};
/**
 * The sets whose hand edits the confirm overwrites, with how many members each has hand-edited, read from its check's
 * result envelope (`update-components`: `update.sets[]`, each `set` and `counts.handEdited`; `update-file`:
 * `updateFile.sets[]`, each `def` and `handEdited`, as `checkedSetOf` writes them), each set's choice resolved as the
 * plugin resolves it (its own `sets[name]` choice, else the run's). A set the check found blocked or off is left out
 * (#5111): the confirm does not touch it. Null when there is no check to read: it ran before this bridge started, or on
 * another one.
 */
export const handEditsOverwritten = (check: AgentResult | null, args: unknown): { set: string; handEdited: number }[] | null => {
  const read = readRows(check);
  if (read === null) return null;
  const c = (args as { choices?: { handEdits?: unknown; sets?: Record<string, Record<string, unknown> | undefined> } }).choices ?? {};
  return read
    .filter((s) => !s.skip)
    .filter((s): s is CheckRow & { name: string; handEdited: number } => typeof s.name === 'string' && typeof s.handEdited === 'number' && s.handEdited > 0)
    .filter((s) => (c.sets?.[s.name]?.handEdits ?? c.handEdits) === 'overwrite')
    .map((s) => ({ set: s.name, handEdited: s.handEdited }));
};
/**
 * How the question names the file (#4646, Q2 A on #4677): the name the plugin's link state carries, quoted, else "this
 * Figma file" (a plugin from before the field, or a host that gives no name). Whitespace and control characters collapse
 * to one space, and a long name is cut at `FILE_NAME_MAX` characters, so a name can't reshape the question. Each `"` in
 * the name becomes `'` (Q4 A on #4684), so the name can't close the quotes early and add a sentence of its own.
 */
export const FILE_NAME_MAX = 80;
export const fileLabel = (name: unknown): string => {
  const clean = typeof name === 'string' ? name.replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').replace(/"/g, "'").trim() : '';
  if (!clean) return 'this Figma file';
  const chars = [...clean];
  return `the Figma file "${chars.length > FILE_NAME_MAX ? `${chars.slice(0, FILE_NAME_MAX - 1).join('').trimEnd()}…` : clean}"`;
};
/** Owner-approved strings (#4646 step 3, 2026-11-28: string 1 C, the rest A): the question, and figma_run's answer when
 *  nothing was sent. The file's name in the first line (Q2 A) is held for approval in its PR. `cmd` names the command
 *  sent: the same sentence with `update-file` named, approved as written for both forms (owner decision 2026-12-06,
 *  #5002 comment 7457422176). */
export const overwriteQuestion = (sets: { set: string; handEdited: number }[] | null, fileName?: unknown, cmd = 'update-components'): string => [
  `Overwrite hand edits in ${fileLabel(fileName)}?`,
  sets === null
    ? `${cmd} will replace the hand edits its check found with Prism3’s values. That check didn't run through this bridge, so it can't list them here.`
    : `${cmd} will replace hand edits with Prism3’s values in ${sets.length === 1 ? '1 set' : `${sets.length} sets`}: ${sets.map((s) => `${s.set} (${s.handEdited} ${s.handEdited === 1 ? 'variant' : 'variants'})`).join(', ')}.`,
  'The plugin saves a named version first. Decline, and nothing is written.',
].join('\n');
/** How long a question waited, for the timeout answer: whole minutes, else seconds. */
export const waitedFor = (ms: number): string => {
  const [n, unit] = ms % 60_000 === 0 ? [ms / 60_000, 'minute'] : [Math.round(ms / 1000), 'second'];
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
};
/** figma_run's answer when the person said no, didn't answer in time, or couldn't be asked; `cmd` names the command that
 *  wasn't sent. A timeout (#5352) is not a failure to ask: the question was put, and it may show only on the machine the
 *  session runs on (a session driven from elsewhere, RESULT 137), so the answer says so. `detail` is the wait for a
 *  timeout, the client's error otherwise. */
export const overwriteRefusal = (why: 'decline' | 'cancel' | 'timeout' | 'error', detail?: string, cmd = 'update-components'): string =>
  why === 'timeout'
    ? `No one answered the question within ${detail}, so ${cmd} wasn't sent and nothing was written. The question may show only on the machine this session runs on. Don't send it again unless the person asks.`
    : why === 'error'
    ? `The person couldn't be asked (${detail}), so ${cmd} wasn't sent and nothing was written.`
    : `The person ${why === 'decline' ? 'declined' : 'dismissed the question'}, so ${cmd} wasn't sent and nothing was written. Don't send it again unless they ask.`;

/** The second use (#4646, the owner's Q1 A on #4677): a `prune` confirm, which deletes what its preview listed. */
export const prunesStale = (cmd: unknown, args: unknown): boolean =>
  cmd === 'prune' && args !== null && typeof args === 'object' && (args as { confirm?: unknown }).confirm === true;
export type PruneCounts = { styles: number; modes: number; variables: number; collections: number; furniture: number };
/**
 * What a prune confirm deletes, counted from its preview's result envelope: `data.prunePlan` (styles, modes, variables and
 * collections, counted as the plugin's `prunePlanCount` counts them) and `data.staleFurniture`, the canvas labels and
 * backdrops a confirm also removes. Null when there is no preview to read.
 */
export const pruneDeletes = (check: AgentResult | null): PruneCounts | null => {
  const d = (check?.result as { data?: { prunePlan?: unknown; staleFurniture?: unknown } } | undefined)?.data;
  const plan = d?.prunePlan as { variables?: unknown; collections?: unknown; modes?: unknown; styles?: unknown } | undefined;
  if (!plan || typeof plan !== 'object') return null;
  const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  const sum = (x: unknown, key: string) => list(x).reduce<number>((n, g) => n + list((g as Record<string, unknown> | null)?.[key]).length, 0);
  return {
    styles: sum(plan.styles, 'names'), modes: sum(plan.modes, 'modes'), variables: sum(plan.variables, 'names'),
    collections: list(plan.collections).length, furniture: list(d?.staleFurniture).length,
  };
};
/** Owner's strings for prune (#4646, Q1 A on #4677), with the file named as the overwrite question names it (Q2 A). */
export const pruneQuestion = (c: PruneCounts | null, fileName?: unknown): string => {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const items = c === null ? [] : [
    [c.styles, 'style', 'styles'], [c.modes, 'mode', 'modes'], [c.variables, 'variable', 'variables'],
    [c.collections, 'collection', 'collections'], [c.furniture, 'canvas label or backdrop', 'canvas labels or backdrops'],
  ].filter(([k]) => (k as number) > 0).map(([k, one, many]) => n(k as number, one as string, many as string));
  return [
    `Delete stale items from ${fileLabel(fileName)}?`,
    c === null
      ? "prune will delete the stale items its check found. That check didn't run through this bridge, so it can't list them here."
      : `prune will delete what its check found stale: ${items.join(', ')}.`,
    'The plugin saves a named version first. Decline, and nothing is written.',
  ].join('\n');
};
/** #4994: the plugin window a person was asked about: its connection, or the same session on a new one. */
type AskedWindow = { readonly conn: unknown; readonly session: string | undefined; readonly fileName: string | null };
/** DRAFT (#4994): a yes that came back after another file or window took the bridge. */
export const anotherWindow = (cmd: string, asked: string | null, now: string | null | undefined): string =>
  `The person was asked about ${fileLabel(asked)}, and ${now === asked ? 'another Prism3 window' : fileLabel(now)} is connected now, so ${cmd} wasn't sent and nothing was written. Run its check again in the file they mean.`;
/** #3299: what a figma_run call says it is for: the file's name, and the window's id where the name isn't enough. */
export type Address = { file?: string; window?: string };
/** The plugin window a command goes to: its file's name, and its session id, new each time the plugin opens. */
export type FileWindow = { file: string | null; window: string | null };
const named = (w: FileWindow): string => `${w.file ? fileLabel(w.file) : 'a file with no name'} (window ${w.window ?? 'unknown'})`;
/**
 * #3299: why `cmd` can't be sent to the window `now`, or null. `sameName` is how many windows that have had this file's name have
 * connected since the bridge started: two may be one file opened twice or reloaded, or two files with one name, and the
 * plugin can't tell which, so the name alone isn't enough then. Pure. DRAFT (#3299): the words.
 */
export const addressRefusal = (cmd: string, to: Address, now: FileWindow, sameName: number): string | null => {
  const none = 'so nothing was sent and nothing was written';
  if (to.file === undefined && to.window === undefined && readsOnly(cmd)) return null;
  if (to.file === undefined && !readsOnly(cmd)) {
    return `${cmd} can write, and this call doesn't name its file, ${none}. Connected now: ${named(now)}. If that is the file you mean, send file with its name.`;
  }
  if (!now.file || !now.window) return `The connected Prism3 plugin doesn't say which file and window it is, ${none}. Update Prism3 in Figma, then try again.`;
  if (to.file !== undefined && to.file !== now.file) return `${cmd} is for ${fileLabel(to.file)}, but connected now is ${named(now)}, ${none}. Ask for the first to be opened in Prism3 with its agent link on.`;
  if (to.window !== undefined && to.window !== now.window) return `${cmd} is for window ${to.window}, but connected now is ${named(now)}, ${none}. A window gets a new id each time Prism3 opens. Check the file, then send its window.`;
  if (to.window === undefined && sameName > 1) return `${sameName} windows have connected for ${fileLabel(now.file)}, and two files can share a name, ${none}. Connected now: window ${now.window}. Run context to check it is the file you mean, then send window too.`;
  return null;
};
/** #3299: on every answer once the connected window isn't the one the last command went to. DRAFT (#3299): the words. */
export type FileChanged = { from: FileWindow; to: FileWindow; note: string };
const fileChanged = (from: FileWindow | null, to: FileWindow | null): FileChanged | null =>
  !from || !to || (from.window === to.window && (from.window !== null || from.file === to.file)) ? null
    : { from, to, note: `The connected window changed since your last command: from ${named(from)} to ${named(to)}. Check which file you mean before you write.` };

/** The third use (#4994): a `panels-clean` confirm, which removes the usage panels, the specs (`of: 'specs'`) or the
 *  style-guide tables (`of: 'tables'`) nobody has edited, as its count listed them under the `previewHash` it echoes. */
export const cleansDocs = (cmd: unknown, args: unknown): boolean =>
  cmd === 'panels-clean' && args !== null && typeof args === 'object' && (args as { confirm?: unknown }).confirm === true;
/** How many the count it echoes found; null when that count did not run here. */
export const docsToClean = (check: AgentResult | null): number | null => {
  const n = (check?.result as { verdict?: { removable?: unknown } } | undefined)?.verdict?.removable;
  return typeof n === 'number' ? n : null;
};
/** #4994, in prune's approved shape; the words approved by the owner, 2027-01-01. */
export const cleanDocsQuestion = (n: number | null, of: unknown, fileName?: unknown): string => {
  const many = of === 'specs' ? 'specs' : of === 'tables' ? 'style-guide tables' : 'usage sheets';
  return [
    `Remove ${many} from ${fileLabel(fileName)}?`,
    n === null ? `Prism3 will remove the ${many} its count listed. That count didn't run through this bridge, so it can't say how many. Edited ones stay.`
      : `Prism3 will remove ${n} ${n === 1 ? many.slice(0, -1) : many} nobody has edited. Edited ones stay.`,
    'Prism3 saves a named version first. Decline, and nothing is written.',
  ].join('\n');
};
/**
 * THE OTHER UPDATE WRITES NOBODY WAS ASKED ABOUT (#4688, the owner's Q-A1 A on #4683). Any `update-components` or
 * `update-file` confirm may also (1) bring each member with no as-built record to the plan, where its set's `noBaseline` choice is
 * `update`, or none is made and its hand edits are overwritten (`noRecordFor` in `update-apply.ts`; with neither the set waits, #7098), where a hand
 * edit can't be told from the plan, and (2) keeps and marks deprecated each member the plan no longer has (the check's
 * `drop`, which since #4929 leaves out a member an earlier update already marked). Both go through the same question.
 */
export const updatesConfirm = (cmd: unknown, args: unknown): boolean =>
  OVERWRITE_CMDS.includes(cmd as string) && args !== null && typeof args === 'object' && (args as { confirm?: unknown }).confirm === true;
type SetCount = { set: string; n: number };
type NoRecordChoices = { noBaseline?: unknown; handEdits?: unknown; sets?: Record<string, { noBaseline?: unknown; handEdits?: unknown } | undefined> };
/** #7098: whether these choices bring a set's unrecorded members to the plan, as the plugin reads them. */
const writesUnrecorded = (c: NoRecordChoices, set?: string): boolean => {
  const own = set === undefined ? undefined : c.sets?.[set], bare = own?.noBaseline ?? c.noBaseline;
  return bare === undefined ? (own?.handEdits ?? c.handEdits) === 'overwrite' : bare === 'update';
};
/**
 * From the check's result envelope (`update.sets[]`, each `set` and `counts.noBaseline` / `counts.drop`; `update-file`:
 * `updateFile.sets[]`, each `def`, `noBaseline` and `drop`, as `checkedSetOf` writes them): the sets whose unrecorded
 * members the confirm brings to the plan, each set's `noBaseline` choice resolved as the plugin resolves it (its own
 * `sets[name]`, else the run's, else what its hand-edit choice says; a set's name is its def id, see `CheckRow`), and the sets where it marks
 * members deprecated. A set the check found blocked or off is in neither list (#5111). Null when there is no check to
 * read, as for `handEditsOverwritten`. A count that is not a number reads as none.
 */
export const unrecordedAndDrops = (check: AgentResult | null, args: unknown): { unrecorded: SetCount[]; drops: SetCount[] } | null => {
  const read = readRows(check);
  if (read === null) return null;
  const c = ((args as { choices?: NoRecordChoices }).choices ?? {}) as NoRecordChoices;
  const counted = (k: 'noBaseline' | 'drop') => read
    .filter((s) => !s.skip)
    .filter((s): s is CheckRow & { name: string } => typeof s.name === 'string' && typeof s[k] === 'number' && (s[k] as number) > 0)
    .map((s) => ({ set: s.name, n: s[k] as number }));
  return {
    unrecorded: counted('noBaseline').filter((s) => writesUnrecorded(c, s.set)),
    drops: counted('drop'),
  };
};
/** Whether a confirm with no readable check may still bring unrecorded members to the plan: some set's choice says so. */
const mayUpdateUnrecorded = (args: unknown): boolean => {
  const c = ((args as { choices?: NoRecordChoices }).choices ?? {}) as NoRecordChoices;
  return writesUnrecorded(c) || Object.keys(c.sets ?? {}).some((s) => writesUnrecorded(c, s));
};
const setList = (list: SetCount[]): string =>
  `${list.length === 1 ? '1 set' : `${list.length} sets`}: ${list.map((s) => `${s.set} (${s.n} ${s.n === 1 ? 'variant' : 'variants'})`).join(', ')}`;
/**
 * The update question (#4688). Its strings are owner-approved 2026-12-07 (option A on #5110): one question per
 * confirm, as Q-A1 A asked, in #4677's approved three-part shape. With a hand-edit overwrite to ask about, its approved
 * first line and its line come first, word for word; otherwise the first line is `Update components in …?`.
 * Then one line for the unrecorded members and one for the members marked deprecated, each naming its sets with
 * counts, or, with no check to read, one line saying what may happen. The approved last line closes it.
 * `hand` is the hand-edit part: undefined when the confirm overwrites none, null when it does but there is no check.
 */
export const updateQuestion = (
  hand: { set: string; handEdited: number }[] | null | undefined,
  extra: { unrecorded: SetCount[]; drops: SetCount[] } | null,
  unrecordedPossible: boolean,
  fileName?: unknown,
  cmd = 'update-components',
): string => {
  const handLines = hand === undefined ? [] : overwriteQuestion(hand, fileName, cmd).split('\n').slice(0, 2);
  const lines = handLines.length ? handLines : [`Update components in ${fileLabel(fileName)}?`]; // owner-approved 2026-12-07 (#4688)
  if (extra === null) {
    // owner-approved 2026-12-07 (#4688), as is asking at all with no check to read: nothing to count from. The
    // hand-edit line, when there is one, already says why.
    const what = unrecordedPossible ? 'bring any variants with no record of how Prism3 built them to Prism3’s values, and mark any variants Prism3 no longer expects as deprecated' : 'mark any variants Prism3 no longer expects as deprecated';
    lines.push(hand === null
      ? `It may also ${what}.`
      : `${cmd} may ${what}. That check didn't run through this bridge, so it can't list them here.`);
  } else {
    // owner-approved 2026-12-07 (#4688): from the check's counts.
    if (extra.unrecorded.length) lines.push(`${cmd} will bring variants with no record of how Prism3 built them to Prism3’s values, so a hand edit on one would be lost, in ${setList(extra.unrecorded)}.`);
    if (extra.drops.length) lines.push(`${cmd} will mark variants Prism3 no longer expects as deprecated, and keep them, in ${setList(extra.drops)}.`);
  }
  lines.push('The plugin saves a named version first. Decline, and nothing is written.');
  return lines.join('\n');
};

/**
 * The question a confirm needs before it is sent (#4646 step 3 and Q1 A), or null when it is not one the person is asked
 * about, or when its check found it discards nothing. `check` is the check this bridge ran whose `previewHash` the confirm
 * echoes, or null when the bridge has none: then the person is asked anyway, and told the items can't be listed (Q3 A).
 * `fileName` is the plugin's link-state name, which both questions put in their first line (`fileLabel`).
 * #4688: an update confirm is also asked about when it brings unrecorded members to the plan or marks members
 * deprecated (`updateQuestion`); one that only overwrites hand edits gets #4677's approved question, word for word.
 */
export const writeQuestion = (cmd: unknown, args: unknown, check: AgentResult | null, fileName?: unknown): string | null => {
  if (updatesConfirm(cmd, args)) {
    const handSets = overwritesHandEdits(cmd, args) ? handEditsOverwritten(check, args) : undefined;
    const hand = handSets !== undefined && handSets !== null && handSets.length === 0 ? undefined : handSets;
    const extra = unrecordedAndDrops(check, args);
    const none = extra !== null && !extra.unrecorded.length && !extra.drops.length;
    if (none) return hand === undefined ? null : overwriteQuestion(hand, fileName, cmd as string);
    return updateQuestion(hand, extra, mayUpdateUnrecorded(args), fileName, cmd as string);
  }
  if (prunesStale(cmd, args)) {
    const c = pruneDeletes(check);
    return c !== null && Object.values(c).every((k) => k === 0) ? null : pruneQuestion(c, fileName);
  }
  if (cleansDocs(cmd, args)) {
    const n = docsToClean(check);
    return n === 0 ? null : cleanDocsQuestion(n, (args as { of?: unknown }).of, fileName);
  }
  return null;
};

/**
 * SKILLS OVER MCP (#4646 step 2). The skills the bridge serves as MCP skills (`skills/list`, `skills/get`, and each file
 * at `skill://<name>/<path>`), from the same checkout files as the `prism3://skills/…` resources, read once at start.
 * `prism3-bridge` (Q3 A, 2026-11-28) is `BRIDGE_INSTRUCTIONS` verbatim plus figma_run's long-run line, as a skill only:
 * `instructions` and `readFirst` stay as they are, and it is not a resource.
 * Arm 2 only, like the resources. They are not listed in `resources/list`, which stays the five approved resources
 * (Q3300.3 A): a client that speaks the extension finds them through `skills/list`, and an older client keeps reading
 * `prism3://skills/…`. `prism3-build-screens` (#4662) is a skill only, like `prism3-bridge`: whether it also gets a
 * `prism3://` resource is the owner's call (Q3300.3 A), not taken here. `prism3-motion` and `prism3-theme` (#4646, owner
 * decision of 2026-12-02), which `prism3-build-screens` tells the agent to use, are skills only on the same terms.
 */
export const BRIDGE_SKILLS = ['prism3-rebind', 'prism3-build-ui', 'prism3-bridge', 'prism3-build-screens', 'prism3-motion', 'prism3-theme'] as const;
/** The URI prefix every served skill file sits under (the SDK's default). */
export const SKILL_BASE = 'skill://';
type SkillFolder = { name: string; files: Record<string, string> } | { name: string; error: string };
/** Every file in each served skill's folder, by path under the folder; a folder that cannot be read is kept as its error. */
export const loadSkillFiles = (root = REPO_ROOT): SkillFolder[] => BRIDGE_SKILLS.map((name) => {
  const dir = join(root, 'skills', name);
  try {
    const files: Record<string, string> = {};
    for (const rel of (readdirSync(dir, { recursive: true }) as string[]).map((r) => r.split('\\').join('/')).sort()) {
      const abs = join(dir, rel);
      if (statSync(abs).isFile()) files[rel] = readFileSync(abs, 'utf8');
    }
    if (!files['SKILL.md']) return { name, error: `skills/${name} has no SKILL.md` };
    return { name, files };
  } catch (e) { return { name, error: `cannot read skills/${name} — ${(e as Error).message}` }; }
});

/** Server capabilities. `logging` is declared because the bridge streams the plugin's console lines as
 *  `notifications/message`, which MCP allows only from a server that declares it; the SDK refuses to send them otherwise
 *  (#4646). `tasks` (#4646 step 1): `figma_run` can run as a task, and `tasks/list` lists them. No `cancel`: the plugin
 *  cannot stop a command once it has it. `tasks` goes only to a session at `TASKS_SINCE` or later (`capabilitiesFor`). */
export const CAPABILITIES = {
  tools: { listChanged: false }, resources: { listChanged: false }, logging: {},
  tasks: { list: {}, requests: { tools: { call: {} } } },
  // #4646 step 2: Skills over MCP (SEP-2640). The SDK declares it when the skills are attached; `createMcpServer` checks
  // that what it declared is this, since `initialize` answers with this object.
  extensions: { 'io.modelcontextprotocol/skills': {} },
};
/** What a session is offered, by arm and revision: below arm 2 there are no resources and no skills (#3440), and below
 *  `TASKS_SINCE` no tasks. `server/discover` asks with no revision and gets no tasks: on `2026-07-28` Tasks are an
 *  extension (SEP-2663), a different surface the bridge does not serve. Skills are a custom-method extension, served at
 *  any revision. */
export const capabilitiesFor = (arm: BridgeArm, revision?: string) => {
  const { tools, resources, logging, tasks, extensions } = CAPABILITIES;
  return {
    tools,
    ...(armView(arm).resources ? { resources } : {}),
    logging,
    ...(revision !== undefined && revision >= TASKS_SINCE ? { tasks } : {}),
    ...(armView(arm).skills ? { extensions } : {}),
  };
};

/* ── the adherence test's arms (#3440, Q3440.3 A) ───────────────────────────────────────────────────── */

/**
 * WHAT A FRESH AGENT IS SHOWN, by arm, for the agent-adherence test (#3440 §2). `PRISM3_BRIDGE_ARM` picks one; unset is
 * arm 2, today's bridge, so nothing changes for anyone who doesn't set it.
 *   · 0 (F0) — the tools and nothing else: no `instructions`, no `readFirst`, no resources capability, and
 *     `figma_run context` refused here, before it reaches the plugin. `context` is also left out of the tools' command
 *     list and `figma_status`'s `commands`, so the arm does not advertise what it refuses.
 *   · 1 (F1) — arm 0 plus the note: `instructions` and `readFirst`. Still no resources and no `context`.
 *   · 2 (F2) — the note, the five resources, the skills (#4646 step 2) and `context`.
 * `test-agent-bridge.ts` (`arm/…`) reads arm 0's and arm 1's bodies for sentinels it writes itself, never read from
 * `BRIDGE_INSTRUCTIONS`.
 */
export type BridgeArm = 0 | 1 | 2;
export const DEFAULT_ARM: BridgeArm = 2;
/** `PRISM3_BRIDGE_ARM`'s value → an arm, or null for anything but `0`, `1` or `2` (the server then refuses to start). */
export const parseArm = (v: string | undefined): BridgeArm | null => (v === undefined || v === '' ? DEFAULT_ARM : v === '0' ? 0 : v === '1' ? 1 : v === '2' ? 2 : null);
/** The arm's view: whether it sends the note, serves the resources and the skills, and answers `context`. */
export const armView = (arm: BridgeArm) => ({ note: arm >= 1, resources: arm >= 2, skills: arm >= 2, context: arm >= 2 });
/** The command the arms below 2 refuse at the bridge. */
const CONTEXT_CMD = 'context';
/** The refusal arms 0 and 1 answer `figma_run context` with: the protocol's own code for a command a build lacks. */
export const ARM_REFUSAL = { code: 'unknown-command', message: 'context is not a command this bridge runs' } as const;

/**
 * ONE LINE PER `figma_run` CALL, for `--record <file>` (#3440 §3, V7 and refused attempts). Each call writes an
 * `attempt` line before anything runs (so a call the bridge refuses, or one cut off by a crash, is still on record) and an
 * `outcome` line when it ends, with the same `seq`. `args` are kept whole: `run-code`'s `code` is what V7 is scored from.
 * A plain call that times out ends with `tool-error`, but its run goes on (#4646): when that run settles, a `late` line
 * with the same `seq` and the run's id (`runId`) records how it ended (#4656 item 2). It is its own kind, so a reader that
 * keys `outcome` lines by `seq` still reads the call's outcome, the one the agent saw, and counts the call once. A run
 * settles once, so it writes one `late` line at most: a result the plugin repeats, or one that lands after the bridge
 * timed the run out (`hungMs`), writes none.
 */
export type RecordLine =
  | { kind: 'attempt'; seq: number; at: string; arm: BridgeArm; cmd: unknown; args: unknown }
  | { kind: 'outcome'; seq: number; at: string; outcome: 'refused-by-bridge' | 'tool-error' | 'ok' | 'not-ok'; error?: unknown }
  | { kind: 'late'; seq: number; runId: string; at: string; outcome: 'tool-error' | 'ok' | 'not-ok'; error?: unknown };
export const createRecorder = (write: (line: string) => void, now: () => Date = () => new Date()) => {
  let seq = 0;
  return {
    attempt: (arm: BridgeArm, cmd: unknown, args: unknown): number => { seq += 1; write(JSON.stringify({ kind: 'attempt', seq, at: now().toISOString(), arm, cmd, args } satisfies RecordLine) + '\n'); return seq; },
    outcome: (s: number, outcome: Extract<RecordLine, { kind: 'outcome' }>['outcome'], error?: unknown): void => {
      write(JSON.stringify({ kind: 'outcome', seq: s, at: now().toISOString(), outcome, ...(error !== undefined ? { error } : {}) } satisfies RecordLine) + '\n');
    },
    late: (s: number, runId: string, outcome: Extract<RecordLine, { kind: 'late' }>['outcome'], error?: unknown): void => {
      write(JSON.stringify({ kind: 'late', seq: s, runId, at: now().toISOString(), outcome, ...(error !== undefined ? { error } : {}) } satisfies RecordLine) + '\n');
    },
  };
};
export type Recorder = ReturnType<typeof createRecorder>;
export type RpcOptions = { arm?: BridgeArm; record?: Recorder; elicitTimeoutMs?: number; saveRoot?: string };

/* ── saving a result to a file (#4753, the owner's B on #4718 Q3) ───────────────────────────────────── */

/**
 * `figma_run {saveTo, overwrite?}` writes the result envelope to a file and answers with a short envelope, so an agent
 * never has to re-emit a long result (a `scan-facts` slice is about 24,000 characters) to save it. The file holds exactly
 * the text a plain call returns: `JSON.stringify(result, null, 2)`, as UTF-8, so `scan-script.ts bridge-join` reads a saved
 * slice the same as one the agent saved by hand.
 *
 * WHERE IT MAY WRITE. Only under one directory, the save root, named when the bridge starts (`--save-root <dir>` or
 * `PRISM3_BRIDGE_SAVE_ROOT`); a bridge started without one refuses every `saveTo`. Each refusal names its reason and comes
 * before the command is sent, so a refused path runs nothing:
 *   · a `..` segment anywhere in the path (`traversal`), checked before the path is resolved;
 *   · a path that resolves outside the root (`outside`): a relative path is read from the root, an absolute one as given;
 *   · a directory that does not exist (the bridge makes no directories: make it first);
 *   · a directory that leads outside the root through a symbolic link, or a file that is a symbolic link (`symlink`),
 *     with or without `overwrite`;
 *   · a file that already exists, unless `overwrite: true` (`exists`), and, with it, a file with another hard link;
 *   · a path that ends in a slash (it names a directory, not a file).
 * The checks run again just before the write, which opens the file with `O_NOFOLLOW` (and `O_EXCL` unless overwriting).
 * `O_NOFOLLOW` covers the last path component only: a file put in place as a link in between is refused by the system,
 * but a parent directory swapped for a link between the re-check and the open is not. The file is left mode 0600, an
 * overwritten one too.
 *
 * Writes only the local file: no new network reach, no new dependency (`node:fs` only).
 */
export const SAVE_ROOT_ENV = 'PRISM3_BRIDGE_SAVE_ROOT';
/** At most this many of `result.data`'s number, boolean and null fields go in the short envelope. */
export const SAVE_FIELDS_MAX = 24;
export type SaveTarget = { path: string; overwrite: boolean };
/** The save root as the bridge holds it: as given, and with every link resolved. */
export type SaveRoot = { given: string; real: string };

/** A `--save-root` value → the root, or why it can't be one. */
export const openSaveRoot = (dir: string): SaveRoot | { error: string } => {
  const given = resolve(dir);
  let real: string;
  try { real = realpathSync(given); } catch { return { error: `save root ${given} does not exist` }; }
  if (!statSync(real).isDirectory()) return { error: `save root ${given} is not a directory` };
  return { given, real };
};

/** `inside(root, p)`: `p` is `root` itself or a path under it. */
const within = (root: string, p: string) => { const r = relative(root, p); return r === '' || (!r.startsWith('..') && !isAbsolute(r)); };

/** What `underSaveRoot` found: the path as asked, its directory with every link resolved, the file's path, and its `lstat`. */
type RootPath = { asked: string; dir: string; dirReal: string; path: string; st: ReturnType<typeof lstatSync> | undefined };

/** A path argument that isn't text, is empty or holds a NUL byte → its refusal; otherwise null. */
const badPathText = (verb: 'saveTo' | 'codeFile', given: unknown): string | null =>
  typeof given !== 'string' || given === '' || given.includes('\0') ? `${verb} must be a file path under the save root` : null;

const codeFileHardLink = (asked: string) => `codeFile: ${asked} has another hard link: refused, since it may be the same file as one outside the save root`;

/**
 * The read/write boundary `saveTo` and `codeFile` share (#5167, after #4753): one function, so a fix to one reaches the
 * other. `write` is `saveTo`; `hardLinks` refuses a file that has another hard link, which may be the same file as one
 * outside the root (`saveTo` sets it when replacing a file, `codeFile` always). In order: a path that isn't text, no root,
 * a trailing slash, a `..` segment, a path outside the root, a directory that leads outside it through a link, a file that
 * is a link, and a file that isn't a regular file, then the hard-link rule. `st` is undefined when the file doesn't exist.
 * Reads the disk and writes nothing.
 */
const underSaveRoot = (root: SaveRoot | undefined, verb: 'saveTo' | 'codeFile', given: unknown, o: { write: boolean; hardLinks: boolean }): { found: RootPath } | { refusal: string } => {
  const bad = badPathText(verb, given);
  if (bad !== null) return { refusal: bad };
  const want = given as string;
  if (!root) return { refusal: `${verb}: this bridge was started without a save root (--save-root <dir> or ${SAVE_ROOT_ENV}), so it ${o.write ? 'saves nothing' : 'reads no files'}; nothing was run` };
  if (/[\\/]$/.test(want)) return { refusal: `${verb}: ${want} ends in a slash: name a file, not a directory` };
  if (want.split(/[\\/]+/).includes('..')) return { refusal: `${verb}: traversal ('..') is refused: name a path inside the save root ${root.given}` };
  const asked = isAbsolute(want) ? resolve(want) : resolve(root.real, want);
  if (!within(root.given, asked) && !within(root.real, asked)) return { refusal: `${verb}: ${asked} is outside the save root ${root.given}` };
  if (o.write && (asked === root.given || asked === root.real)) return { refusal: `${verb}: name a file inside the save root, not the root itself` };
  const dir = dirname(asked);
  let dirReal: string;
  try { dirReal = realpathSync(dir); } catch { return { refusal: o.write ? `saveTo: the directory ${dir} does not exist: make it first (the bridge makes no directories)` : `${verb}: ${asked} does not exist` }; }
  if (!within(root.real, dirReal)) return { refusal: `${verb}: ${asked} leads outside the save root through a symbolic link` };
  if (o.write && !statSync(dirReal).isDirectory()) return { refusal: `saveTo: ${dir} is not a directory` };
  const path = join(dirReal, basename(asked));
  let st: ReturnType<typeof lstatSync> | undefined;
  try { st = lstatSync(path); } catch { st = undefined; }
  if (st?.isSymbolicLink()) return { refusal: o.write ? `saveTo: ${asked} is a symbolic link: refused, with or without overwrite` : `codeFile: ${asked} is a symbolic link: name the file it points to` };
  if (st && !st.isFile()) return { refusal: o.write ? `saveTo: ${asked} exists and is not a file` : `codeFile: ${asked} is not a file` };
  if (st && o.hardLinks && st.nlink > 1) return { refusal: o.write ? `saveTo: ${asked} has another hard link: refused, since replacing it would change the file it shares` : codeFileHardLink(asked) };
  return { found: { asked, dir, dirReal, path, st } };
};

/**
 * `saveTo` and `overwrite` from a figma_run call → nothing to save, a target, or a refusal that names its reason. Reads the
 * disk (the directory and the file) but writes nothing.
 */
export const checkSaveTarget = (root: SaveRoot | undefined, saveTo: unknown, overwrite: unknown): null | { target: SaveTarget } | { refusal: string } => {
  if (saveTo === undefined) return overwrite === undefined ? null : { refusal: 'overwrite goes with saveTo: name the file to save to' };
  const bad = badPathText('saveTo', saveTo);
  if (bad !== null) return { refusal: bad };
  if (overwrite !== undefined && typeof overwrite !== 'boolean') return { refusal: 'overwrite must be true or false' };
  const u = underSaveRoot(root, 'saveTo', saveTo, { write: true, hardLinks: overwrite === true });
  if ('refusal' in u) return u;
  const { asked, path, st } = u.found;
  if (st && overwrite !== true) return { refusal: `saveTo: ${asked} already exists: pass overwrite: true to replace it` };
  return { target: { path, overwrite: overwrite === true } };
};

/** FNV-1a over UTF-16 code units, as 8 hex digits: the hash `scan-facts` and `scan-script.ts` report for a text. */
export const fnvHex = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

/**
 * Writes one result envelope to its target (the checks again first) and returns the short envelope figma_run answers with:
 * the run's id, command and `ok`, the file's path, its UTF-8 byte length and FNV hash, and `fields`: the number, boolean and
 * null fields of `result.data` (at most `SAVE_FIELDS_MAX`), so the caller can read a slice's `slices` and `slice` without
 * reading the file. `fields` never holds a string: a string in a result can be a layer's name, and a `scan-facts` slice's
 * `text` can be as short as one character (the last slice is whatever is left), so no length limit keeps it out (#4754 S1).
 * A failed result is saved too, with its error's code (a string, cut to 64 characters; dropped otherwise, #4754 N1) and
 * the first 200 characters of its message. Throws, with the reason, when the
 * file can't be written.
 */
export const saveResult = (root: SaveRoot, target: SaveTarget, result: AgentResult, saveTo: string) => {
  const again = checkSaveTarget(root, saveTo, target.overwrite || undefined);
  if (!again || 'refusal' in again) throw new Error(again ? again.refusal : 'saveTo: nothing to save');
  const body = JSON.stringify(result, null, 2);
  const bytes = Buffer.from(body, 'utf8');
  const NOFOLLOW = fsConstants.O_NOFOLLOW ?? 0;
  const flags = fsConstants.O_WRONLY | fsConstants.O_CREAT | NOFOLLOW | (target.overwrite ? fsConstants.O_TRUNC : fsConstants.O_EXCL);
  const fd = openSync(again.target.path, flags, 0o600);
  try {
    if (target.overwrite) fchmodSync(fd, 0o600); // the create mode applies only to a new file
    writeSync(fd, bytes, 0, bytes.length, 0);
  } finally { closeSync(fd); }
  const data = (result as { result?: { data?: unknown } }).result?.data;
  const fields: Record<string, number | boolean | null> = {};
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (Object.keys(fields).length >= SAVE_FIELDS_MAX) break;
      if (k.length > 64) continue;
      if (v === null || typeof v === 'number' || typeof v === 'boolean') fields[k] = v;
    }
  }
  const err = (result as { error?: { code?: unknown; message?: unknown } }).error;
  return {
    id: result.id, cmd: result.cmd, ok: result.ok, ...(typeof result.fileName === 'string' ? { fileName: result.fileName } : {}),
    savedTo: again.target.path, bytes: bytes.length, fnv: fnvHex(body), fields,
    ...(result.ok === false && err ? { error: { code: typeof err.code === 'string' ? err.code.slice(0, 64) : undefined, message: typeof err.message === 'string' ? err.message.slice(0, 200) : undefined } } : {}),
  };
};

/* ── reading run-code's body from a file (#5167, the owner's A, 2026-12-12) ─────────────────────────── */

/**
 * `figma_run {cmd: 'run-code', codeFile}` reads the code from a file under the save root and sends it as `args.code`,
 * unchanged. It exists because the caller's tool-call layer, above the bridge, rewrote `\uXXXX` escapes in pasted code and
 * cut off scripts from 40 KB up (#5167; the bridge itself carries the body whole, which #5300's test holds). An agent's
 * file tool touches neither, so the script is written to a file and the bridge reads it.
 *
 * WHERE IT MAY READ. The save root only, with `saveTo`'s boundary: a `..` segment anywhere in the path, a path that
 * resolves outside the root, a directory that leads outside it through a symbolic link, and a file that is a symbolic
 * link are each refused by name. So are a file that doesn't exist, one that is not a regular file, one over
 * `CODE_FILE_MAX` bytes, and one that is not UTF-8. Every refusal comes before anything is sent, so a refused call runs
 * nothing. The file is opened with `O_NOFOLLOW` and its size read from the open file, so a file swapped for a link
 * after the check is refused by the system; as with `saveTo`, a parent directory swapped for a link between the check
 * and the open is not. The bytes are decoded as UTF-8 with no replacement (`fatal`) and the byte-order mark kept, so
 * the code sent is the file's text exactly.
 *
 * Exactly one of `args.code` and `codeFile` names the code: both, or neither for `run-code`, is refused; `codeFile` with
 * any other command is refused. Reads the local file only: no new network reach, no new dependency (`node:fs` only).
 */
/** The largest code file read, in bytes: 1 MiB, past the 58 KB and 86 KB scripts of #5167 with room to spare. */
export const CODE_FILE_MAX = 1024 * 1024;

/** `codeFile` from a figma_run call → the file's text, or a refusal that names its reason. Reads the disk, writes nothing. */
export const readCodeFile = (root: SaveRoot | undefined, codeFile: unknown, betweenLstatAndOpen?: (path: string) => void): { code: string; path: string; bytes: number } | { refusal: string } => {
  const u = underSaveRoot(root, 'codeFile', codeFile, { write: false, hardLinks: true });
  if ('refusal' in u) return u;
  const { asked, path, st } = u.found;
  if (!st) return { refusal: `codeFile: ${asked} does not exist` };
  if (st.size > CODE_FILE_MAX) return { refusal: `codeFile: ${asked} is ${st.size} bytes, over the ${CODE_FILE_MAX}-byte limit` };
  // TEST SEAM (#5307): `betweenLstatAndOpen` runs where a racing process would swap the path, after every lstat check and
  // before the open, so a test can make the race real and reach the fd checks below. It is a parameter, not module state,
  // and the one production caller (`figma_run`) passes none, so in production it is `undefined` and this line does nothing.
  // `test-agent-bridge.ts` (`codefile/seam-inert`) reads this file and fails if a second call site or a third argument appears.
  betweenLstatAndOpen?.(path);
  let buf: Buffer;
  try {
    // O_NONBLOCK: a file swapped for a FIFO after the lstat would otherwise block this open until a writer appears.
    const fd = openSync(path, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0) | (fsConstants.O_NONBLOCK ?? 0));
    try {
      const open = fstatSync(fd);
      if (!open.isFile()) return { refusal: `codeFile: ${asked} is not a file` };
      if (open.nlink > 1) return { refusal: codeFileHardLink(asked) };
      const size = open.size;
      if (size > CODE_FILE_MAX) return { refusal: `codeFile: ${asked} is ${size} bytes, over the ${CODE_FILE_MAX}-byte limit` };
      buf = readFileSync(fd);
    } finally { closeSync(fd); }
  } catch (e) { return { refusal: `codeFile: ${asked} could not be read: ${(e as Error).message}` }; }
  if (buf.length > CODE_FILE_MAX) return { refusal: `codeFile: ${asked} is ${buf.length} bytes, over the ${CODE_FILE_MAX}-byte limit` };
  let code: string;
  try { code = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf); } catch { return { refusal: `codeFile: ${asked} is not UTF-8 text` }; }
  return { code, path, bytes: buf.length };
};

/* ── RFC 6455 framing ───────────────────────────────────────────────────────────────────────────────── */

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
/** `Sec-WebSocket-Accept` for a client key (RFC 6455 §4.2.2). */
export const acceptKey = (key: string): string => createHash('sha1').update(key + GUID).digest('base64');

export const OP = { cont: 0x0, text: 0x1, binary: 0x2, close: 0x8, ping: 0x9, pong: 0xa } as const;
/** Largest message accepted from a client; a build's result with its telemetry is well under this. */
const MAX_MESSAGE = 64 * 1024 * 1024;
/** Largest message accepted before a connection has paired: a `pair`, or a `hello` with its link state and held ids. */
export const MAX_UNPAIRED_MESSAGE = 16 * 1024;
/** How long a closed connection has to answer the close before its socket is dropped. */
const CLOSE_WAIT_MS = 2000;

/** One unmasked server frame (servers never mask, §5.1). */
export const encodeFrame = (opcode: number, payload: Buffer): Buffer => {
  const n = payload.length;
  const head = n < 126 ? Buffer.alloc(2) : n < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
  head[0] = 0x80 | opcode;
  if (n < 126) head[1] = n;
  else if (n < 65536) { head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, payload]);
};

/**
 * Incremental decoder for CLIENT frames: buffers bytes, unmasks, reassembles fragmented messages, and
 * reports protocol violations instead of guessing. Every client frame must be masked (§5.1). A close or a violation
 * ends it: whatever arrives after that is dropped, not buffered. `limit` is read per frame, so it can rise once a
 * connection pairs.
 */
export const createDecoder = (on: {
  message(text: string): void;
  ping(payload: Buffer): void;
  close(code: number, reason: string): void;
  error(code: number, why: string): void;
}, limit: () => number = () => MAX_MESSAGE) => {
  let done = false;
  let buf = Buffer.alloc(0);
  let parts: Buffer[] = [];
  let partsLen = 0;
  let fragOpcode = -1;
  const stop = () => { done = true; buf = Buffer.alloc(0); parts = []; };
  const fail = (code: number, why: string) => { stop(); on.error(code, why); };
  return (chunk: Buffer): void => {
    if (done) return;
    buf = Buffer.concat([buf, chunk]);
    while (!done) {
      if (buf.length < 2) return;
      const fin = (buf[0] & 0x80) !== 0;
      const opcode = buf[0] & 0x0f;
      const masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f;
      let off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) {
        if (buf.length < 10) return;
        const big = buf.readBigUInt64BE(2);
        if (big > BigInt(MAX_MESSAGE)) { fail(1009, 'frame too large'); return; }
        len = Number(big); off = 10;
      }
      if (!masked) { fail(1002, 'client frames must be masked'); return; }
      // Checked on the declared length, before the payload is held.
      if (opcode >= 0x8) { if (!fin || len > 125) { fail(1002, 'control frames are unfragmented and ≤125 bytes'); return; } }
      else if (partsLen + len > limit()) { fail(1009, 'message too large'); return; }
      if (buf.length < off + 4 + len) return;
      const mask = buf.subarray(off, off + 4);
      const payload = Buffer.from(buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      buf = buf.subarray(off + 4 + len);
      if (opcode >= 0x8) {
        if (opcode === OP.close) { stop(); on.close(len >= 2 ? payload.readUInt16BE(0) : 1005, payload.subarray(2).toString('utf8')); }
        else if (opcode === OP.ping) on.ping(payload);
        continue; // pong: nothing to do
      }
      if (opcode === OP.cont) {
        if (fragOpcode < 0) { fail(1002, 'continuation without a message'); return; }
      } else {
        if (fragOpcode >= 0) { fail(1002, 'new message inside a fragmented one'); return; }
        if (opcode !== OP.text && opcode !== OP.binary) { fail(1002, `unknown opcode ${opcode}`); return; }
        fragOpcode = opcode;
      }
      if (len) parts.push(payload);
      partsLen += payload.length;
      if (fin) {
        const whole = Buffer.concat(parts);
        const wasText = fragOpcode === OP.text;
        parts = []; partsLen = 0; fragOpcode = -1;
        if (wasText) on.message(whole.toString('utf8'));
        else fail(1003, 'the bridge speaks text frames only');
      }
    }
  };
};

/* ── pairing (#3204) ───────────────────────────────────────────────────────────────────────────────── */

/** Where the secret lives: `$PRISM3_BRIDGE_CONFIG`, else the user's config directory (`%APPDATA%` on Windows,
 *  `$XDG_CONFIG_HOME` or `~/.config` elsewhere), under `prism3/`. */
export const bridgeConfigPath = (env: NodeJS.ProcessEnv = process.env): string => {
  if (env.PRISM3_BRIDGE_CONFIG) return resolve(env.PRISM3_BRIDGE_CONFIG);
  const base = process.platform === 'win32' && env.APPDATA ? env.APPDATA : env.XDG_CONFIG_HOME || join(homedir(), '.config');
  return join(base, 'prism3', 'figma-bridge.json');
};

/** Read the secret, or make one (`rotate` always makes a new one). The file is written user-only (0600) in a user-only
 *  directory (0700); a file found readable by others is narrowed back to 0600 and named on stderr. */
export const loadSecret = (path: string, opts: { rotate?: boolean; say?: (s: string) => void } = {}): { secret: Buffer; created: boolean } => {
  const say = opts.say ?? (() => undefined);
  if (!opts.rotate && existsSync(path)) {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as { secret?: unknown };
    if (typeof raw.secret === 'string' && /^[0-9a-f]{64}$/.test(raw.secret)) {
      if (process.platform !== 'win32' && (statSync(path).mode & 0o077) !== 0) { chmodSync(path, 0o600); say(`narrowed ${path} to mode 0600: it was readable by others`); }
      return { secret: Buffer.from(raw.secret, 'hex'), created: false };
    }
    say(`${path} holds no usable secret: making a new one`);
  }
  const secret = randomBytes(32);
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  writeFileSync(path, JSON.stringify({ v: 1, secret: secret.toString('hex') }) + '\n', { mode: 0o600 });
  // `mode` applies only when the file is created; a rotated file keeps its old mode unless it is set again.
  if (process.platform !== 'win32') chmodSync(path, 0o600);
  return { secret, created: true };
};

/** Wrong codes allowed before the code is retired and a new one printed. */
export const MAX_PAIR_FAILS = 5;
/** How long a code is live after it is issued (the owner's Q3204.5 A). */
export const CODE_TTL_MS = 10 * 60_000;
/** Codes retired by wrong guesses before pairing closes until the next request (Q3204.5 A). */
export const MAX_RETIREMENTS = 3;
/** How long a connection may take to pair or prove itself before it is closed. */
export const AUTH_MS = 120_000;

const hmac = (key: string | Buffer, msg: string): Buffer => createHmac('sha256', key).update(msg, 'utf8').digest();
const sameHex = (want: Buffer, got: unknown): boolean => {
  if (typeof got !== 'string' || !/^[0-9a-f]{64}$/.test(got)) return false;
  return timingSafeEqual(want, Buffer.from(got, 'hex'));
};
const newCode = (): string => Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

/** The server's half of the pairing: the token the secret gives, the open code, and the two checks.
 *
 *  A CODE IS LIVE ONLY FOR A WINDOW (the owner's Q3204.5 A). None is issued at start: `request()` issues one on demand
 *  (`figma_status` while no plugin is connected, or a `--pair` start), and keeps a live one rather than replacing it. A
 *  code expires `CODE_TTL_MS` after it is issued. `MAX_PAIR_FAILS` wrong codes retire it for a new one, and after
 *  `MAX_RETIREMENTS` retirements pairing closes until the next request. A paired plugin proving its token (`settle()`)
 *  leaves no code live, so a paired machine has none. `now` is injected so the tests move the clock instead of sleeping. */
export const createPairing = (secret: Buffer, say: (s: string) => void = () => undefined, now: () => number = Date.now) => {
  const token = hmac(secret, TOKEN_LABEL).toString('hex');
  let code: string | null = null;
  let issuedAt = 0;
  let fails = 0;
  let retired = 0;
  const issue = () => {
    code = newCode(); issuedAt = now(); fails = 0;
    say(`pairing code: ${formatCode(code)} (live for ${CODE_TTL_MS / 60_000} minutes) — the Prism3 plugin asks for it the first time it connects on this machine`);
  };
  /** The live code, after dropping one that has expired. */
  const live = (): string | null => {
    if (code !== null && now() - issuedAt >= CODE_TTL_MS) { code = null; say('the pairing code expired'); }
    return code;
  };
  return {
    token,
    code: (): string | null => { const c = live(); return c ? formatCode(c) : null; },
    /** On demand: keep the live code, or open a new window with a new one. */
    request: (): string => { if (live() === null) { retired = 0; issue(); } return formatCode(code!); },
    /** A paired plugin proved its token: no code stays live. */
    settle: (): void => { code = null; },
    nonce: (): string => randomBytes(32).toString('hex'),
    helloOk: (nonce: string, proof: unknown): boolean => sameHex(hmac(token, HELLO_LABEL + nonce), proof),
    /** #3697 R8: the welcome's proof, over the plugin's own nonce. */
    welcomeProof: (clientNonce: string): string => hmac(token, WELCOME_LABEL + clientNonce).toString('hex'),
    /** A pairing attempt. A right code is spent; after `MAX_PAIR_FAILS` wrong ones the code is retired for a new one,
     *  and after `MAX_RETIREMENTS` retirements for none. #3697 R8: a right code answers the `paired` proof, keyed by the
     *  code just spent over the plugin's nonce and the token; a wrong one answers null. */
    pairOk: (nonce: string, proof: unknown, clientNonce: string): string | null => {
      const c = live();
      if (c === null) return null;
      if (sameHex(hmac(c, PAIR_LABEL + nonce), proof)) { code = null; say('paired: the code is spent'); return hmac(c, `${PAIRED_LABEL}${clientNonce}:${token}`).toString('hex'); }
      if (++fails >= MAX_PAIR_FAILS) {
        say(`${MAX_PAIR_FAILS} wrong pairing codes: that code is retired`);
        if (++retired >= MAX_RETIREMENTS) { code = null; say(`${MAX_RETIREMENTS} codes retired: pairing is closed until figma_status asks for a code or the bridge starts with --pair`); }
        else issue();
      }
      return null;
    },
  };
};
export type Pairing = ReturnType<typeof createPairing>;

/* ── the bridge (plugin connection + command state) ─────────────────────────────────────────────────── */

type Conn = { socket: Duplex; send(obj: unknown): void; close(code: number, why: string): void; connectedAt: string;
  /** Set by the bridge: the challenge's nonce, whether the token was proved, and the timer that closes a silent one. */
  nonce?: string; authed?: boolean; authTimer?: NodeJS.Timeout;
  /** #6011: which plugin session and which file this is, from its hello's link state. */
  session?: string; fileName?: string | null };
type LogEntry = { seq: number; at: string; id: string | null; kind: 'log' | 'progress' | 'bridge'; line: string };
const LOG_KEEP = 5000;
/** How long a command in flight waits for a dropped plugin to reconnect before it fails (#2497). */
export const DEFAULT_GRACE_MS = 120_000;
/** Ids whose result was already delivered, so a re-sent copy is named a repeat rather than a stranger. */
const DELIVERED_KEEP = 200;
/** Runs kept for `figma_result` and the task methods after they settle; the oldest settled one goes first (#4646). */
export const RUN_KEEP = 200;

/**
 * ONE `figma_run`, BY ITS ID (#4646 step 1). The id is the command's own (`b…`), given when the call is made, before the
 * command is queued, so a caller that stops waiting still has it. A run is `working` until the plugin's result arrives
 * (`completed`, whatever its `ok` says: that is the action's own verdict) or the bridge gives up on it (`failed`: no
 * plugin, a drop it did not come back from, or a hung run, below). It settles once. A caller's timeout ends that caller's
 * wait, never the run: a result that lands later still settles it, so `figma_result` can read it and nothing is sent twice.
 *
 * A HUNG RUN ENDS (#4656 item 1). A plugin that stays connected but sends nothing for a run would leave it `working` for
 * good. So a run fails, timed out, once the plugin has sent nothing for it for `hungMs`: the call's own `timeoutMs` plus
 * the bridge's `graceMs`. Both are settings the bridge already had, and the sum reads as two waits it already makes: the
 * caller's, then the same grace a plugin that dropped gets to come back. A progress or console line for the run, or a
 * reconnect whose hello holds it, starts the wait again, so a long command that reports is never cut off. The plugin
 * runs one command at a time, so a run sent while another runs waits its turn there: a line or the result for the run
 * ahead of it starts its wait again too (`heard`), and a run queued behind a long one that reports is not cut off
 * either. Apply Theme and an update report their stages and sets over the agent link for this (`run-progress`). The
 * wait pauses while the plugin is away: the grace above covers that. A result that lands after is logged and ignored.
 */
export type RunStatus = 'working' | 'completed' | 'failed';
export type RunOutcome = { result: AgentResult } | { error: string; fileName?: string | null };
export type RunHooks = { onProgress?(p: AgentProgress): void; onLog?(line: string): void };
export type RunView = { id: string; cmd: string; status: RunStatus; createdAt: string; lastUpdatedAt: string; progress: string | null; error: string | null; result: AgentResult | null;
  /** #6011: the file the command was sent to; null until it is sent. */
  fileName: string | null };
export type Run = {
  id: string;
  /** Resolves when the command has been sent to the plugin, or refused for want of one. Its caller's clock starts here. */
  sent: Promise<void>;
  /** Resolves once, when the run settles. */
  done: Promise<RunOutcome>;
  view(): RunView;
  /** #3299: how the window it was sent to differs from the one the command before it went to; null when it doesn't. */
  changed(): FileChanged | null;
  /** Hear its progress and console lines from now on; returns the call that stops hearing them. */
  listen(hooks: RunHooks): () => void;
};

/** A hung run's failure (#4656 item 1): timed out, naming the run, the command and the wait. */
export const hungError = (id: string, cmd: string, ms: number): string =>
  `timed out: run ${id} ('${cmd}') got nothing from the plugin for ${ms} ms while it stayed connected (the call's timeoutMs plus the bridge's grace), so the bridge stopped waiting. The plugin may still be running it: read the file before relying on its state`;

export const createBridge = (opts: { pairing: Pairing; now?: () => Date; log?: (s: string) => void; graceMs?: number; authMs?: number }) => {
  const now = opts.now ?? (() => new Date());
  const say = opts.log ?? ((s: string) => process.stderr.write(`[figma-bridge] ${s}\n`));
  const graceMs = opts.graceMs ?? DEFAULT_GRACE_MS;
  const pairing = opts.pairing;
  const authMs = opts.authMs ?? AUTH_MS;
  let plugin: Conn | null = null;
  let pluginState: AgentLinkState | null = null;
  /** #3296: the port another process holds, when this bridge could not bind it. It then has no plugin to reach and issues no pairing code. */
  let heldPort: number | null = null;
  /** #3299: every window that has connected, by its session id, with every name its file has had here: a renamed
   *  file's old name may be another file's now. And where the last command went. */
  const windows = new Map<string, Set<string | null>>();
  let lastTo: FileWindow | null = null;
  const here = (): FileWindow | null => (plugin ? { file: plugin.fileName ?? null, window: plugin.session ?? null } : null);
  const refusalFor = (cmd: string, to: Address): string | null => {
    const now = here();
    return now && addressRefusal(cmd, to, now, [...windows.values()].filter((names) => names.has(now.file)).length);
  };
  /** `conn` is the connection the command was sent on, or the later one whose hello said it holds it. */
  const pending = new Map<string, { conn: Conn; cmd: string; hungMs: number; hung: NodeJS.Timeout | null; settle(o: RunOutcome): void }>();
  /** Every run, by id, newest last: the ones still working and the last `RUN_KEEP` settled ones. */
  const runs = new Map<string, { view: RunView; hooks: Set<RunHooks>; run: Run }>();
  const delivered = new Set<string>();
  let grace: NodeJS.Timeout | null = null;
  const logs: LogEntry[] = [];
  let seq = 0;
  let queue: Promise<unknown> = Promise.resolve();
  let idSeq = 0;

  const record = (id: string | null, kind: LogEntry['kind'], line: string) => {
    logs.push({ seq: ++seq, at: now().toISOString(), id, kind, line });
    if (logs.length > LOG_KEEP) logs.splice(0, logs.length - LOG_KEEP);
  };

  const fail = (id: string, why: string) => {
    const p = pending.get(id);
    if (!p) return;
    if (p.hung) clearTimeout(p.hung);
    pending.delete(id);
    record(id, 'bridge', why);
    p.settle({ error: why, fileName: p.conn.fileName ?? null });
  };
  /** (Re)start a run's hung wait (#4656 item 1): it fails, timed out, after `hungMs` with nothing from the plugin for it. */
  const waitHung = (id: string) => {
    const p = pending.get(id);
    if (!p) return;
    if (p.hung) clearTimeout(p.hung);
    p.hung = setTimeout(() => fail(id, hungError(id, p.cmd, p.hungMs)), p.hungMs);
  };
  /**
   * The plugin sent a line for run `id` (progress, a console line, its result): restart its wait, and the wait of every
   * run sent after it to the same connection. The plugin runs one command at a time (`agent-dispatch.ts`), so a run sent
   * while another runs waits its turn inside the plugin, and hears nothing of its own until that one ends. A line for the
   * run ahead is the news that its turn has not come yet, and the result ahead is the moment it does (#4656 review).
   */
  const heard = (id: string) => {
    if (pending.get(id)?.conn !== plugin) return;
    let behind = false;
    for (const [qid, q] of pending) {
      if (qid === id) behind = true;
      if (behind && q.conn === plugin) waitHung(qid);
    }
  };
  /** Commands sent on a connection that is no longer the plugin's, still waiting for it to come back. */
  const orphans = () => [...pending].filter(([, p]) => p.conn !== plugin).map(([id]) => id);

  /**
   * #6011: whether `conn` has to wait because a command is out in another file. The newest connection wins (#3310) so that
   * a reconnect replaces its own dead socket, and a second file won the same way: the run in the first file was reported
   * lost while it went on, and the agent's retry ran in the second. So one that isn't the session the command went to
   * waits, and is closed with `CLOSE.held` like any displaced file (#3297). While that session is away, inside the grace,
   * the same file is let in: that is the plugin reloaded, whose command is gone. A build from before `session` (#4539) is
   * told apart by its file's name.
   */
  const mustWait = (conn: Conn): boolean => {
    const to = [...pending.values()].at(-1)?.conn;
    if (!to || to === conn) return false;
    const sameFile = to.fileName === conn.fileName;
    if (to.session && conn.session) return to.session !== conn.session && (plugin !== null || !sameFile);
    return !sameFile;
  };

  /** A new connection, after the handshake: challenge it. It is not the plugin until its hello proves the token. */
  const open = (conn: Conn) => {
    conn.nonce = pairing.nonce();
    conn.authed = false;
    conn.authTimer = setTimeout(() => conn.close(CLOSE.timedOut, 'not paired in time'), authMs);
    conn.send({ type: 'challenge', v: 1, nonce: conn.nonce });
  };
  /** A PAIRED connection (its hello proved the token). Replaces any earlier one; its commands wait for the hello. An
   *  unpaired connection never reaches here, so it can never evict the plugin (#3204). */
  const attach = (conn: Conn) => {
    if (plugin) plugin.close(CLOSE.held, 'replaced by a newer connection');
    plugin = conn;
    pluginState = null;
    record(null, 'bridge', 'plugin connected');
    say('plugin connected');
  };
  const detach = (conn: Conn) => {
    if (conn.authTimer) { clearTimeout(conn.authTimer); conn.authTimer = undefined; }
    if (plugin !== conn) return;
    plugin = null;
    record(null, 'bridge', 'plugin disconnected');
    say('plugin disconnected');
    if (!pending.size) return;
    // The hung wait pauses while the plugin is away; the grace is the bound then, and a reconnect that holds it resumes it.
    for (const p of pending.values()) if (p.hung) { clearTimeout(p.hung); p.hung = null; }
    if (grace) clearTimeout(grace);
    grace = setTimeout(() => {
      grace = null;
      for (const id of orphans()) fail(id, `the plugin disconnected while this command was running and did not reconnect within ${graceMs} ms`);
    }, graceMs);
  };
  /** The plugin's hello: adopt the commands it holds, fail the ones it does not. Nothing is re-sent. */
  const onHello = (held: unknown) => {
    const ids = new Set(Array.isArray(held) ? held.filter((x): x is string => typeof x === 'string') : []);
    for (const id of orphans()) {
      if (ids.has(id)) { pending.get(id)!.conn = plugin!; record(id, 'bridge', 'the reconnected plugin holds this command'); waitHung(id); }
      else fail(id, 'the plugin reconnected while this command was running, and does not hold it: it never reached the plugin, or the plugin was reloaded');
    }
    if (grace && !orphans().length) { clearTimeout(grace); grace = null; }
  };
  /** One text message from a connection. Before its hello proves the token, only `pair` and `hello` are heard; anything
   *  else, or a wrong proof, closes it (#3204). */
  const onMessage = (conn: Conn, text: string) => {
    let m: { type?: string; state?: AgentLinkState; held?: unknown; result?: AgentResult; id?: string; progress?: AgentProgress; line?: string; proof?: unknown; yield?: unknown; clientNonce?: unknown };
    // Anything that is not an object, `null` and a list included, reads as an empty message: refused, or logged.
    try { const v: unknown = JSON.parse(text); m = v !== null && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { m = {}; }
    if (!conn.authed) {
      const clientNonce = typeof m.clientNonce === 'string' && CLIENT_NONCE_RE.test(m.clientNonce) ? m.clientNonce : null;
      if (m.type === 'pair') {
        const proof = clientNonce === null ? null : pairing.pairOk(conn.nonce!, m.proof, clientNonce);
        if (proof === null) { record(null, 'bridge', 'a wrong pairing code: refused'); conn.close(CLOSE.wrongCode, 'wrong pairing code'); return; }
        record(null, 'bridge', 'a plugin paired');
        conn.send({ type: 'paired', token: pairing.token, proof });
        return;
      }
      if (m.type === 'hello' && clientNonce !== null && pairing.helloOk(conn.nonce!, m.proof)) {
        pairing.settle();
        if (conn.authTimer) { clearTimeout(conn.authTimer); conn.authTimer = undefined; }
        conn.session = typeof m.state?.session === 'string' ? m.state.session : undefined;
        conn.fileName = m.state?.fileName ?? null;
        if (mustWait(conn)) {
          if (m.yield !== true) record(null, 'bridge', `the agent link is on in a second file (${conn.fileName ?? 'no name'}): it waits, because a command is running in ${[...pending.values()].at(-1)?.conn.fileName ?? 'the first'}`);
          conn.close(CLOSE.held, 'a command is running in another file');
          return;
        }
        if (m.yield === true && plugin && plugin !== conn) {
          // #3297: a displaced instance asking politely. Another paired plugin holds the bridge, so this one waits.
          conn.close(CLOSE.held, 'another plugin instance holds the bridge');
          return;
        }
        conn.authed = true;
        attach(conn);
        conn.send({ type: 'welcome', proof: pairing.welcomeProof(clientNonce) });
      } else {
        record(null, 'bridge', 'a connection without the pairing token: refused');
        conn.close(CLOSE.notPaired, 'not paired');
        return;
      }
    }
    onPluginMessage(m);
  };
  /** One message from the plugin, parsed. */
  const onPluginMessage = (m: { type?: string; state?: AgentLinkState; held?: unknown; result?: AgentResult; id?: string; progress?: AgentProgress; line?: string }) => {
    if (!m.type) { record(null, 'bridge', 'unparseable message from the plugin'); return; }
    if (m.type === 'hello' || m.type === 'state') {
      if (m.state) {
        pluginState = m.state;
        if (plugin) { plugin.fileName = m.state.fileName ?? null; if (plugin.session) windows.set(plugin.session, (windows.get(plugin.session) ?? new Set()).add(plugin.fileName)); }
      }
      if (m.type === 'hello') onHello(m.held);
      return;
    }
    if (m.type === 'result' && m.result && typeof m.result.id === 'string') {
      const id = m.result.id;
      const p = pending.get(id);
      if (!p) {
        record(id, 'bridge', delivered.has(id) ? 'a repeated result, already delivered: ignored' : 'a result for a command this bridge is not waiting on');
        return;
      }
      heard(id);
      if (p.hung) clearTimeout(p.hung);
      pending.delete(id);
      delivered.add(id);
      if (delivered.size > DELIVERED_KEEP) delivered.delete(delivered.values().next().value as string);
      if (grace && !orphans().length) { clearTimeout(grace); grace = null; }
      // #6011: a plugin from before `fileName` doesn't say which file it ran in, so the bridge does.
      p.settle({ result: m.result.fileName === undefined && p.conn.fileName ? { ...m.result, fileName: p.conn.fileName } : m.result });
      return;
    }
    if (m.type === 'progress' && typeof m.id === 'string' && m.progress) {
      const pr = m.progress;
      record(m.id, 'progress', `${pr.phase} ${pr.done}/${pr.total} (${pr.chunkMs} ms)`);
      heard(m.id);
      const r = runs.get(m.id);
      if (r && r.view.status === 'working') {
        r.view.progress = `${pr.phase} ${pr.done}/${pr.total}`;
        r.view.lastUpdatedAt = now().toISOString();
        for (const h of r.hooks) h.onProgress?.(pr);
      }
      return;
    }
    if (m.type === 'log' && typeof m.id === 'string' && typeof m.line === 'string') {
      record(m.id, 'log', m.line);
      heard(m.id);
      const r = runs.get(m.id);
      if (r && r.view.status === 'working') for (const h of r.hooks) h.onLog?.(m.line);
    }
  };

  /** Drop the oldest settled runs past `RUN_KEEP`. A run still working is never dropped. */
  const trimRuns = () => {
    let settled = [...runs.values()].filter((r) => r.view.status !== 'working').length;
    for (const [id, r] of runs) {
      if (settled <= RUN_KEEP) return;
      if (r.view.status !== 'working') { runs.delete(id); settled--; }
    }
  };

  /**
   * Start one command: the run exists, with its id, at once. Queued: one command in flight at a time, and a command
   * holds the line until it settles or `holdMs` after it was sent, whichever comes first, as before #4646. The run
   * itself is kept past `holdMs`, until it settles.
   */
  const start = (cmd: string, args: unknown, holdMs: number, hooks: RunHooks = {}, only?: AskedWindow, to: Address = {}): Run => {
    const id = `b${now().getTime().toString(36)}-${(++idSeq).toString(36)}`;
    const at = now().toISOString();
    const view: RunView = { id, cmd, status: 'working', createdAt: at, lastUpdatedAt: at, progress: null, error: null, result: null, fileName: null };
    const hookSet = new Set<RunHooks>([hooks]);
    let settleDone!: (o: RunOutcome) => void;
    const done = new Promise<RunOutcome>((res) => { settleDone = res; });
    const settle = (o: RunOutcome) => {
      if (view.status !== 'working') return;
      view.lastUpdatedAt = now().toISOString();
      if ('result' in o) { view.status = 'completed'; view.result = o.result; } else { view.status = 'failed'; view.error = o.error; }
      hookSet.clear();
      settleDone(o);
      trimRuns();
    };
    let changed: FileChanged | null = null;
    let markSent!: () => void;
    const sent = new Promise<void>((res) => { markSent = res; });
    const run: Run = {
      id, sent, done,
      view: () => ({ ...view }),
      changed: () => changed,
      listen: (h) => { if (view.status === 'working') hookSet.add(h); return () => { hookSet.delete(h); }; },
    };
    runs.set(id, { view, hooks: hookSet, run });
    const go = () => new Promise<void>((release) => {
      markSent();
      if (!plugin) { settle({ error: heldPort !== null ? `no plugin can connect to this bridge: ${portHeldNote(heldPort)}` : 'no plugin is connected — the owner opens the Prism3 plugin in Figma and switches Agent link on' }); release(); return; }
      if (only && !(only.conn === plugin || (only.session !== undefined && only.session === plugin.session))) { settle({ error: anotherWindow(cmd, only.fileName, plugin.fileName) }); release(); return; }
      // #3299: checked here, as the command leaves: the file can change while it waits its turn or a person is asked.
      const wrong = refusalFor(cmd, to);
      if (wrong !== null) { settle({ error: wrong }); release(); return; }
      changed = fileChanged(lastTo, here());
      lastTo = here();
      const command: AgentCommand = { v: AGENT_PROTOCOL_VERSION, id, cmd, args: args ?? {}, issuedAt: now().toISOString(), ...(plugin.session ? { window: plugin.session } : {}) };
      const hold = setTimeout(release, holdMs);
      void done.then(() => { clearTimeout(hold); release(); });
      view.fileName = plugin.fileName ?? null;
      pending.set(id, { conn: plugin, cmd, hungMs: holdMs + graceMs, hung: null, settle });
      record(id, 'bridge', `sent ${cmd}`);
      plugin.send({ type: 'command', command });
      waitHung(id);
    });
    // #4994: a Stop is about the command in flight, so it never waits behind it.
    if (cmd === 'stop-run') void go(); else queue = queue.then(go, go);
    return run;
  };

  return {
    open, detach, onMessage, start,
    /** #3296: this bridge could not bind `port`: another process holds it. `figma_status` says so, and no plugin can reach this one. */
    holdPort: (port: number): void => { heldPort = port; },
    /** A run by id, while it is kept. */
    run: (id: string): Run | null => runs.get(id)?.run ?? null,
    /** #3299: why `cmd` can't go to the connected window; null when it can, or none is connected. */
    refusalFor,
    /** #3299: how the connected window differs from the one the last command went to. */
    changed: (): FileChanged | null => fileChanged(lastTo, here()),
    /** #4994: the window a question is about, while it is asked. */
    window: (): AskedWindow => ({ conn: plugin, session: plugin?.session, fileName: plugin?.fileName ?? null }),
    /** The connected plugin's file name, from its link state (#4646, Q2 A on #4677); undefined when none is connected. */
    fileName: (): unknown => (plugin ? pluginState?.fileName : undefined),
    /** The newest kept check of `cmd` whose result carries this `previewHash` (#4646 step 3), or null: an
     *  `update-components` preview, an `update-file` check (#4994 PR A), or a `prune` run that carries the plan for that
     *  hash and removed nothing. */
    checkFor: (cmd: string, previewHash: unknown): AgentResult | null => {
      if (typeof previewHash !== 'string' || !previewHash) return null;
      for (const r of [...runs.values()].reverse()) {
        const env = r.view.result;
        if (!env || env.cmd !== cmd) continue;
        const d = (env.result as { data?: { update?: { mode?: unknown; previewHash?: unknown }; updateFile?: { mode?: unknown; previewHash?: unknown }; prunePlan?: unknown; previewHash?: unknown; pruneApplied?: unknown; panelsClean?: { previewHash?: unknown } } } | undefined)?.data;
        if (cmd === 'update-components' && d?.update?.mode === 'preview' && d.update.previewHash === previewHash) return env;
        // #5309: `update-components` with no def is `update-file`, and its check carries `updateFile`.
        if ((cmd === 'update-file' || cmd === 'update-components') && d?.updateFile?.mode === 'check' && d.updateFile.previewHash === previewHash) return env;
        if (cmd === 'panels-clean' && d?.panelsClean?.previewHash === previewHash) return env;
        if (cmd === 'prune' && d?.prunePlan && d.pruneApplied === undefined && d.previewHash === previewHash) return env;
      }
      return null;
    },
    status: () => ({
      connected: !!plugin, connectedAt: plugin?.connectedAt ?? null,
      // #3299: which file, window and build this bridge is talking to, said first and on its own.
      talkingTo: plugin ? { ...here(), build: pluginState?.build ?? null } : null,
      plugin: pluginState,
      // A bridge that holds no port issues no pairing code: no plugin can connect to it to use one.
      pairingCode: plugin ? pairing.code() : heldPort !== null ? null : pairing.request(),
      ...(heldPort !== null ? { portHeld: { port: heldPort, note: portHeldNote(heldPort) } } : {}),
      running: [...pending.keys()], awaitingReconnect: orphans(), bridge: SERVER_INFO, protocol: AGENT_PROTOCOL_VERSION, commands: commandsOf(plugin ? pluginState : null),
    }),
    logs: (since = 0, limit = 200) => {
      const out = logs.filter((l) => l.seq > since);
      return { entries: out.slice(-limit), last: seq, dropped: Math.max(0, out.length - limit) };
    },
  };
};
export type Bridge = ReturnType<typeof createBridge>;
/** What `figma_status` and a `figma_run` say when another process holds the bridge's port,
 *  as `claude mcp list`'s health check does while a session is connected. */
export const portHeldNote = (port: number): string =>
  `port ${port} is held by another process, most likely another Prism3 bridge in another Claude Code session. This bridge answers MCP but no plugin can connect to it, so nothing run here reaches Figma. Use the other session, or close it and start this one again.`;

/**
 * #4690: the commands `figma_status` lists. Only the plugin knows its build, so the list is the one the connected plugin
 * publishes in its link state (`AgentLinkState.commands`): every build adds `scan-facts` (#2075 S2), and a dev build
 * `run-code` too, which a release build refuses. With no plugin connected, or one from before the field, it is `AGENT_COMMANDS` and
 * `scan-facts`, which every build answers.
 * It was `AGENT_COMMANDS` always, so a dev build's `run-code` ran through figma_run and was missing here.
 */
export const commandsOf = (state: { commands?: unknown } | null): string[] => {
  const c = state?.commands;
  return Array.isArray(c) && c.length > 0 && c.every((x) => typeof x === 'string') ? [...c] : [...AGENT_COMMANDS, SCAN_FACTS];
};

/* ── the WebSocket listener ─────────────────────────────────────────────────────────────────────────── */

/** The one `Origin` the bridge accepts (#3147): a sandboxed iframe's opaque origin, which is how a Figma plugin's UI
 *  connects. Anything else, a missing header included, is refused. Any page's sandboxed iframe sends it too, so this is
 *  defense in depth, not the gate: the pairing proof is (#3204). */
export const PLUGIN_ORIGIN = 'null';
export const originAllowed = (origin: string | string[] | undefined): boolean => origin === PLUGIN_ORIGIN;

/** Start the listener on loopback (127.0.0.1, plus ::1 when available); `port` 0 picks a free one. */
export const listen = async (bridge: Bridge, port: number): Promise<{ port: number; close(): Promise<void> }> => {
  /** Send the last bytes, then ignore what still arrives and drop the socket if the peer does not close it. */
  const finish = (socket: Duplex, last: string | Buffer) => {
    socket.end(last);
    socket.resume();
    setTimeout(() => socket.destroy(), CLOSE_WAIT_MS).unref();
  };
  const onUpgrade = (req: IncomingMessage, socket: Duplex) => {
    // First, before any answer: a socket that errors while it is being refused must not end the bridge.
    socket.on('error', () => socket.destroy());
    const key = req.headers['sec-websocket-key'];
    if (String(req.headers.upgrade).toLowerCase() !== 'websocket' || typeof key !== 'string' || req.headers['sec-websocket-version'] !== '13') {
      finish(socket, 'HTTP/1.1 400 Bad Request\r\n\r\n');
      return;
    }
    // THE ORIGIN CHECK (#3147): Figma serves a plugin's UI from a sandboxed iframe, whose origin is opaque, so its browser
    // sends `Origin: null`. A page's own script sends the page's origin and is refused here, before the handshake; so is a
    // request with no Origin at all. A page's SANDBOXED iframe sends `null` as well and passes: the pairing proof that
    // follows the handshake is what keeps it out (#3204, `createBridge` `onMessage`).
    if (!originAllowed(req.headers.origin)) {
      finish(socket, 'HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nprism3 figma-bridge: only the Prism3 plugin may connect\n');
      return;
    }
    socket.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${acceptKey(key)}`, '', ''].join('\r\n'));
    let closed = false;
    const conn: Conn = {
      socket,
      connectedAt: new Date().toISOString(),
      send: (obj) => { if (!closed) socket.write(encodeFrame(OP.text, Buffer.from(JSON.stringify(obj), 'utf8'))); },
      close: (code, why) => {
        if (closed) return;
        closed = true;
        const p = Buffer.alloc(2 + Buffer.byteLength(why));
        p.writeUInt16BE(code, 0); p.write(why, 2);
        finish(socket, encodeFrame(OP.close, p));
      },
    };
    const decode = createDecoder({
      // A connection closed before it paired is heard no further. A paired one may still have a result on the way.
      message: (t) => { if (!closed || conn.authed) bridge.onMessage(conn, t); },
      // A peer that does not read its pongs gets no more until it does.
      ping: (p) => { if (!closed && !socket.writableNeedDrain) socket.write(encodeFrame(OP.pong, p)); },
      close: (code) => conn.close(code === 1005 ? 1000 : code, ''),
      error: (code, why) => conn.close(code, why),
    }, () => (conn.authed ? MAX_MESSAGE : MAX_UNPAIRED_MESSAGE));
    socket.on('data', (d: Buffer) => decode(d));
    // A peer that just goes away (Figma quits, the plugin window is killed) ends its side WITHOUT a close
    // frame. `node:http` upgrades sockets half-open, so without this the server side never closes, 'close'
    // never fires, and a phantom plugin stays "connected" until every command to it times out.
    socket.on('end', () => { closed = true; socket.destroy(); });
    socket.on('close', () => { closed = true; bridge.detach(conn); });
    socket.on('error', () => { closed = true; bridge.detach(conn); });
    bridge.open(conn);
  };
  const make = () => {
    const server = createServer((_req, res) => { res.writeHead(426, { 'content-type': 'text/plain' }).end('prism3 figma-bridge: WebSocket only\n'); });
    server.on('upgrade', onUpgrade);
    return server;
  };
  const bind = (server: ReturnType<typeof make>, host: string, p: number) => new Promise<number>((res, rej) => {
    server.once('error', rej);
    server.listen(p, host, () => { const a = server.address(); res(typeof a === 'object' && a ? a.port : p); });
  });
  const v4 = make();
  const bound = await bind(v4, '127.0.0.1', port);
  const servers = [v4];
  const v6 = make();
  // IPv6 loopback is best-effort: a host without it still serves every client that resolves to 127.0.0.1.
  try { await bind(v6, '::1', bound); servers.push(v6); } catch { /* no ::1 here */ }
  return {
    port: bound,
    close: () => Promise.all(servers.map((sv) => new Promise<void>((r) => { sv.closeAllConnections?.(); sv.close(() => r()); }))).then(() => undefined),
  };
};

/* ── MCP ────────────────────────────────────────────────────────────────────────────────────────────── */

/*
 * ON THE OFFICIAL SDK (#4646, the owner's decision A). The MCP side runs on `@modelcontextprotocol/server`, v2 of what
 * was `@modelcontextprotocol/sdk` (v2 ships as split packages), pinned exactly in the root `package.json`. Tasks,
 * Elicitation and Skills over MCP need server-to-client requests, per-run state, cancellation and resume, which is where
 * a hand-written server breaks. The bridge is the one exception to docs/08 §7's "no MCP SDK": `packages/engine/mcp.ts`
 * stays hand-written, because the engine runs with no `npm install` (docs/07 §3) and the bridge is local tooling.
 *
 * The SDK is loaded with `import()` inside `createMcpServer` and the stdio shell, never at the top of this file:
 * `lint-ecosystem.ts` and `emit-agent-reference.ts` import `TOOLS` from here, and they are engine gates.
 */

/**
 * #2639: `figma_run`'s `args` description, one entry per command, read from the source rather than typed here. It was
 * hand-typed and named 4 of the commands, telling an agent to send `{}` to commands that take arguments. Each command's
 * args are its `AgentArgs` member in `agent-protocol.ts`, as written (the same one-line form `emit-agent-reference.ts`
 * reads); the command list is `AGENT_COMMANDS`. A command with no one-line member fails the load, by name, so the
 * description can never skip one. Gated by `test-agent-bridge.ts` arm `mcp/args`.
 */
const PROTOCOL_SRC = 'apps/plugin/src/agent-protocol.ts';
export const argsByCommand = (src: string): Record<string, string> => {
  const lines = src.split('\n');
  const start = lines.findIndex((l) => /^export type AgentArgs = \{/.test(l));
  const end = lines.findIndex((l, i) => i > start && /^\};/.test(l));
  const out: Record<string, string> = {};
  for (const cmd of AGENT_COMMANDS) {
    const re = new RegExp(`^\\s*(?:'${cmd}'|${cmd.replace(/-/g, '\\-')}): (.+);\\s*$`);
    const hit = start < 0 ? undefined : lines.slice(start + 1, end).map((l) => re.exec(l)).find(Boolean);
    if (!hit) throw new Error(`figma-bridge: AgentArgs in ${PROTOCOL_SRC} has no one-line member for '${cmd}'`);
    out[cmd] = hit[1];
  }
  return out;
};
const ARGS = argsByCommand(readFileSync(join(REPO_ROOT, PROTOCOL_SRC), 'utf8'));
/** The `args` description for a command list: each command and its args type, then where the field docs live. */
export const argsDescription = (cmds: readonly string[]): string =>
  `${cmds.map((c) => `${c}: ${ARGS[c]}`).join('; ')}. Record<string, never> means send {}. Each field's meaning: docs/public/reference/commands.json.`;

/** #5353: every command `figma_run` carries, for its input schema: the stable ones, then the two `parseCommand` leaves to
 *  the dispatcher (`DevCmd`). The schema is read before a plugin connects, so it can't follow the build; a release build
 *  still answers `run-code` with unknown-command, and `figma_status` lists what the connected build answers. */
const runCommands = (stable: readonly string[]): string[] => [...stable, 'run-code' satisfies DevCmd, SCAN_FACTS];
// DRAFT (#5353): the wording.
const CMD_NOTE = "One of the commands above, or run-code (development builds only; a release build refuses it) or scan-facts (every build). figma_status lists what the connected build answers.";

export const TOOLS = [
  {
    name: 'figma_status',
    description: 'Whether the Prism3 plugin in the owner\'s Figma is connected to this bridge, which file, window and build it is in (`talkingTo`), the link state it last reported, and any command in flight. Call first. While no plugin is connected, this call issues a pairing code (`pairingCode`) if none is live, except when the bridge\'s port is held by another process, where it issues none (`portHeld` says so): the owner enters it in the plugin once per machine, within 10 minutes. For the file\'s own state, run the `status` command with figma_run. After a run the owner started from the panel, or when they mention Activity or a result, run `activity` with figma_run instead of asking them to paste it: it returns what the Activity drawer shows, each run\'s causes and Update file\'s steps, and what is running now. `commands` lists the commands the connected plugin\'s build answers: every build answers scan-facts, and a dev build adds run-code, which a release build refuses. With no plugin connected, it lists the commands every build answers.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'figma_run',
    description: `Run one agent-link command in the connected plugin and return its result envelope (v, id, cmd, ok, startedAt, finishedAt, engineVersion, transport, fileName, result {verdict, data, logs} | error, progress). fileName is the Figma file it ran in: check it is the one you mean. Name the file in every command that can write: file, as figma_status gives it in talkingTo. The connection moves when a person closes one file and has Prism3 open in another, so a command that can write and names no file, or names one that isn't connected, is refused and nothing is written. An answer carries fileChanged when the connected window is not the one your last command went to. Commands: ${AGENT_COMMANDS.join(', ')}. The plugin runs it through the same handler the panel's button reaches. 'prune' with confirm: true deletes — preview with confirm: false first, and echo its previewHash. apply-theme and prune take the brand as args.input, the object the engine's MCP tools call \`brand\`. A call that times out leaves the command running in the plugin: don't send it again. Its error names the run's id, and figma_result returns the result once it lands. The run ends, timed out, if the plugin sends nothing for it for timeoutMs plus the bridge's grace. A client with tasks can run this as a task instead, and read the result from it.`,
    // #4646 step 1: run as a task when the client asks for one, and as a plain call when it doesn't.
    execution: { taskSupport: 'optional' as const },
    inputSchema: {
      type: 'object',
      properties: {
        cmd: { type: 'string', enum: runCommands(AGENT_COMMANDS), description: CMD_NOTE },
        args: { type: 'object', description: argsDescription(AGENT_COMMANDS) },
        // DRAFT (#3299): the wording of both.
        file: { type: 'string', description: 'The name of the Figma file this command is for, exactly as figma_status gives it in talkingTo.file. Needed by every command except status, context, activity, inspect, component-keys, audit-frames, snapshot, size-usage, readback, scan-facts and stop-run. Refused, with nothing written, when another file is connected.' },
        window: { type: 'string', description: "The plugin window's id, from talkingTo.window. Needed with file when more than one window with that file's name has connected: they may be different files. A window gets a new id each time Prism3 opens." },
        timeoutMs: { type: 'number', description: 'Milliseconds to wait for the result. Default 600000 — apply-theme, or update-components with no def on a large file, can take minutes. build-components builds the def named in args.def, or Button with no def, and any sets it needs that the file lacks. A first build into a new file can take minutes.' },
        saveTo: { type: 'string', description: "Save the result envelope to this file instead of returning it, and answer with a short envelope: the run's id, cmd and ok, savedTo, bytes, fnv, and fields (result.data's number, boolean and null fields, never a string). A path under the save root the bridge was started with (--save-root); a relative path is read from that root. The directory must exist. Refused, before the command runs: no save root, '..', a path outside the root, a symbolic link, a path ending in a slash, and a file that exists." },
        overwrite: { type: 'boolean', description: 'With saveTo: replace a file that already exists. Default false.' },
        codeFile: { type: 'string', description: "For run-code: read the code from this file instead of args.code, and send it unchanged. Write the script with your file tool first: a file keeps every character, where code pasted into args.code can have its \\u escapes rewritten or be cut off past 40 KB. A path under the save root (--save-root); a relative path is read from that root. Give args.code or codeFile, not both. Refused, before the command runs: no save root, '..', a path outside the root, a symbolic link, a file that doesn't exist, a file over 1,048,576 bytes, and a file that isn't UTF-8." },
      },
      required: ['cmd'],
      additionalProperties: false,
    },
  },
  {
    name: 'figma_logs',
    description: 'Console and progress lines the plugin streamed, newest last. Pass `since` (the `last` from a previous call) to read only new lines.',
    inputSchema: { type: 'object', properties: { since: { type: 'number' }, limit: { type: 'number' } }, additionalProperties: false },
  },
  {
    name: 'figma_result',
    description: "A figma_run command's result, by its run id: the result envelope once the plugin has answered, or the run's status and last progress while it is still running. Use it after a figma_run that timed out, whose error names the id, rather than sending the command again.",
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: "The run's id: the id a figma_run timeout names, or a result envelope's id." } }, required: ['id'], additionalProperties: false },
  },
];

/**
 * One run's plugin readings → the MCP `progress` value, which the spec requires to increase with every
 * notification (#1684). A reading's `done` cannot be passed through: it restarts at every SEGMENT — build →
 * wire, each #1679 `retry` pass (1/6 … 6/6), the `wire` reading that closes the back-off, and the next set's
 * build when a command builds several. So a segment ends when the phase changes or `done` fails to rise,
 * and the finished segment's last `done` is folded into an offset: progress = offset + done, floored at the
 * previous value + 1 so a segment opening at `done: 0` still moves forward.
 *
 * No `total` is returned, on purpose. The only totals the plugin knows are per segment, and how many
 * segments a run will have (retry passes, nested sets) is unknown until it ends — any sum would be passed
 * by a later phase. MCP makes `total` optional; the phase's own fraction stays in `message`.
 */
export const createProgressCounter = () => {
  let offset = 0;
  let last = 0;
  let prev: { phase: string; done: number } | null = null;
  return (p: AgentProgress): number => {
    if (prev && (p.phase !== prev.phase || p.done <= prev.done)) offset += prev.done;
    prev = { phase: p.phase, done: p.done };
    last = Math.max(offset + p.done, last + 1);
    return last;
  };
};

/**
 * DRAFT (#6012): why a figma_run call can't be used as sent, or null. `additionalProperties: false` above is only what a
 * client is told: a `def` sent beside `args` was dropped here, and build-components built Button. The keys inside `args`
 * are the plugin's to check (`agent-args.ts`), since the connected build may know more of them than this bridge does.
 */
const RUN_KEYS = Object.keys(TOOLS.find((t) => t.name === 'figma_run')!.inputSchema.properties);
export const runCallRefusal = (a: Record<string, unknown>): string | null => {
  const stray = Object.keys(a).find((k) => a[k] !== undefined && !RUN_KEYS.includes(k));
  if (stray !== undefined) {
    const inside = misplacedArg(String(a.cmd), { [stray]: a[stray] }, RUN_KEYS);
    if (inside) return inside;
    const near = nearestKey(stray, RUN_KEYS);
    return `figma_run takes no ${stray}, so nothing ran.${near ? ` Did you mean ${near}?` : ''} It takes ${RUN_KEYS.join(', ')}; a command's own arguments go inside args.`;
  }
  const text = (['file', 'window'] as const).find((k) => a[k] !== undefined && (typeof a[k] !== 'string' || !a[k]));
  if (text) return `figma_run takes ${text} as text, as figma_status gives it in talkingTo, so nothing ran`;
  if (a.timeoutMs !== undefined && !(typeof a.timeoutMs === 'number' && a.timeoutMs > 0)) return 'figma_run takes timeoutMs: a number of milliseconds above 0, so nothing ran';
  return null;
};

/** The tools an arm lists: arm 2 is `TOOLS` itself; below it `context` is left out of `figma_run`'s command list. */
export const toolsFor = (arm: BridgeArm) => {
  if (armView(arm).context) return TOOLS;
  const cmds = AGENT_COMMANDS.filter((c) => c !== CONTEXT_CMD);
  return TOOLS.map((t) => t.name !== 'figma_run' ? t : {
    ...t,
    description: t.description.replace(`Commands: ${AGENT_COMMANDS.join(', ')}.`, `Commands: ${cmds.join(', ')}.`),
    inputSchema: { ...t.inputSchema, properties: { ...t.inputSchema.properties, cmd: { type: 'string', enum: runCommands(cmds), description: CMD_NOTE }, args: { type: 'object', description: argsDescription(cmds) } } },
  });
};

const text = (v: unknown, isError = false) => ({ content: [{ type: 'text' as const, text: JSON.stringify(v, null, 2) }], structuredContent: v as Record<string, unknown>, ...(isError ? { isError: true } : {}) });
/** What figma_run returns for a settled run: the plugin's result envelope, or the bridge's error. */
const runResult = (o: RunOutcome) => ('result' in o ? text(o.result) : text({ error: o.error, ...(o.fileName ? { fileName: o.fileName } : {}) }, true));
/** How often a task's requester is asked to poll `tasks/get`, in ms (`pollInterval`). */
export const TASK_POLL_MS = 5_000;
/** The longest `ttl` a task keeps; a longer one asked for is cut to this. */
export const TASK_TTL_MAX_MS = 24 * 3_600_000;

/** A JSON-RPC message as it arrives on stdio, before the SDK reads it. */
type WireMessage = { jsonrpc?: string; id?: number | string | null; method?: string; params?: any };

/**
 * WHERE THE BRIDGE'S WIRE DIFFERS FROM THE SDK'S DEFAULTS, and stays as it was (#4646 step 0: nothing an agent or a test
 * reads moves). `bridgeTransport` puts this in front of the SDK, on each message read from stdio:
 *   · `server/discover` is answered in any state, in the shape the bridge always sent. The SDK pins one protocol era per
 *     connection and answers `server/discover` only on a 2026-07-28 one; the bridge answers it beside `initialize`.
 *   · `initialize` is served at the version the bridge's rule picks (`negotiateBridgeHandshake`, #4646 step 1; never
 *     `2026-07-28`, #3109), and one sent without `capabilities` or `clientInfo` is served with empty ones, not refused.
 *   · A read of a resource this bridge does not serve fails with -32002 and names a renamed URI (#3412). The SDK
 *     re-codes -32002 as -32602. A `skill://` file goes on to the SDK, and `bridgeTransport` sends its not-found as -32002.
 * Everything else goes to the SDK unchanged. Pure, so it is tested without a process.
 */
export const compatAnswer = (m: WireMessage, arm: BridgeArm): { reply: unknown } | { forward: WireMessage } => {
  if (typeof m !== 'object' || m === null || typeof m.method !== 'string' || m.id === undefined || m.id === null) return { forward: m };
  const view = armView(arm);
  const id = m.id;
  if (m.method === 'server/discover') {
    return { reply: { jsonrpc: '2.0', id, result: {
      resultType: 'complete', protocolVersions: [...BRIDGE_PROTOCOL_VERSIONS], capabilities: capabilitiesFor(arm), serverInfo: SERVER_INFO,
      ...(view.note ? { instructions: BRIDGE_INSTRUCTIONS } : {}), _meta: { [META.serverInfo]: SERVER_INFO },
    } } };
  }
  if (m.method === 'initialize') {
    const p = m.params && typeof m.params === 'object' ? m.params : {};
    return { forward: { ...m, params: { ...p, protocolVersion: negotiateBridgeHandshake(p.protocolVersion), capabilities: p.capabilities ?? {}, clientInfo: p.clientInfo ?? { name: 'unknown', version: '0' } } } };
  }
  if (m.method === 'resources/read' && view.resources) {
    const uri = m.params?.uri;
    // A `skill://` file is the skills extension's to answer (#4646 step 2).
    if (!RESOURCES.some((r) => r.uri === uri) && !(typeof uri === 'string' && view.skills && uri.startsWith(SKILL_BASE))) {
      const now = typeof uri === 'string' ? RENAMED_RESOURCES[uri] : undefined;
      const message = now ? `Resource not found: ${uri} was renamed; read ${now}` : `Resource not found: ${uri}`;
      return { reply: { jsonrpc: '2.0', id, error: { code: RESOURCE_NOT_FOUND, message, data: now ? { uri, renamedTo: now } : { uri } } } };
    }
  }
  return { forward: m };
};

/** JSON-RPC's method-not-found code. */
export const METHOD_NOT_FOUND = -32601;
/** The bridge's -32601 message, as it was before the SDK (#4652): it names the method. The SDK's own is a bare
 *  `Method not found`, so `bridgeTransport` puts the name back on the way out. */
export const methodNotFound = (method: string): string => `method not found: ${method}`;

/** The SDK's stdio transport with `compatAnswer` in front of it. Reading, framing and sending are the SDK's own; one
 *  difference from the hand-written loop is the SDK's: a line that is not JSON is skipped, not answered -32700. On the
 *  way out, a -32601 error names the method it answers (#4652), as the hand-written loop's did. */
export const bridgeTransport = (inner: Transport, arm: BridgeArm): Transport => {
  /** The method of each request forwarded to the SDK and not yet answered, by id. */
  const asked = new Map<string | number, string>();
  // A `skill://` file the skills extension does not serve: the SDK answers -32602 with `data: { uri }`, and the bridge
  // sends it as -32002, the code an unknown `prism3://` URI gets (#4661 review). The message stays the SDK's. Such a read
  // is in both maps; both are looked up and cleared before the one send.
  const skillReads = new Map<number | string, string>();
  const outer: Transport = {
    start: () => inner.start(),
    send: (msg, options) => {
      const m = msg as { id?: string | number | null; error?: { code?: number; message?: string; data?: { uri?: unknown } } };
      if (m.id !== undefined && m.id !== null && ('result' in m || 'error' in m)) {
        const method = asked.get(m.id);
        const uri = skillReads.get(m.id);
        asked.delete(m.id);
        skillReads.delete(m.id);
        const e = m.error;
        if (method !== undefined && e?.code === METHOD_NOT_FOUND) return inner.send({ ...m, error: { ...e, message: methodNotFound(method) } } as JSONRPCMessage, options);
        if (uri !== undefined && e?.code === -32602 && e.data !== undefined && JSON.stringify(Object.keys(e.data)) === '["uri"]' && e.data.uri === uri) {
          return inner.send({ ...m, error: { ...e, code: RESOURCE_NOT_FOUND } } as JSONRPCMessage, options);
        }
      }
      return inner.send(msg, options);
    },
    close: () => inner.close(),
    setProtocolVersion: (v: string) => inner.setProtocolVersion?.(v),
  };
  inner.onmessage = (msg, extra) => {
    const c = compatAnswer(msg as WireMessage, arm);
    if ('reply' in c) { void inner.send(c.reply as JSONRPCMessage).catch((e: Error) => outer.onerror?.(e)); return; }
    const f = c.forward;
    if (f && typeof f === 'object' && typeof f.method === 'string' && f.id !== undefined && f.id !== null) {
      asked.set(f.id, f.method);
      if (f.method === 'resources/read' && typeof f.params?.uri === 'string' && f.params.uri.startsWith(SKILL_BASE)) skillReads.set(f.id, f.params.uri);
    }
    outer.onmessage?.(f as JSONRPCMessage, extra);
  };
  inner.onerror = (e) => outer.onerror?.(e);
  inner.onclose = () => outer.onclose?.();
  return outer;
};

/** Largest JSON-RPC line read from stdio: the WebSocket's own ceiling, so a `run-code` body the plugin accepts is never
 *  cut off at the SDK's 10 MB default. */
const MAX_STDIO_MESSAGE = MAX_MESSAGE;

/**
 * The MCP server: the four tools, the five resources, the skills and the note, by arm, and figma_run as a task. Progress
 * and console lines during a run go out as `notifications/progress` (with the caller's `progressToken`) and
 * `notifications/message`. Built on the SDK's `McpServer` since #4646 step 2, because the skills extension attaches to
 * one; the tools and the task methods are still set on its underlying `Server`, by hand, as before. Returns that `Server`.
 */
export const createMcpServer = async (bridge: Bridge, opts: RpcOptions = {}): Promise<Server> => {
  const { McpServer, ProtocolError, ProtocolErrorCode } = await import('@modelcontextprotocol/server');
  const arm = opts.arm ?? DEFAULT_ARM;
  const view = armView(arm);
  const { extensions: _declaredByAttach, ...constructed } = capabilitiesFor(arm, TASKS_SINCE);
  const mcp = new McpServer(SERVER_INFO, {
    // Everything a session can be offered but the skills extension, which `attach` declares; `initialize` answers with
    // what its arm and revision get (below).
    capabilities: constructed,
    ...(view.note ? { instructions: BRIDGE_INSTRUCTIONS } : {}),
    // `initialize` is answered at the version `compatAnswer` hands it, which this list must hold.
    supportedProtocolVersions: [...BRIDGE_PROTOCOL_VERSIONS],
  });
  const server = mcp.server;

  /** The revision the last `initialize` on this connection answered with (#4656 item 3). Tasks, and figma_run's
   *  `execution`, are this session's only when it is `TASKS_SINCE` or later, as its capabilities say. Before any
   *  `initialize` there is no session, so none are. */
  let revision: string | undefined;
  const tasksOffered = () => revision !== undefined && revision >= TASKS_SINCE;

  // `toolsFor`'s JSON Schemas are plain objects; the SDK's type wants its own schema type for them. Below `TASKS_SINCE`
  // no tool carries `execution`, a field those revisions do not define.
  server.setRequestHandler('tools/list', () => ({
    tools: (tasksOffered() ? toolsFor(arm) : toolsFor(arm).map(({ execution: _, ...t }: { execution?: unknown }) => t)) as never,
  }));

  const saveRoot = opts.saveRoot === undefined ? undefined : (() => {
    const r = openSaveRoot(opts.saveRoot);
    if ('error' in r) throw new Error(`figma-bridge: ${r.error}`);
    return r;
  })();
  type Outcome = Extract<RecordLine, { kind: 'outcome' }>['outcome'];
  type Late = Extract<RecordLine, { kind: 'late' }>['outcome'];
  /** #5167: the args to send. With `codeFile`, run-code's `args` plus `code`, the file's text; without it, `args` as given.
   *  Exactly one of `args.code` and `codeFile` for run-code; `codeFile` with any other command is refused. */
  const codeArgs = (a: Record<string, unknown>): { args: unknown } | { refusal: string } => {
    const args = a.args ?? {};
    const isObj = typeof args === 'object' && args !== null && !Array.isArray(args);
    const hasCode = isObj && (args as Record<string, unknown>).code !== undefined;
    if (a.codeFile === undefined) {
      if (a.cmd === 'run-code' && isObj && !hasCode) return { refusal: 'run-code needs its code: args.code, or codeFile naming a file under the save root' };
      return { args };
    }
    if (a.cmd !== 'run-code') return { refusal: 'codeFile goes with run-code only' };
    if (!isObj) return { refusal: 'codeFile: args must be an object' };
    if (hasCode) return { refusal: 'codeFile: give the code in args.code or in codeFile, not both' };
    const read = readCodeFile(saveRoot, a.codeFile);
    if ('refusal' in read) return read;
    return { args: { ...(args as Record<string, unknown>), code: read.code } };
  };
  /** figma_run's checks, before anything is queued: the refusal to answer with, or what to start and how to record it. */
  const prepareRun = (a: Record<string, unknown>):
    { refusal: ReturnType<typeof text> } | { cmd: string; args: unknown; timeoutMs: number; to: Address; only?: AskedWindow; save: { target: SaveTarget; saveTo: string } | null; outcome(o: Outcome, error?: unknown): void; late(runId: string): (o: Late, error?: unknown) => void } => {
    // #5167: run-code's body from codeFile, read first, so the record keeps the code that was sent (V7 is scored from it).
    const code = codeArgs(a);
    const seq = opts.record?.attempt(arm, a.cmd, 'args' in code ? code.args : a.args ?? {});
    const outcome = (o: Outcome, error?: unknown) => { if (seq !== undefined) opts.record!.outcome(seq, o, error); };
    const late = (runId: string) => (o: Late, error?: unknown) => { if (seq !== undefined) opts.record!.late(seq, runId, o, error); };
    if (typeof a.cmd !== 'string') { outcome('refused-by-bridge', 'figma_run needs cmd'); return { refusal: text({ error: 'figma_run needs cmd' }, true) }; }
    const stray = runCallRefusal(a);
    if (stray !== null) { outcome('refused-by-bridge', stray); return { refusal: text({ error: stray }, true) }; }
    if (a.cmd === CONTEXT_CMD && !view.context) { outcome('refused-by-bridge', ARM_REFUSAL); return { refusal: text({ error: ARM_REFUSAL }, true) }; }
    if ('refusal' in code) { outcome('refused-by-bridge', code.refusal); return { refusal: text({ error: code.refusal }, true) }; }
    // #3299: before a person is asked or anything waits; `start` checks again as the command leaves.
    const to: Address = { ...(a.file === undefined ? {} : { file: a.file as string }), ...(a.window === undefined ? {} : { window: a.window as string }) };
    const wrong = bridge.refusalFor(a.cmd, to);
    if (wrong !== null) { outcome('refused-by-bridge', wrong); return { refusal: text({ error: wrong }, true) }; }
    const timeoutMs = typeof a.timeoutMs === 'number' && a.timeoutMs > 0 ? Math.min(a.timeoutMs, 3_600_000) : 600_000;
    // #4753: a saveTo that can't be written is refused here, before the command is sent.
    const save = checkSaveTarget(saveRoot, a.saveTo, a.overwrite);
    if (save && 'refusal' in save) { outcome('refused-by-bridge', save.refusal); return { refusal: text({ error: save.refusal }, true) }; }
    return { cmd: a.cmd, args: code.args, timeoutMs, to, save: save ? { target: save.target, saveTo: a.saveTo as string } : null, outcome, late };
  };
  /** A settled run's answer: the result envelope, or, with saveTo, the short envelope once the file is written (#4753).
   *  A write that fails answers an error naming the run, whose result figma_result still returns. */
  const deliver = (o: RunOutcome, save: { target: SaveTarget; saveTo: string } | null) => {
    if (!save || !('result' in o)) return runResult(o);
    try { return text(saveResult(saveRoot!, save.target, o.result, save.saveTo)); }
    catch (e) { return text({ error: `saveTo: the result of ${o.result.id} was not saved — ${(e as Error).message}. figma_result {"id": "${o.result.id}"} returns it`, runId: o.result.id }, true); }
  };
  /** A settled run's `--record` outcome. A result that arrived is the tool working: `ok: false` is the action's verdict. */
  const recordOutcome = (outcome: (o: Late, error?: unknown) => void, o: RunOutcome) => {
    if ('error' in o) { outcome('tool-error', o.error); return; }
    const env = o.result as { ok?: unknown; error?: unknown };
    outcome(env.ok === false ? 'not-ok' : 'ok', env.ok === false ? env.error : undefined);
  };
  /** One request's stream: progress to its `progressToken`, if it sent one, and console lines as `notifications/message`. */
  const streamTo = (ctx: { mcpReq: { _meta?: { progressToken?: string | number }; notify(n: unknown): Promise<void>; log(level: 'info', data: unknown, logger?: string): Promise<void> } }): RunHooks => {
    const token = ctx.mcpReq._meta?.progressToken;
    const progress = createProgressCounter();
    return {
      onProgress: (p) => {
        if (token !== undefined) void ctx.mcpReq.notify({ method: 'notifications/progress', params: { progressToken: token, progress: progress(p), message: `${p.phase} ${p.done}/${p.total}` } }).catch(() => undefined);
      },
      onLog: (line) => { void ctx.mcpReq.log('info', line, 'figma').catch(() => undefined); },
    };
  };

  /**
   * #4646 step 3: before a confirm that discards work (an overwrite of hand edits, a prune, or a `panels-clean`), ask the person, when this
   * session can be asked (`elicitsFor`). Null means go on; otherwise nothing is queued and this is figma_run's answer. A
   * check that found nothing to discard is not asked (`writeQuestion`). An answer that is not an accept, or a question
   * that could not be put, writes nothing. The request's own signal goes with the question (#4678): a cancelled
   * figma_run drops it, and a late accept finds nothing waiting for it.
   */
  type Ctx = Parameters<typeof streamTo>[0] & { mcpReq: { signal?: AbortSignal; elicitInput(params: unknown, options?: unknown): Promise<{ action: string }> } };
  const elicitTimeoutMs = opts.elicitTimeoutMs ?? ELICIT_TIMEOUT_MS;
  const askBeforeWrite = async (p: { cmd: string; args: unknown; only?: AskedWindow; outcome(o: Outcome, error?: unknown): void }, ctx: Ctx): Promise<ReturnType<typeof text> | null> => {
    if (!updatesConfirm(p.cmd, p.args) && !prunesStale(p.cmd, p.args) && !cleansDocs(p.cmd, p.args)) return null;
    if (!elicitsFor(revision, server.getClientCapabilities())) {
      // #4994: style-guide tables take minutes to draw again, so they go only once somebody could say no.
      if (!cleansDocs(p.cmd, p.args) || (p.args as { of?: unknown }).of !== 'tables') return null;
      p.outcome('refused-by-bridge', TABLES_NEED_A_PERSON);
      return text({ error: TABLES_NEED_A_PERSON }, true);
    }
    const message = writeQuestion(p.cmd, p.args, bridge.checkFor(p.cmd, (p.args as { previewHash?: unknown }).previewHash), bridge.fileName());
    if (message === null) return null;
    // #4994: the answer is for this window's file alone, so the confirm goes to it or nowhere (`start`'s `only`).
    p.only = bridge.window();
    let why: 'decline' | 'cancel' | 'timeout' | 'error';
    let detail: string | undefined;
    try {
      const answer = await ctx.mcpReq.elicitInput({ mode: 'form', message, requestedSchema: { type: 'object', properties: {} } }, { timeout: elicitTimeoutMs, signal: ctx.mcpReq.signal });
      if (answer.action === 'accept') return null;
      why = answer.action === 'decline' ? 'decline' : 'cancel';
    } catch (e) {
      // #5352: the SDK's own timer ran out (it has already sent the client `notifications/cancelled` for the question). A
      // cancelled figma_run rejects with the same code, but its signal is aborted and nobody reads its answer.
      const timedOut = (e as { code?: unknown }).code === 'REQUEST_TIMEOUT' && ctx.mcpReq.signal?.aborted !== true;
      why = timedOut ? 'timeout' : 'error';
      detail = timedOut ? waitedFor(elicitTimeoutMs) : (e as Error).message;
    }
    const error = overwriteRefusal(why, detail, p.cmd);
    p.outcome('refused-by-bridge', error);
    return text({ error }, true);
  };

  /** #3299: an answer, with `fileChanged` once the connected window isn't the one the last command went to, or, for a run,
   *  wasn't the one before it. Added here and nowhere else, so no answer can leave it out. */
  const withChange = (answer: ReturnType<typeof text>, run?: Run): ReturnType<typeof text> => {
    const change = bridge.changed() ?? run?.changed() ?? null;
    return change === null ? answer : text({ ...answer.structuredContent, fileChanged: change }, 'isError' in answer);
  };
  server.setRequestHandler('tools/call', async (req, ctx) => {
    const ran: { run?: Run } = {};
    return withChange(await answerCall(req, ctx as unknown as Ctx, ran), ran.run);
  });
  const answerCall = async (req: { params: { name: string; arguments?: unknown } }, ctx: Ctx, ran: { run?: Run }): Promise<ReturnType<typeof text>> => {
    const name = req.params.name;
    const a = (req.params.arguments ?? {}) as Record<string, unknown>;
    if (name === 'figma_status') {
      const st = bridge.status();
      return text({ ...st, commands: view.context ? st.commands : st.commands.filter((c) => c !== CONTEXT_CMD), ...(view.note ? { readFirst: BRIDGE_INSTRUCTIONS } : {}) });
    }
    if (name === 'figma_logs') {
      return text(bridge.logs(typeof a.since === 'number' ? a.since : 0, typeof a.limit === 'number' ? a.limit : 200));
    }
    if (name === 'figma_run') {
      const p = prepareRun(a);
      if ('refusal' in p) return p.refusal;
      const refused = await askBeforeWrite(p, ctx);
      if (refused) return refused;
      const run = bridge.start(p.cmd, p.args, p.timeoutMs, {}, p.only, p.to);
      ran.run = run;
      const stop = run.listen(streamTo(ctx));
      // The clock starts when the command is sent, as before: time spent queued behind another command is not counted.
      await run.sent;
      let timer: NodeJS.Timeout | undefined;
      const o = await Promise.race([run.done, new Promise<null>((r) => { timer = setTimeout(() => r(null), p.timeoutMs); })]);
      clearTimeout(timer);
      stop();
      if (o === null) {
        // #4646: the run goes on. Its id is stable, so the caller fetches the result instead of sending the command again.
        const error = `no result for '${p.cmd}' (${run.id}) within ${p.timeoutMs} ms — the plugin may still be running it. Don't send it again: figma_result {"id": "${run.id}"} returns its result once it lands${p.save ? `, and it is saved to ${p.save.target.path} then` : ''}, unless the plugin sends nothing for it for timeoutMs plus the bridge's grace`;
        p.outcome('tool-error', error);
        // #4656 item 2: the run goes on, so how it ends is recorded too, once, as a `late` line under the same seq and the
        // run's id: a result, or the bridge timing the hung run out (item 1). `done` settles once, so this writes one line.
        // #4753: and a result that lands late is still saved where the call asked.
        void run.done.then((late) => { recordOutcome(p.late(run.id), late); if (p.save) deliver(late, p.save); });
        return text({ error, runId: run.id, fileName: run.view().fileName }, true);
      }
      recordOutcome(p.outcome, o);
      return deliver(o, p.save);
    }
    if (name === 'figma_result') {
      const id = typeof a.id === 'string' ? a.id : '';
      const run = bridge.run(id);
      if (!run) return text({ error: `no run ${JSON.stringify(id)} on this bridge: it restarted since, or the run is older than the last ${RUN_KEEP} that finished` }, true);
      const v = run.view();
      if (v.status === 'completed') return text(v.result);
      if (v.status === 'failed') return text({ error: v.error, runId: v.id, fileName: v.fileName }, true);
      return text({ runId: v.id, cmd: v.cmd, status: v.status, createdAt: v.createdAt, lastUpdatedAt: v.lastUpdatedAt, progress: v.progress, fileName: v.fileName });
    }
    throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Unknown tool: ${name}`);
  };

  /*
   * TASKS (#4646 step 1), the `2025-11-25` form. A `tools/call` of figma_run that carries `params.task` is answered at
   * once with the run as a task (`CreateTaskResult`): its id is the run's id, so `figma_result` and the task methods name
   * the same run, and a reconnect mid-run (`awaitingReconnect`, #2497) goes on being that task. `tasks/get` gives its
   * status, with the last progress reading as `statusMessage`; the request's `progressToken` keeps getting
   * `notifications/progress` for the task's life; `tasks/result` waits for the run and returns what the plain call would
   * have, figma_run's result envelope; `notifications/tasks/status` goes out when it settles. A task `failed` only when
   * the bridge gave up on the run (no plugin, a drop it did not come back from, a hung run: `hungError`), and
   * `statusMessage` says why.
   *
   * The SDK validates a `tools/call` result as a `CallToolResult` and refuses a `CreateTaskResult` (its `2025-11-25`
   * tasks have no runtime), so a task-augmented figma_run is answered in front of that check, the way the MCP project's
   * own `ext-tasks` receiver binds its task methods. That reaches into the SDK's handler map; the version is pinned,
   * and the `tasks/…` arms of `test-agent-bridge.ts` fail by name if it moves.
   */
  const { RELATED_TASK_META_KEY } = await import('@modelcontextprotocol/server');
  type TaskRec = { run: Run; ttl: number | null; expiresAt: number | null; answer: Promise<ReturnType<typeof text>> };
  const tasks = new Map<string, TaskRec>();
  const taskView = (t: TaskRec) => {
    const v = t.run.view();
    const statusMessage = v.status === 'failed' ? v.error : v.status === 'working' ? v.progress : null;
    return { taskId: v.id, status: v.status, ttl: t.ttl, createdAt: v.createdAt, lastUpdatedAt: v.lastUpdatedAt, pollInterval: TASK_POLL_MS, ...(statusMessage ? { statusMessage } : {}) };
  };
  const expireTasks = () => {
    const at = Date.now();
    for (const [id, t] of tasks) if (t.expiresAt !== null && at >= t.expiresAt) tasks.delete(id);
    // The oldest finished tasks go first past `RUN_KEEP`; a task still working is never dropped.
    let finished = [...tasks.values()].filter((t) => t.run.view().status !== 'working').length;
    for (const [id, t] of tasks) { if (finished <= RUN_KEEP) break; if (t.run.view().status !== 'working') { tasks.delete(id); finished--; } }
  };
  const taskOf = (taskId: string): TaskRec => {
    expireTasks();
    const t = tasks.get(taskId);
    if (!t) throw new ProtocolError(ProtocolErrorCode.InvalidParams, `unknown or expired task: ${taskId}`);
    return t;
  };
  const startTask = async (params: { arguments?: unknown; task?: unknown }, ctx: Ctx) => {
    const aug = params.task;
    if (aug === null || typeof aug !== 'object' || Array.isArray(aug)) throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'task must be an object, such as {} or { "ttl": 3600000 }');
    const asked = (aug as { ttl?: unknown }).ttl;
    if (asked !== undefined && !(typeof asked === 'number' && Number.isInteger(asked) && asked >= 0)) throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'task.ttl must be a whole number of milliseconds, 0 or more');
    const p = prepareRun((params.arguments ?? {}) as Record<string, unknown>);
    // Refused before anything is queued: answered at once as a plain result, which a task requester accepts.
    if ('refusal' in p) return withChange(p.refusal);
    // #4646 step 3: the person is asked before the task exists, so a decline is a plain result too and no task is made.
    const refused = await askBeforeWrite(p, ctx);
    if (refused) return withChange(refused);
    const run = bridge.start(p.cmd, p.args, p.timeoutMs, {}, p.only, p.to);
    run.listen(streamTo(ctx));
    const ttl = asked === undefined ? null : Math.min(asked as number, TASK_TTL_MAX_MS);
    // #4753: the answer is made once, when the run settles, so a saveTo is written once however often tasks/result is asked.
    const t: TaskRec = { run, ttl, expiresAt: ttl === null ? null : Date.now() + ttl, answer: run.done.then((o) => deliver(o, p.save)) };
    tasks.set(run.id, t);
    expireTasks();
    void run.done.then((o) => {
      recordOutcome(p.outcome, o);
      // After this turn, so a run that settles at once (no plugin) is still announced after the reply that names it.
      setImmediate(() => { void server.notification({ method: 'notifications/tasks/status', params: taskView(t) }).catch(() => undefined); });
    });
    return { task: taskView(t) };
  };
  const handlers = (server as unknown as { _requestHandlers?: unknown })._requestHandlers;
  if (!(handlers instanceof Map) || typeof handlers.get('tools/call') !== 'function' || typeof handlers.get('initialize') !== 'function') {
    throw new Error(`figma-bridge: the MCP SDK no longer keeps its request handlers where tasks expect them; run the version pinned in package.json`);
  }
  // The capabilities an `initialize` answers with are the negotiated revision's: no tasks below `TASKS_SINCE`.
  const plainInit = handlers.get('initialize') as (req: unknown, ctx: unknown) => Promise<{ protocolVersion: string; capabilities: unknown }>;
  handlers.set('initialize', async (req: unknown, ctx: unknown) => {
    // Set before the SDK's handler yields, from the revision `compatAnswer` already negotiated, so a request read right
    // after this `initialize` sees its session.
    const asked = (req as { params?: { protocolVersion?: unknown } })?.params?.protocolVersion;
    if (typeof asked === 'string') revision = asked;
    const r = await plainInit(req, ctx);
    revision = r.protocolVersion;
    return { ...r, capabilities: capabilitiesFor(arm, r.protocolVersion) };
  });
  const plainCall = handlers.get('tools/call') as (req: { params?: Record<string, unknown> }, ctx: unknown) => Promise<unknown>;
  handlers.set('tools/call', (req: { params?: Record<string, unknown> }, ctx: Ctx) => {
    const params = req?.params;
    if (params && typeof params === 'object' && 'task' in params) {
      if (params.name === 'figma_run' && tasksOffered()) return startTask(params, ctx);
      // #4656 item 3: a session not offered tasks is served the plain call, the `task` field ignored, as MCP has a
      // receiver do with task metadata for a request it declared no task support for.
      if (!tasksOffered()) { const { task: _, ...plain } = params; return plainCall({ ...req, params: plain }, ctx); }
    }
    return plainCall(req, ctx);
  });
  // The SDK leaves the `2025-11-25` task methods out of its method type but serves them: its codec validates each request.
  // A session not offered tasks does not have them (#4656 item 3), so each answers it -32601, as for any method it lacks.
  const setTaskHandler = server.setRequestHandler.bind(server) as unknown as (method: 'tasks/get' | 'tasks/list' | 'tasks/result', handler: (req: { params: { taskId: string } }) => unknown) => void;
  const ifOffered = <R>(method: string, h: (req: { params: { taskId: string } }) => R) => (req: { params: { taskId: string } }): R => {
    if (!tasksOffered()) throw new ProtocolError(ProtocolErrorCode.MethodNotFound, methodNotFound(method));
    return h(req);
  };
  setTaskHandler('tasks/get', ifOffered('tasks/get', (req) => taskView(taskOf(req.params.taskId))));
  setTaskHandler('tasks/list', ifOffered('tasks/list', () => { expireTasks(); return { tasks: [...tasks.values()].map(taskView) }; }));
  setTaskHandler('tasks/result', ifOffered('tasks/result', async (req) => {
    const t = taskOf(req.params.taskId);
    return { ...withChange(await t.answer, t.run), _meta: { [RELATED_TASK_META_KEY]: { taskId: t.run.id } } };
  }));

  // An arm below 2 has no resources and no skills, so it registers neither and the SDK answers their methods -32601 (#3440).
  if (view.skills) {
    // The skills first: `attach` refuses a server that already serves resources. A source of our own, not the SDK's
    // catalog, so the skill files are not listed in `resources/list` (see `BRIDGE_SKILLS`).
    const { SkillsExtension, skillEntry } = await import('@modelcontextprotocol/server/ext/skills');
    // A skill that cannot be read or does not validate is left out and named on stderr; the bridge still starts.
    const say = (line: string) => process.stderr.write(`[figma-bridge] skill ${line}\n`);
    const served: { name: string; files: Record<string, string> }[] = [];
    const entries: Awaited<ReturnType<typeof skillEntry>>[] = [];
    for (const f of loadSkillFiles()) {
      if ('error' in f) { say(`${f.name}: ${f.error}`); continue; }
      try { entries.push(await skillEntry(f.name, f.files, { baseUri: SKILL_BASE })); served.push(f); }
      catch (e) { say(`${f.name}: not served — ${(e as Error).message}`); }
    }
    const fileAt = (uri: string): string | undefined => {
      if (!uri.startsWith(SKILL_BASE)) return undefined;
      const [name, ...rest] = uri.slice(SKILL_BASE.length).split('/');
      return served.find((f) => f.name === name)?.files[rest.join('/')];
    };
    new SkillsExtension({
      source: {
        list: async () => ({ skills: entries }),
        get: async (uri) => entries.find((e) => e.uri === uri),
        read: async (uri) => {
          const text = fileAt(uri);
          return text === undefined ? undefined : { text, mimeType: uri.endsWith('.md') ? 'text/markdown' : uri.endsWith('.js') ? 'text/javascript' : 'text/plain' };
        },
      },
    }).attach(mcp);
    const declared = JSON.stringify(server.getCapabilities().extensions);
    if (declared !== JSON.stringify(CAPABILITIES.extensions)) {
      throw new Error(`figma-bridge: the SDK declared the skills extension as ${declared}, but initialize answers ${JSON.stringify(CAPABILITIES.extensions)}`);
    }
  }
  if (view.resources) {
    // The five static resources, on the same registry as the skill files. An unknown URI never reaches here:
    // `compatAnswer` answers it with -32002.
    for (const r of RESOURCES) {
      mcp.registerResource(r.name, r.uri, { description: r.description, mimeType: r.mimeType }, () => {
        const got = loadResources().get(r.uri)!;
        if ('error' in got) throw new ProtocolError(ProtocolErrorCode.InternalError, got.error);
        return { contents: [{ uri: r.uri, mimeType: r.mimeType, text: got.text, _meta: { 'prism3/engineVersion': ENGINE_VERSION } }] };
      });
    }
  }
  return server;
};

/* ── I/O shell ──────────────────────────────────────────────────────────────────────────────────────── */

const isMain = isEntry(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--port');
  const port = i >= 0 ? Number(argv[i + 1]) : process.env.PRISM3_BRIDGE_PORT ? Number(process.env.PRISM3_BRIDGE_PORT) : DEFAULT_PORT;
  if (!Number.isInteger(port) || port < 0 || port > 65535) { process.stderr.write(`[figma-bridge] bad port ${argv[i + 1]}\n`); process.exit(2); }
  const g = argv.indexOf('--grace-ms');
  const graceMs = g >= 0 ? Number(argv[g + 1]) : process.env.PRISM3_BRIDGE_GRACE_MS ? Number(process.env.PRISM3_BRIDGE_GRACE_MS) : DEFAULT_GRACE_MS;
  if (!Number.isInteger(graceMs) || graceMs < 0) { process.stderr.write(`[figma-bridge] bad grace ${argv[g + 1]}\n`); process.exit(2); }
  const c = argv.indexOf('--config');
  const configPath = c >= 0 ? resolve(argv[c + 1]) : bridgeConfigPath();
  const say = (s: string) => process.stderr.write(`[figma-bridge] ${s}\n`);
  let loaded: { secret: Buffer; created: boolean };
  try { loaded = loadSecret(configPath, { rotate: argv.includes('--rotate'), say }); } catch (e) {
    say(`cannot read or write the pairing secret at ${configPath} — ${(e as Error).message}`);
    process.exit(1);
  }
  if (loaded.created) say(`a new pairing secret is in ${configPath}${argv.includes('--rotate') ? ': every paired plugin asks for a code again' : ''}`);
  const arm = parseArm(process.env.PRISM3_BRIDGE_ARM);
  if (arm === null) { say(`bad PRISM3_BRIDGE_ARM ${process.env.PRISM3_BRIDGE_ARM}: 0, 1 or 2`); process.exit(2); }
  // --record <file>: one JSON line per figma_run attempt and outcome (#3440). Appended, so a restart keeps the earlier lines.
  const rec = argv.indexOf('--record');
  const recordPath = rec >= 0 ? argv[rec + 1] : undefined;
  if (rec >= 0 && (!recordPath || recordPath.startsWith('--'))) { say('--record needs a file'); process.exit(2); }
  const record = recordPath ? createRecorder((line) => appendFileSync(resolve(recordPath), line)) : undefined;
  const pairing = createPairing(loaded.secret, say);
  const bridge = createBridge({ graceMs, pairing });
  // The five resources are read now, once: what they serve is this checkout's commit (#3300).
  for (const [uri, r] of loadResources()) if ('error' in r) say(`resource ${uri}: ${r.error}`);
  // The SDK loads first, so a checkout without `npm ci` stops here, before the socket opens (#4646).
  const { StdioServerTransport } = await import('@modelcontextprotocol/server/stdio');
  // --elicit-timeout-ms <ms>: how long a question waits for the person (#4678); the test suite shortens it.
  const et = argv.indexOf('--elicit-timeout-ms');
  const elicitTimeoutMs = et >= 0 ? Number(argv[et + 1]) : ELICIT_TIMEOUT_MS;
  if (!Number.isInteger(elicitTimeoutMs) || elicitTimeoutMs <= 0) { say(`bad --elicit-timeout-ms ${argv[et + 1]}`); process.exit(2); }
  // --save-root <dir> (or PRISM3_BRIDGE_SAVE_ROOT): the one directory figma_run's saveTo may write under (#4753). Unset, the
  // bridge saves nothing.
  const sr = argv.indexOf('--save-root');
  const saveRootArg = sr >= 0 ? argv[sr + 1] : process.env[SAVE_ROOT_ENV] || undefined;
  if (sr >= 0 && (!saveRootArg || saveRootArg.startsWith('--'))) { say('--save-root needs a directory'); process.exit(2); }
  if (saveRootArg !== undefined) { const r = openSaveRoot(saveRootArg); if ('error' in r) { say(`${r.error}: give an existing directory to --save-root`); process.exit(2); } }
  const server = await createMcpServer(bridge, { arm: arm as BridgeArm, record, elicitTimeoutMs, saveRoot: saveRootArg });
  // #3296: a port another bridge holds does not end this one. `claude mcp list` starts its own copy of the server while a
  // session's is running, and a copy that exits before answering `initialize` reads as "Failed to connect". It answers MCP
  // and says in `figma_status` that the port is held. Any other failure to listen still ends it.
  const bound = await listen(bridge, port).catch((e: NodeJS.ErrnoException): null => {
    if (e.code !== 'EADDRINUSE') {
      process.stderr.write(`[figma-bridge] cannot listen on localhost:${port} — ${e.message}\n`);
      process.exit(1);
    }
    bridge.holdPort(port);
    say(`localhost:${port} is held by another process, so no plugin can connect to this bridge: it answers MCP only`);
    return null;
  });
  // --pair asks for a code once the port is ours: a held bridge has no plugin to give one to.
  if (bound && argv.includes('--pair')) pairing.request();
  // Requests are answered as each finishes, so a long figma_run does not block figma_status. stdin closing ends the bridge.
  server.onerror = (e) => say(`mcp: ${e.message}`);
  server.onclose = () => { void (bound ? bound.close() : Promise.resolve()).then(() => process.exit(0)); };
  await server.connect(bridgeTransport(new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: MAX_STDIO_MESSAGE }), arm as BridgeArm));
  process.stderr.write(`[figma-bridge] ${bound ? `listening on localhost:${bound.port}` : `port ${port} held by another process`} — MCP on stdio — tools: ${TOOLS.map((t) => t.name).join(', ')}${arm === DEFAULT_ARM ? '' : ` — arm ${arm}`}${recordPath ? ` — recording to ${recordPath}` : ''}${saveRootArg !== undefined ? ` — saving under ${resolve(saveRootArg)}` : ''}\n`);
}
