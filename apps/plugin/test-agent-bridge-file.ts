/**
 * WHICH FILE A BRIDGE COMMAND IS FOR (#3299): the desktop bridge follows whichever Prism3 window connected last, so a
 * command that can write names its file, and one meant for another file is refused with nothing written.
 *
 * The real bridge server, spoken to over MCP, and REAL relays (`agent-bridge-relay.ts`) as the Prism3 windows. Each window
 * is a stand-in main thread that counts every command that reaches it: a command counted there is one that would have run,
 * so `ran` is the "nothing written" every arm reads. The two files, the two windows of one file, the read list and every
 * expected answer are written here by hand (docs/34 shape 1), never read from `agent-file.ts`.
 *
 * MUTATIONS, each failing by name:
 *   · `refusalFor` in `start` answering null, or its check removed → `file/queued`; `prepareRun`'s too → `file/other`
 *   · `addressRefusal` letting an unnamed write through → `file/unnamed`
 *   · its `sameName > 1` line removed → `file/same-name`
 *   · `windows` keeping only each window's latest name → `file/old-name`
 *   · a command added to `READS` → `file/reads`
 *   · `notThisWindow` answering null, or the relay not asking it → `old-bridge/write`
 *   · `withChange` returning the answer as it is → `changed/…`
 *
 *   cd apps/plugin && npx tsx test-agent-bridge-file.ts
 */
import { spawn } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_VERSION } from '@prism3/engine';
import { AGENT_COMMANDS } from './src/agent-protocol';
import type { AgentCommand, AgentLinkState } from './src/agent-protocol';
import { createBridgeRelay } from './src/agent-bridge-relay';
import type { WsLike } from './src/agent-bridge-relay';
import { ARG_KEYS, nearestKey } from './src/agent-args';
import { randomNonce, welcomeProof } from './src/bridge-auth';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (cond: () => boolean | Promise<boolean>, ms = 5000): Promise<boolean> => {
  const t0 = Date.now();
  while (!(await cond())) { if (Date.now() - t0 > ms) return false; await sleep(10); }
  return true;
};

/* ── the server, over stdio ── */
const HERE = dirname(fileURLToPath(import.meta.url));
const TMP = mkdtempSync(join(realpathSync(tmpdir()), 'p3-bridge-file-'));
const SECRET = randomBytes(32);
const CONFIG = join(TMP, 'figma-bridge.json');
writeFileSync(CONFIG, JSON.stringify({ v: 1, secret: SECRET.toString('hex') }), { mode: 0o600 });
const TOKEN = createHmac('sha256', SECRET).update('prism3-bridge-token-v1', 'utf8').digest('hex');
const GRACE_MS = 600;
const child = spawn('npx', ['tsx', resolve(HERE, '../../tools/figma-bridge/server.ts'), '--port', '0', '--grace-ms', String(GRACE_MS), '--config', CONFIG], { stdio: ['pipe', 'pipe', 'pipe'] });
let stderr = '';
let out = '';
const replies = new Map<number, any>();
child.stderr.setEncoding('utf8'); child.stdout.setEncoding('utf8');
child.stderr.on('data', (d) => { stderr += d; });
child.stdout.on('data', (d) => {
  out += d;
  let nl: number;
  while ((nl = out.indexOf('\n')) >= 0) {
    const line = out.slice(0, nl); out = out.slice(nl + 1);
    if (line.trim()) { const m = JSON.parse(line); if (m.id != null && m.method === undefined) replies.set(m.id, m); }
  }
});
let rpcId = 0;
const later = (method: string, params: unknown = {}) => {
  const id = ++rpcId;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return async (): Promise<any> => {
    if (!(await until(() => replies.has(id), 15000))) throw new Error(`no reply to ${method}`);
    return replies.get(id);
  };
};
type Answer = { isError: boolean; v: any };
const read = (r: any): Answer => ({ isError: !!r.result?.isError, v: r.result?.structuredContent });
const tool = async (name: string, args: unknown = {}): Promise<Answer> => read(await later('tools/call', { name, arguments: args })());
const status = async () => (await tool('figma_status')).v;
const run = (cmd: string, to: { file?: unknown; window?: unknown } = {}, more: Record<string, unknown> = {}) => tool('figma_run', { cmd, ...to, timeoutMs: 5000, ...more });
const runLater = (cmd: string, to: Record<string, unknown> = {}, more: Record<string, unknown> = {}) => { const w = later('tools/call', { name: 'figma_run', arguments: { cmd, ...to, timeoutMs: 5000, ...more } }); return async () => read(await w()); };

if (!(await until(() => /listening on localhost:(\d+)/.test(stderr), 60000))) { console.error(`the bridge did not start:\n${stderr}`); process.exit(1); }
const PORT = Number(/listening on localhost:(\d+)/.exec(stderr)![1]);
await later('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'probe', version: '1' } })();

/* ── a Prism3 window: the real relay, over a stand-in main thread ── */
const linkState = (fileName: string | null, session: string, on = true): AgentLinkState => ({
  v: 1, on, since: on ? '2026-01-01T00:00:00Z' : null, engineVersion: ENGINE_VERSION, build: `build of ${session}`, pollMs: 1000, transports: { mailbox: on, bridge: on },
  lastCommand: null, inboxError: null, fileName, commands: [], session, beat: null, standby: false,
});
/** `hold`: commands wait until `answer()`, as a long run does. */
const openWindow = (fileName: string | null, session: string, hold = false, open?: () => WsLike) => {
  const ran: AgentCommand[] = [];
  let holding = hold;
  const finish = (c: AgentCommand) => relay.fromMain({ type: 'agent-result', result: { v: 1, id: c.id, cmd: c.cmd, ok: true, startedAt: c.issuedAt, finishedAt: c.issuedAt, engineVersion: ENGINE_VERSION, transport: 'bridge', fileName, result: { verdict: null, data: {}, logs: [] } } });
  const relay = createBridgeRelay({
    open: open ?? ((url) => new (WebSocket as unknown as new (u: string, o: unknown) => WebSocket)(url, { headers: { origin: 'null' } }) as unknown as WsLike),
    post: (m) => { if (m.type === 'agent-command') { const c = m.command as AgentCommand; ran.push(c); if (!holding) finish(c); } },
    schedule: (fn, ms) => setTimeout(fn, ms), cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
    url: `ws://localhost:${PORT}`, retryMs: 60, holdMs: 0, heldMaxMs: 60,
  });
  relay.fromMain({ type: 'agent-bridge-token', token: TOKEN });
  relay.fromMain({ type: 'agent-link-state', state: linkState(fileName, session) });
  return {
    relay, ran, session,
    cmds: () => ran.map((c) => c.cmd).join(),
    answer: () => { holding = false; for (const c of ran) finish(c); },
    rename: (name: string) => relay.fromMain({ type: 'agent-link-state', state: linkState(name, session) }),
    close: () => relay.fromMain({ type: 'agent-link-state', state: linkState(fileName, session, false) }),
  };
};
type Win = ReturnType<typeof openWindow>;
const isOn = (w: Win) => until(async () => (await status())?.talkingTo?.window === w.session);
const allClosed = async (...ws: Win[]) => { for (const w of ws) w.close(); await until(async () => (await status())?.connected === false); };
const short = (a: Answer) => JSON.stringify(a.v?.error ?? { ok: a.v?.ok, fileName: a.v?.fileName });

section('status — which file, window and build (#3299)');
{
  ok((await status())?.talkingTo === null, '#3299 status/none: with no plugin connected, talkingTo is null');
  const a = openWindow('File A', 'win-a');
  ok(await isOn(a), 'a window opens on File A');
  ok(JSON.stringify((await status()).talkingTo) === '{"file":"File A","window":"win-a","build":"build of win-a"}', `#3299 status/names: figma_status names the file, the window and the build (${JSON.stringify((await status()).talkingTo)})`);

  section('the rule, with one file open');
  const none = await run('apply-theme', {}, { args: { input: {} } });
  ok(none.isError && /doesn't name its file/.test(none.v.error) && /"File A" \(window win-a\)/.test(none.v.error) && /nothing was written/.test(none.v.error) && a.ran.length === 0,
    `#3299 file/unnamed: a write that names no file is refused, though only one file has ever connected, and it never reaches the plugin (${short(none)})`);
  // Every command, by what it was refused for. The free ones are written here; any other must name its file.
  const FREE = ['activity', 'audit-frames', 'component-keys', 'context', 'inspect', 'readback', 'scan-facts', 'size-usage', 'snapshot', 'status', 'stop-run'];
  const passed: string[] = [];
  for (const cmd of [...AGENT_COMMANDS, 'scan-facts', 'run-code', 'a-command-from-later']) {
    const r = await run(cmd, {}, cmd === 'run-code' ? { args: { code: 'return 1' } } : {});
    if (!r.isError) passed.push(cmd);
  }
  ok(JSON.stringify(passed.sort()) === JSON.stringify(FREE), `#3299 file/reads: only the commands that write nothing run without a file; run-code and one the bridge has never heard of need it (${passed.join(', ')})`);
  a.ran.length = 0;
  const right = await run('file-setup', { file: 'File A' });
  ok(!right.isError && right.v?.ok === true && right.v?.fileName === 'File A' && right.v?.fileChanged === undefined && a.cmds() === 'file-setup',
    `#3299 file/named: a write that names the open file runs, and nothing says the file changed (${short(right)})`);
  ok(a.ran[0]?.window === 'win-a', `#3299 file/sent-window: the command carries the window it was checked against (${a.ran[0]?.window})`);
  for (const [what, to] of [['a number', { file: 5 }], ['empty', { file: '' }], ['a window that is not text', { file: 'File A', window: {} }]] as const) {
    const bad = await run('file-setup', to);
    ok(bad.isError && /as text/.test(bad.v.error) && a.ran.length === 1, `#3299 file/not-text (${what}): refused, and not read as no file (${short(bad)})`);
  }

  section('two files: one closes and the link moves');
  const b = openWindow('File B', 'win-b');
  ok(await until(() => b.relay.connected()), 'a second window opens on File B and takes the link');
  b.close();
  ok(await isOn(a), 'File B closes, and the link moves back to File A with nobody told');
  const b2 = openWindow('File B', 'win-b2');
  ok(await isOn(b2), 'File B opens again');
  a.ran.length = 0;
  const wrong = await run('file-setup', { file: 'File A' });
  ok(wrong.isError && /is for the Figma file "File A"/.test(wrong.v.error) && /"File B" \(window win-b2\)/.test(wrong.v.error) && a.ran.length + b2.ran.length === 0,
    `#3299 file/other: a write for File A is refused while File B is connected, naming both, and reaches neither (${short(wrong)})`);
  const readWrong = await run('inspect', { file: 'File A' }, { args: { ids: ['1:1'] } });
  ok(readWrong.isError && /is for the Figma file "File A"/.test(readWrong.v.error) && b2.ran.length === 0, `#3299 file/other-read: a read that names another file is refused too (${short(readWrong)})`);

  section('every answer says when the file changed since the last command');
  // The last command that was sent went to File A. Until one is sent to File B, every answer says so.
  const says = (r: Answer) => r.v?.fileChanged?.from?.file === 'File A' && r.v?.fileChanged?.to?.file === 'File B' && r.v?.fileChanged?.to?.window === 'win-b2';
  ok(says(wrong) && says(readWrong), `#3299 changed/refused: a refusal carries fileChanged (${JSON.stringify(wrong.v.fileChanged)})`);
  for (const [name, args] of [['figma_status', {}], ['figma_logs', {}], ['figma_result', { id: 'no-such-run' }], ['figma_result', { id: right.v.id }]] as const) {
    ok(says(await tool(name, args)), `#3299 changed/${name}${'id' in args ? ` ${args.id === right.v.id ? 'of a finished run' : 'of no run'}` : ''}: carries fileChanged, from File A to File B`);
  }
  const first = await run('status');
  ok(!first.isError && says(first), '#3299 changed/run: so does the answer to the first command sent to File B');
  const next = await run('status');
  ok(!next.isError && next.v?.fileChanged === undefined && (await status()).fileChanged === undefined, '#3299 changed/once: and the next says nothing: the file has not changed since');
  a.close(); await allClosed(b2);
}

section('two files with one name, and two windows on one file');
{
  const one = openWindow('Untitled', 'win-1');
  await isOn(one);
  ok((await run('file-setup', { file: 'Untitled' })).v?.ok === true, 'one window named Untitled: the name is enough');
  const two = openWindow('Untitled', 'win-2');
  await isOn(two);
  const vague = await run('file-setup', { file: 'Untitled' });
  ok(vague.isError && /two files can share a name/.test(vague.v.error) && /window win-2/.test(vague.v.error) && two.ran.length === 0,
    `#3299 file/same-name: once a second window has that name, the name alone is refused (${short(vague)})`);
  const gone = await run('file-setup', { file: 'Untitled', window: 'win-1' });
  ok(gone.isError && /is for window win-1/.test(gone.v.error) && two.ran.length === 0, `#3299 file/window-gone: a write for the first window is not sent to the second (${short(gone)})`);
  const exact = await run('file-setup', { file: 'Untitled', window: 'win-2' });
  ok(exact.v?.ok === true && two.cmds() === 'file-setup' && one.cmds() === 'file-setup', `#3299 file/window: with the window named, it runs there (${short(exact)})`);
  const windowOnly = await run('file-setup', { window: 'win-2' });
  ok(windowOnly.isError && /doesn't name its file/.test(windowOnly.v.error), `#3299 file/window-only: a window with no file is refused (${short(windowOnly)})`);
  two.rename('Checkout');
  await until(async () => (await status()).talkingTo.file === 'Checkout');
  ok((await run('file-setup', { file: 'Untitled', window: 'win-2' })).isError && (await run('file-setup', { file: 'Checkout' })).v?.ok === true, '#3299 file/renamed: a renamed file is named as it reads now');
  one.close(); await allClosed(two);
}

section('a file is renamed, and another takes its old name');
{
  // The agent knows the first file as Design. A person renames it, then opens another file named Design.
  const was = openWindow('Design', 'win-d1');
  await isOn(was);
  ok((await run('file-setup', { file: 'Design' })).v?.ok === true, 'a write runs in the file named Design');
  was.rename('Design old');
  await until(async () => (await status()).talkingTo.file === 'Design old');
  const taker = openWindow('Design', 'win-d2');
  await isOn(taker);
  const stale = await run('file-setup', { file: 'Design' });
  ok(stale.isError && /two files can share a name/.test(stale.v.error) && taker.ran.length === 0 && was.ran.length === 1,
    `#3299 file/old-name: the name the first file had does not reach the file that has it now (${short(stale)})`);
  ok((await run('file-setup', { file: 'Design', window: 'win-d2' })).v?.ok === true && taker.cmds() === 'file-setup', '#3299 file/old-name-window: with its window named, it does');
  was.close(); await allClosed(taker);
}

section('a close mid-command, a queue and a reconnect');
{
  const a = openWindow('Alpha', 'mid-a', true);
  await isOn(a);
  const running = runLater('build-components', { file: 'Alpha' });
  await until(() => a.ran.length === 1);
  // The second command waits behind the first, checked and accepted while Alpha was the connected file.
  const queued = runLater('file-setup', { file: 'Alpha' });
  const queuedRead = runLater('status');
  await sleep(80);
  const b = openWindow('Beta', 'mid-b');
  await sleep(200);
  ok(!b.relay.connected(), 'while a command runs in Alpha, Beta waits (#6011)');
  a.close();
  const lost = await running();
  ok(lost.isError && lost.v.fileName === 'Alpha' && b.ran.every((c) => c.cmd !== 'build-components'), `#3299 mid/lost: Alpha closes mid-command: the run fails, names Alpha, and is not sent to Beta (${short(lost)})`);
  await until(() => b.relay.connected());
  const q = await queued();
  ok(q.isError && b.ran.every((c) => c.cmd !== 'file-setup') && a.ran.length === 1, `#3299 mid/queued-closed: the command queued behind it is not sent to Beta (${short(q)})`);
  await queuedRead();
  const retry = await run('build-components', { file: 'Alpha' });
  ok(retry.isError && /is for the Figma file "Alpha"/.test(retry.v.error) && b.ran.every((c) => c.cmd === 'status'), `#3299 mid/retry: sending it again doesn't build in Beta (${short(retry)})`);
  await allClosed(b);

  // THE QUEUE'S OWN CHECK. Gamma closes mid-command and, inside the grace, another window named Gamma connects: it is let
  // in as the plugin reloaded (#6011), the lost run ends, and the queued command leaves the queue with that window already
  // connected. It was accepted before the window existed, so only the check at the moment of sending can refuse it.
  const g = openWindow('Gamma', 'mid-g', true);
  await isOn(g);
  const cut = runLater('build-components', { file: 'Gamma' });
  await until(() => g.ran.length === 1);
  const waiting = runLater('file-setup', { file: 'Gamma' });
  await sleep(80);
  g.close();
  const d = openWindow('Gamma', 'mid-g2');
  const [c, w] = [await cut(), await waiting()];
  ok(c.isError && /the plugin was reloaded/.test(c.v.error) && w.isError && /two files can share a name/.test(w.v.error) && d.ran.length === 0,
    `#3299 file/queued: a command accepted for one window is checked again as it leaves the queue, and the next window gets nothing (${short(w)})`);
  await allClosed(d);

  const r1 = openWindow('Echo', 'mid-e');
  await isOn(r1);
  await run('file-setup', { file: 'Echo' });
  r1.close();
  await until(async () => !(await status()).connected);
  const off = await run('file-setup', { file: 'Echo' });
  ok(off.isError && /no plugin is connected/.test(off.v.error), `#3299 reconnect/away: with nothing connected it says so (${short(off)})`);
  r1.rename('Echo');
  await isOn(r1);
  const same = await run('file-setup', { file: 'Echo' });
  ok(same.v?.ok === true && same.v?.fileChanged === undefined, `#3299 reconnect/same-window: the same window back again needs nothing more, and is no change (${short(same)})`);
  await allClosed(r1);
  const r2 = openWindow('Echo', 'mid-e2');
  await isOn(r2);
  const reloaded = await run('file-setup', { file: 'Echo' });
  ok(reloaded.isError && r2.ran.length === 0 && reloaded.v.fileChanged?.to?.window === 'mid-e2', `#3299 reconnect/reopened: Prism3 opened again is a new window: it might be another file named Echo, so it is refused and said (${short(reloaded)})`);
  await allClosed(r2);
}

section('as a task');
{
  const t = openWindow('Tasks', 'task-1');
  await isOn(t);
  const refused = read(await later('tools/call', { name: 'figma_run', arguments: { cmd: 'file-setup' }, task: {} })());
  ok(refused.isError && /doesn't name its file/.test(refused.v?.error) && t.ran.length === 0 && refused.v.fileChanged?.to?.file === 'Tasks', `#3299 task/unnamed: refused as a plain result, no task is made, and it says the file changed (${short(refused)})`);
  const made = await later('tools/call', { name: 'figma_run', arguments: { cmd: 'file-setup', file: 'Tasks' }, task: {} })();
  const got = read(await later('tasks/result', { taskId: made.result?.task?.taskId })());
  ok(got.v?.ok === true && got.v?.fileChanged?.to?.file === 'Tasks' && t.cmds() === 'file-setup', `#3299 task/changed: a task's result carries fileChanged too (${JSON.stringify(got.v?.fileChanged?.to)})`);
  await allClosed(t);
  const nameless = openWindow(null, 'task-2');
  await isOn(nameless);
  const unsure = await run('file-setup', { file: 'Tasks' });
  ok(unsure.isError && /doesn't say which file and window it is/.test(unsure.v.error) && nameless.ran.length === 0, `#3299 file/nameless: a plugin that can't say which file it is in gets no write (${short(unsure)})`);
  await allClosed(nameless);
}

section('an older bridge and this plugin');
{
  // A bridge from before #3299, by hand: it welcomes the relay and sends commands with no window, as it always did.
  const deliver = async (command: Record<string, unknown>) => {
    const sent: any[] = [];
    const sock: WsLike = { readyState: 1, send: (d) => { sent.push(JSON.parse(d)); }, close: () => undefined, onopen: null, onmessage: null, onclose: null, onerror: null };
    const w = openWindow('File A', 'win-new', false, () => sock);
    const say = (o: unknown) => sock.onmessage?.({ data: JSON.stringify(o) });
    say({ type: 'challenge', v: 1, nonce: randomNonce() });
    say({ type: 'welcome', proof: welcomeProof(TOKEN, sent.find((m) => m.type === 'hello').clientNonce) });
    say({ type: 'command', command: { v: 1, id: 'old-1', args: {}, issuedAt: '2026-01-01T00:00:00Z', ...command } });
    w.close();
    return { ran: w.ran.length, connected: sent.some((m) => m.type === 'hello'), result: sent.find((m) => m.type === 'result')?.result };
  };
  const write = await deliver({ cmd: 'file-setup' });
  ok(write.connected && write.ran === 0 && write.result?.ok === false && write.result?.error?.code === 'wrong-file' && /older than the plugin/.test(write.result.error.message) && write.result.id === 'old-1' && write.result.fileName === 'File A',
    `#3299 old-bridge/write: a write from a bridge that names no window is answered, by id, and never runs (${JSON.stringify(write.result?.error)})`);
  const code = await deliver({ cmd: 'run-code', args: { code: '1' } });
  ok(code.ran === 0 && code.result?.error?.code === 'wrong-file', '#3299 old-bridge/run-code: nor does run-code');
  ok((await deliver({ cmd: 'status' })).ran === 1, '#3299 old-bridge/read: a read still answers, so status can say what is wrong');
  const other = await deliver({ cmd: 'file-setup', window: 'win-elsewhere' });
  ok(other.ran === 0 && other.result?.error?.code === 'wrong-file' && /another Prism3 window/.test(other.result.error.message), `#3299 relay/other-window: nor a command for another window (${JSON.stringify(other.result?.error)})`);
  ok((await deliver({ cmd: 'file-setup', window: 'win-new' })).ran === 1, '#3299 relay/this-window: a command for this window runs');
  // This bridge and an older plugin: it reads `window` beside `args` and must not take it for a misplaced argument.
  const taken = Object.entries(ARG_KEYS).filter(([, keys]) => nearestKey('window', Object.keys(keys)) !== null).map(([cmd]) => cmd);
  ok(taken.length === 0, `#3299 old-plugin/envelope: no command reads window as an argument of its own (${taken.join(', ') || 'none'})`);
}

child.stdin.end();
child.kill();
rmSync(TMP, { recursive: true, force: true });
console.log(failed ? `\n❌ ${failed} FAILED of ${executed} assertions` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
