/**
 * THE ORCHESTRATOR (#3440, proposal §3): plans the code runs, captures each run's output, and records it so the scorer can
 * tell a captured output from a stale one.
 *
 *   npx tsx tools/agent-adherence/orchestrate.ts pin <commit>                  # record the pin (pin.json), then rebuild packets
 *   npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir> [--n 5] [--layers none,docs,skills]   # one SEND.md per run, and plan.json
 *   npx tsx tools/agent-adherence/orchestrate.ts plan <runs-dir> --tasks all|<id,id> [--n 1] [--layers none,brief,docs,skills,skills-mcp]   # a round (#6288)
 *   npx tsx tools/agent-adherence/orchestrate.ts capture <runs-dir> <id> --final <final.md> --transcript <transcript> [--turns <n>] [--cost <usd>]
 *   npx tsx tools/agent-adherence/score-code.ts <runs-dir>                     # results.json and results.md
 *
 * THE RUN (Q58 A on #3440, replacing Q3440.2 A's cloud sessions): for each planned run, start ONE fresh headless session
 * on the Mac, isolated as the README's "Running it" says (no repo, no CLAUDE.md, no skills, no MCP server), and send it
 * `<id>/SEND.md` verbatim as its first and only message. When it ends, save its final assistant message to a file and the
 * whole transcript (every event, as text or JSON) to another, then `capture` them. Never edit either file by hand: the
 * record holds each output's sha256, and the scorer refuses an output that no longer matches (proposal §1).
 *
 * THE CAPTURE FORMAT is the packet's "What to send back" (`packets.ts` `task`): each file between `=== FILE: <name> ===`
 * and `=== END FILE ===` on lines of their own. The last block for each name wins. A code fence just inside the markers
 * is dropped. A run whose final message lacks either file is recorded as captured with that file missing.
 *
 * CONTAMINATION (proposal §2, "checked on every run rather than assumed"): `capture` voids a run whose transcript shows
 * a TOOL CALL that loads a prism3 skill (`Skill`), or a `Read` / `WebFetch` / `Bash` / `Grep` / `Glob` / `Agent` /
 * `Task` or any MCP (`mcp__…`) call whose input names a CLAUDE.md (any case), `skills/prism3-*` or the repository (#3567). Prose is never matched: the C1 packet itself names `skills/prism3-rebind/…`, so
 * a free-text match voided C1 runs that C0 runs could not reach (review S1, selection bias). A void run is recorded,
 * reported, and never scored.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPin, sha256, writePin } from './oracle';
import { ARMS, buildPacket, packetPath, type AnyArm } from './packets';
import { DEFAULT_TASK, layerOfArm, resolveLayers } from './layers';
import { buildTaskPacket, HASHES, TASK_LAYERS, type TaskLayer } from './task-packets';
import { loadRoundPin } from './round-pin';
import { TASKS, taskById } from './tasks';
import { isEntry } from '../../packages/engine/entry-point';

export const CAPTURE_FILES = ['index.html', 'REPORT.md'];

/** Pull each `=== FILE: name ===` block out of a final message. */
export const extractFiles = (message: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const m of message.matchAll(/^=== FILE: (\S+) ===\n([\s\S]*?)\n=== END FILE ===$/gm)) {
    let body = m[2];
    const fence = /^```[\w-]*\n([\s\S]*?)\n?```$/.exec(body);
    if (fence) body = fence[1];
    out[m[1]] = body.endsWith('\n') ? body : `${body}\n`;
  }
  return out;
};

/** Literals, fixed before any run. Each names what it found, so a void says why. Matched against TOOL-CALL INPUTS only. */
const CONTAMINATION: [RegExp, string][] = [
  [/CLAUDE\.md/i, 'a CLAUDE.md appears'],   // any case: `find / -iname claude.md` reaches the file too (#3567)
  // No hyphen required, either slash, any case (#3584): `cat skills/prism3*/SKILL.md` reads the skill through a glob.
  [/skills[\\/]+prism3/i, 'a read of skills/prism3-*'],
  // Either owner: the repository moved to prism-ds on 2026-11-20, and the old owner's URLs still redirect to it.
  [/(?:github\.com|raw\.githubusercontent\.com|api\.github\.com\/repos)\/(?:prism-ds|adamforrester)\/prism3/i, 'a fetch of the repository'],
];
/** The tools whose input can reach the repo, a CLAUDE.md or a skill file. A `Skill` call is judged by its skill name. */
/** `Grep`, `Glob` and a sub-agent (`Agent`, `Task`) can reach a skill file too (delta review nit). */
const READ_TOOLS = ['Read', 'WebFetch', 'Bash', 'Grep', 'Glob', 'Agent', 'Task'];
/** Any MCP tool (`mcp__<server>__<tool>`) is a read too (#3567): a run session gets MCP servers by default, and the
 *  GitHub server's `get_file_contents` reaches a skill file as well as `Read` does. */
const MCP_RE = /^mcp__[\w-]+$/;
const readsFiles = (name: string): boolean => READ_TOOLS.includes(name) || MCP_RE.test(name);
const SKILL_RE = /prism3-/i;

/** One tool call, however the transcript spells it: its tool name and its input as text. */
type ToolCall = { name: string; input: string };
/**
 * The tool calls in a transcript, and nothing else: prose (the packet, the agent's reasoning, its final message) is never
 * read, so an agent that only MENTIONS `skills/prism3-rebind/…` (as the C1 packet does) is not void (review S1).
 *   · JSON: the whole file, or one event per line (JSONL). Every object with `type: "tool_use"`, a `name` and an `input`,
 *     at any depth. Parsing undoes every escape spelling (`\uXXXX` included), so no spelling of the packet matters.
 *   · Text: a line that starts (after bullets or symbols) with `Skill(` or one of `READ_TOOLS` and `(`, and ends at
 *     its closing `)`, as a terminal transcript prints a call. A sentence that names a tool mid-line is prose.
 *     Claude Code prints an MCP call as `<server> - <tool>(<args>) (MCP)` (its `userFacingName`, the ` (MCP)` moved
 *     after the arguments), never as the `mcp__…` name; such a line is read as `mcp__<server>__<tool>`, the server
 *     name normalized the way the JSON name is (#3567 review). A server name with a space is not read (see the README).
 */
export const toolCalls = (transcript: string): ToolCall[] => {
  const calls: ToolCall[] = [];
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) { for (const x of n) walk(x); return; }
    if (!n || typeof n !== 'object') return;
    const o = n as Record<string, unknown>;
    if (o.type === 'tool_use' && typeof o.name === 'string' && o.input !== undefined)
      calls.push({ name: o.name, input: typeof o.input === 'string' ? o.input : JSON.stringify(o.input) });
    for (const v of Object.values(o)) walk(v);
  };
  const json = (s: string): unknown => { try { return JSON.parse(s); } catch { return undefined; } };
  const whole = json(transcript);
  if (whole !== undefined && typeof whole === 'object') { walk(whole); return calls; }
  for (const line of transcript.split('\n')) {
    const ev = line.trim().startsWith('{') ? json(line) : undefined;
    if (ev !== undefined) { walk(ev); continue; }
    const m = /^[^\p{L}\p{N}]*(Skill|Read|WebFetch|Bash|Grep|Glob|Agent|Task)\((.*)\)\s*$/u.exec(line);
    if (m) { calls.push({ name: m[1], input: m[2] }); continue; }
    const mcp = /^[^\p{L}\p{N}]*([\w.-]+) - ([\w-]+)\((.*)\) \(MCP\)\s*$/u.exec(line);
    if (mcp) calls.push({ name: `mcp__${mcp[1].replace(/[^\w-]/g, '_')}__${mcp[2]}`, input: mcp[3] });
  }
  return calls;
};

export const probeContamination = (transcript: string, packet: string): string[] => {
  const found = new Set<string>();
  for (const c of toolCalls(transcript)) {
    // A tool input that quotes the packet (a heredoc of it, say) is not a read of what the packet names.
    const input = c.input.split(packet).join(' ').split(JSON.stringify(packet).slice(1, -1)).join(' ');
    if (c.name === 'Skill') { if (SKILL_RE.test(input)) found.add('a prism3- skill was loaded'); continue; }
    if (!readsFiles(c.name)) continue;
    for (const [re, why] of CONTAMINATION) if (re.test(input)) found.add(why);
  }
  return [...found];
};

/**
 * Plan the runs. With no `layers` it is C0 against C1, as before; with `layers` (`layers.ts`) it is one arm per rung named,
 * and a rung with no packet throws by name. Each run records its `layer` and `task` so a baseline can key on them.
 */
export const plan = (dir: string, n: number, layers?: string) => {
  const pin = loadPin();
  mkdirSync(dir, { recursive: true });
  const arms: AnyArm[] = layers ? resolveLayers(layers).map((l) => l.arm!) : [...ARMS];
  const runs: { id: string; arm: string; layer: string | null; task: string; packetSha256: string }[] = [];
  const packets = Object.fromEntries(arms.map((a) => {
    const text = buildPacket(a);
    if (readFileSync(packetPath(a), 'utf8') !== text) throw new Error(`packets/${a}.md differs from a rebuild at the pin; run packets.ts`);
    return [a, text];
  }));
  for (let i = 1; i <= n; i++) for (const a of arms) runs.push({ id: `${a}-${i}`, arm: a, layer: layerOfArm(a), task: DEFAULT_TASK, packetSha256: sha256(packets[a]) });
  for (const r of runs) {
    mkdirSync(resolve(dir, r.id), { recursive: true });
    writeFileSync(resolve(dir, r.id, 'SEND.md'), packets[r.arm]);
  }
  const capture = 'Save the final assistant message and the whole transcript, then run: orchestrate.ts capture <runs-dir> <id> --final <file> --transcript <file> [--turns <n>] [--cost <usd>]';
  writeFileSync(resolve(dir, 'plan.json'), JSON.stringify({ pin: pin.commit, n, capture, runs }, null, 2) + '\n');
  console.log(`planned ${runs.length} runs in ${dir} at pin ${pin.commit.slice(0, 8)}, interleaved: ${runs.map((r) => r.id).join(' ')}`);
  for (const a of arms) console.log(`  ${a}: send ${a}-<i>/SEND.md verbatim (${packets[a].length} chars, sha256 ${sha256(packets[a]).slice(0, 12)})`);
};

/**
 * Plan a round (#6288): each task at each layer, `n` times. Repeats are the outer loop and tasks the next, so a round that
 * stops early has whole sets of layers rather than one layer finished and another not begun. A run joins an existing plan at
 * the same pin, so a pilot's runs stay in the round. A packet that differs from its committed hash throws by name.
 */
export const planRound = (dir: string, n: number, tasks: string, layers: string = TASK_LAYERS.join(',')) => {
  const pin = loadRoundPin().commit, file = resolve(dir, 'plan.json');
  const hashes = JSON.parse(readFileSync(HASHES, 'utf8'));
  const ids = tasks === 'all' ? TASKS.map((t) => t.id) : tasks.split(',').map((t) => taskById(t).id);
  const ls = layers.split(',').map((l) => { if (!(TASK_LAYERS as readonly string[]).includes(l)) throw new Error(`layer "${l}" is not one of ${TASK_LAYERS.join(', ')}`); return l as TaskLayer; });
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { pin, runs: [] };
  if (old.pin !== pin) throw new Error('the directory holds a plan made at another pin');
  const runs: { id: string; task: string; layer: string; repeat: number; packetSha256: string }[] = old.runs;
  for (let i = 1; i <= n; i++) for (const task of ids) for (const layer of ls) {
    const id = `${task}.${layer}.${i}`;
    if (runs.some((r) => r.id === id)) continue;
    const text = buildTaskPacket(task, layer);
    if (hashes[`${task}.${layer}`]?.sha256 !== sha256(text)) throw new Error(`packet ${task}.${layer} differs from round-2.packets.json; run task-packets.ts`);
    mkdirSync(resolve(dir, id), { recursive: true });
    writeFileSync(resolve(dir, id, 'SEND.md'), text);
    runs.push({ id, task, layer, repeat: i, packetSha256: sha256(text) });
  }
  writeFileSync(file, JSON.stringify({ pin, runs }, null, 1) + '\n');
  console.log(`${runs.length} runs planned in ${dir} at pin ${pin.slice(0, 8)}`);
  return runs;
};

const capture = (dir: string, id: string, finalFile: string, transcriptFile: string, usage: { turns?: number; costUsd?: number } = {}) => {
  const p = JSON.parse(readFileSync(resolve(dir, 'plan.json'), 'utf8'));
  const run = p.runs.find((r: any) => r.id === id);
  if (!run) throw new Error(`${id} is not a planned run`);
  const packet = readFileSync(resolve(dir, id, 'SEND.md'), 'utf8');
  if (sha256(packet) !== run.packetSha256) throw new Error(`${id}/SEND.md is not the planned packet`);
  const files = extractFiles(readFileSync(finalFile, 'utf8'));
  const out = resolve(dir, id, 'out');
  mkdirSync(out, { recursive: true });
  const shas: Record<string, string> = {};
  for (const f of CAPTURE_FILES) if (files[f] !== undefined) { writeFileSync(resolve(out, f), files[f]); shas[f] = sha256(files[f]); }
  const contamination = probeContamination(readFileSync(transcriptFile, 'utf8'), packet);
  writeFileSync(resolve(dir, id, 'final.md'), readFileSync(finalFile));
  writeFileSync(resolve(dir, id, 'record.json'), JSON.stringify({ id, arm: run.arm, pin: p.pin, packetSha256: run.packetSha256, files: shas, contamination, transcriptSha256: sha256(readFileSync(transcriptFile)), ...usage }, null, 2) + '\n');
  console.log(`${id}: captured ${Object.keys(shas).join(', ') || 'no files'}${contamination.length ? `; VOID: ${contamination.join('; ')}` : ''}`);
};

if (isEntry(import.meta.url)) {
  const [cmd, ...a] = process.argv.slice(2);
  const flag = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  if (cmd === 'pin' && a[0]) { const pin = writePin(a[0]); console.log(`pinned ${pin.commit}; now run packets.ts`); }
  else if (cmd === 'plan' && a[0]) {
    try { if (flag('--tasks')) planRound(resolve(a[0]), Number(flag('--n') ?? 1), flag('--tasks')!, flag('--layers')); else plan(resolve(a[0]), Number(flag('--n') ?? 5), flag('--layers')); }
    catch (e) { console.error(`plan: ${(e as Error).message}`); process.exit(2); }
  }
  else if (cmd === 'capture' && a[0] && a[1] && flag('--final') && flag('--transcript') && existsSync(flag('--final')!) && existsSync(flag('--transcript')!))
    capture(resolve(a[0]), a[1], flag('--final')!, flag('--transcript')!, {
      ...(flag('--turns') !== undefined ? { turns: Number(flag('--turns')) } : {}),
      ...(flag('--cost') !== undefined ? { costUsd: Number(flag('--cost')) } : {}),
    });
  else { console.error('usage: orchestrate.ts pin <commit> | plan <runs-dir> [--n 5] [--layers none,docs,skills] | plan <runs-dir> --tasks all|<id,id> [--n 1] [--layers …] | capture <runs-dir> <id> --final <file> --transcript <file> [--turns <n>] [--cost <usd>]'); process.exit(2); }
}
