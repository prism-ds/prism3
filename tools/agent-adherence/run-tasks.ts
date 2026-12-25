/**
 * THE ROUND'S RUNNER (#6288): starts each planned session, isolated, and records what it sent back.
 *
 *   npx tsx tools/agent-adherence/run-tasks.ts <runs-dir> [--only <id,id>] [--at-once 6]
 *
 * Calls a model, so it is never part of the engine, `npm run verify` or CI.
 *
 * WHERE. A headless `claude -p` in this container, not a cloud session of its own: no tool here reads another session's
 * transcript, and a run nobody can read back can't be checked for contamination or counted in tokens.
 *
 * ISOLATION is by construction, then checked. The session starts in a new empty directory, with no built-in tool at all
 * (`--tools ""`), no skill, no settings file and no MCP server, except Prism3's own on the `skills-mcp` layer. So it has nothing
 * that opens a file or a URL. `checkInit` reads the session's own first event and voids a run that has any other tool, skill or
 * server. `export_theme` is denied: it writes files, and this session could not read them back.
 *
 * CAPS (#6288): 48 sessions and 11,000,000 tokens (5,000,000 until the owner raised it on 2026-12-24), counted in `ledger.json` over every session ever started, crashed and
 * void ones included. A session starts only when its
 * reserve still fits (`RESERVE`). Tokens are input, cache writes, cache reads and output, as in run 1.
 *
 * A session that fails to start, or that the account's limits stop, ends the batch. It is never retried in a loop.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { REPO, sha256 } from './oracle';
import { extractFiles, probeContamination } from './orchestrate';
import { loadRoundPin } from './round-pin';
import { taskById } from './tasks';
import type { RoundRun } from './score-tasks';
import { isEntry } from '../../packages/engine/entry-point';

export const MODEL = 'claude-sonnet-5-6';
export const CAP = { sessions: 48, tokens: 11_000_000 };
const SERVER = 'prism3';

export type LedgerEntry = { id: string; at: string; tokens: number; costUsd: number; outcome: string };
/** What a session is held at until it ends. The pilot's MCP sessions used 809,399 and 938,920 tokens, the others at most 83,801. */
export const RESERVE = (layer: string): number => (layer === 'skills-mcp' ? 1_000_000 : 100_000);
export const mayStart = (l: LedgerEntry[], running: string[], next: string): string | null => {
  const spent = l.reduce((a, e) => a + e.tokens, 0);
  const held = [...running, next].reduce((a, layer) => a + RESERVE(layer), 0);
  if (l.length + running.length >= CAP.sessions) return `the cap of ${CAP.sessions} sessions is reached`;
  if (spent + held > CAP.tokens) return `another ${next} session could pass the cap of ${CAP.tokens.toLocaleString('en-US')} tokens (${spent.toLocaleString('en-US')} used)`;
  return null;
};

/** What the session's own first event says it was given. Anything but the Prism3 server on its own layer voids the run. */
export const checkInit = (init: any, layer: string, box: string): string[] => {
  const mcp = layer === 'skills-mcp';
  const bad: string[] = [];
  const tools = (init.tools ?? []).filter((t: string) => !(mcp && t.startsWith(`mcp__${SERVER}__`)));
  if (tools.length) bad.push(`tools: ${tools.join(', ')}`);
  if (mcp && !(init.tools ?? []).some((t: string) => t.startsWith(`mcp__${SERVER}__`))) bad.push('the Prism3 MCP server did not connect');
  if ((init.skills ?? []).length) bad.push(`skills: ${init.skills.join(', ')}`);
  if (init.cwd !== box) bad.push(`started in ${init.cwd}`);
  if (init.model !== MODEL) bad.push(`model ${init.model}`);
  return bad;
};

const args = (layer: string): string[] => {
  const servers = layer === 'skills-mcp' ? { [SERVER]: { command: 'npx', args: ['--prefix', REPO, 'tsx', resolve(REPO, 'packages/engine/mcp.ts')] } } : {};
  return ['-p', '--model', MODEL, '--tools', '', '--strict-mcp-config', '--mcp-config', JSON.stringify({ mcpServers: servers }), '--disable-slash-commands', '--setting-sources', '',
    '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--disallowedTools', `mcp__computer-use,mcp__${SERVER}__export_theme`,
    ...(layer === 'skills-mcp' ? ['--allowedTools', `mcp__${SERVER}`] : [])];
};
/** This session's own settings that would reach a child: the repository as an added directory, and this session's effort. */
const DROP = ['CLAUDECODE', 'CLAUDE_ADDITIONAL_DIRECTORIES', 'CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD', 'CLAUDE_EFFORT', 'CLAUDE_CODE_INCLUDE_PARTIAL_MESSAGES'];

const one = (dir: string, r: RoundRun): Promise<LedgerEntry> => new Promise((done) => {
  const packet = readFileSync(resolve(dir, r.id, 'SEND.md'), 'utf8');
  if (sha256(packet) !== r.packetSha256) throw new Error(`${r.id}/SEND.md is not the planned packet`);
  const box = mkdtempSync(resolve(realpathSync(tmpdir()), 'agent-test-'));
  const env = { ...process.env }; for (const k of DROP) delete env[k];
  const p = spawn('claude', args(r.layer), { cwd: box, env });
  let out = '', err = '';
  const timer = setTimeout(() => p.kill(), 30 * 60_000);
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  p.stdin.end(packet);
  p.on('close', (code) => {
    clearTimeout(timer);
    rmSync(box, { recursive: true, force: true });
    const at = resolve(dir, r.id);
    // Streamed deltas repeat the messages; leave them out of the kept transcript.
    const events = out.split('\n').filter(Boolean).flatMap((l) => { try { const e = JSON.parse(l); return e.type === 'stream_event' ? [] : [e]; } catch { return []; } });
    const transcript = events.map((e) => JSON.stringify(e)).join('\n') + '\n';
    writeFileSync(resolve(at, 'transcript.jsonl'), transcript);
    const init = events.find((e) => e.type === 'system' && e.subtype === 'init'), end = events.find((e) => e.type === 'result');
    const u = end?.usage ?? {};
    const parts = { input: u.input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, output: u.output_tokens ?? 0 };
    const tokens = Object.values(parts).reduce((a, b) => a + b, 0);
    const entry = { id: r.id, at: new Date().toISOString(), tokens, costUsd: end?.total_cost_usd ?? 0 };
    if (!init || !end || end.is_error || typeof end.result !== 'string') {
      writeFileSync(resolve(at, 'crash.txt'), `exit ${code}\n${err}\n${JSON.stringify(end ?? null)}\n`);
      done({ ...entry, outcome: `crashed: ${String(end?.result ?? err).slice(0, 200)}` });
      return;
    }
    const files = extractFiles(end.result), shas: Record<string, string> = {};
    mkdirSync(resolve(at, 'out'), { recursive: true });
    for (const f of [taskById(r.task).output, 'REPORT.md']) if (files[f] !== undefined) { writeFileSync(resolve(at, 'out', f), files[f]); shas[f] = sha256(files[f]); }
    writeFileSync(resolve(at, 'final-message.txt'), end.result);
    const contamination = [...checkInit(init, r.layer, box), ...probeContamination(transcript, packet)];
    const calls = events.flatMap((e) => (e.type === 'assistant' ? e.message?.content ?? [] : [])).filter((c: any) => c.type === 'tool_use').map((c: any) => c.name.replace(`mcp__${SERVER}__`, ''));
    writeFileSync(resolve(at, 'record.json'), JSON.stringify({ id: r.id, pin: loadRoundPin().commit, packetSha256: r.packetSha256, model: init.model, models: Object.keys(end.modelUsage ?? {}), cli: init.claude_code_version, files: shas, contamination, transcriptSha256: sha256(transcript), turns: end.num_turns, seconds: Math.round((end.duration_ms ?? 0) / 1000), costUsd: end.total_cost_usd, tokens, tokenParts: parts, calls: Object.fromEntries([...new Set(calls as string[])].map((n) => [n, calls.filter((c: string) => c === n).length])) }, null, 1) + '\n');
    done({ ...entry, outcome: contamination.length ? `void: ${contamination.join('; ')}` : Object.keys(shas).length === 2 ? 'captured' : `captured ${Object.keys(shas).join(', ') || 'no files'}` });
  });
});

if (isEntry(import.meta.url)) {
  const [d, ...a] = process.argv.slice(2);
  const flag = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (!d || !existsSync(resolve(d, 'plan.json'))) { console.error('usage: run-tasks.ts <runs-dir> [--only <id,id>] [--at-once 6]'); process.exit(2); }
  const dir = resolve(d), ledgerFile = resolve(dir, 'ledger.json');
  const ledger: LedgerEntry[] = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : [];
  // The MCP layer runs this checkout's server, so it has to be the pinned one.
  if (spawnSync('git', ['diff', '--quiet', loadRoundPin().commit, '--', 'packages', 'skills'], { cwd: REPO }).status !== 0) { console.error('packages/ or skills/ differs from the pin: the MCP layer would run another engine'); process.exit(2); }
  const only = flag('--only')?.split(',');
  const plan = JSON.parse(readFileSync(resolve(dir, 'plan.json'), 'utf8')) as { runs: RoundRun[] };
  const todo = plan.runs.filter((r) => (!only || only.includes(r.id)) && !existsSync(resolve(dir, r.id, 'record.json')));
  const running: string[] = []; let stop: string | null = null;
  const worker = async () => {
    while (todo.length && !stop) {
      const no = mayStart(ledger, running, todo[0].layer);
      if (no) { stop = no; break; }
      const r = todo.shift()!;
      running.push(r.layer);
      const e = await one(dir, r);
      running.splice(running.indexOf(r.layer), 1);
      ledger.push(e);
      writeFileSync(ledgerFile, JSON.stringify(ledger, null, 1) + '\n');
      console.log(`${e.id}: ${e.outcome}, ${e.tokens.toLocaleString('en-US')} tokens, $${e.costUsd.toFixed(2)}`);
      if (e.outcome.startsWith('crashed')) stop = `${e.id} ${e.outcome}`;
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, Number(flag('--at-once') ?? 6)) }, worker));
  const used = ledger.reduce((x, e) => x + e.tokens, 0);
  console.log(`${ledger.length} sessions, ${used.toLocaleString('en-US')} tokens, $${ledger.reduce((x, e) => x + e.costUsd, 0).toFixed(2)}${stop ? `. Stopped: ${stop}` : ''}`);
}
