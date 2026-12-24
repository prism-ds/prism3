/**
 * Prism3 engine — MCP conformance + journey suite, driven over the REAL stdio transport.
 *
 * `test.ts` already exercises `handleRpc` / `callTool` in-process, which is the right place for
 * dispatch logic. It cannot reach the thing a client actually meets: **the transport**. Everything
 * between "a client wrote bytes to a pipe" and "handleRpc saw an object" — newline framing, a message
 * split across chunks, several messages arriving in one chunk, a notification that must produce no
 * reply, a parse error that must not kill the process — was untested. That layer is exactly where an
 * integration bug hides, because every unit test passes while the server is unreachable.
 *
 * So this suite spawns `mcp.ts` as a subprocess and talks to it the way a client does. Three parts:
 *
 *   1. TRANSPORT   — framing and robustness of the stdio loop.
 *   2. CONFORMANCE — the 2026-07-28 requirements, plus the 2024-11-05 surface kept for older clients.
 *   3. JOURNEY     — the end-to-end an agent actually performs: discover the controls, generate from a
 *                    brief, verify, then score its own consumption. Each step consumes the PREVIOUS
 *                    step's output rather than a fixture, so the suite fails if the tools stop
 *                    composing — which no per-tool assertion can catch.
 *
 * Run: `npx tsx packages/engine/mcp-test.ts`   (exits non-zero on any failure)
 */
import { spawn, spawnSync, ChildProcessWithoutNullStreams } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { cssFontName, webFontName } from './font-name';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { HANDSHAKE_PROBES, MCP_SERVERS } from './mcp-handshake-probes';
import { refLegacyTheme } from './ref-legacy-fixture';

const HERE = dirname(fileURLToPath(import.meta.url));
const V = 'io.modelcontextprotocol/protocolVersion';
const SERVER_INFO_KEY = 'io.modelcontextprotocol/serverInfo';

let pass = 0; const fails: string[] = [];
const ok = (cond: boolean, msg: string): void => { if (cond) pass++; else fails.push(msg); };

type Rpc = { jsonrpc: '2.0'; id: number | string | null; result?: any; error?: { code: number; message: string; data?: unknown } };

/** A live server over stdio. `writeRaw` exists so the transport tests can send bytes that are NOT a
 *  well-formed single line — the whole point of testing this layer. */
class Server {
  proc: ChildProcessWithoutNullStreams;
  private buf = '';
  private seen: Rpc[] = [];
  private stderr = '';
  constructor() {
    this.proc = spawn('npx', ['tsx', resolve(HERE, 'mcp.ts')], { cwd: resolve(HERE, '../..') }) as ChildProcessWithoutNullStreams;
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (d: string) => {
      this.buf += d;
      let nl: number;
      while ((nl = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, nl).trim();
        this.buf = this.buf.slice(nl + 1);
        if (line) this.seen.push(JSON.parse(line));
      }
    });
    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', (d: string) => { this.stderr += d; });
  }
  writeRaw(s: string): void { this.proc.stdin.write(s); }
  send(method: string, params?: unknown, id: number | string = Math.floor(Math.random() * 1e9)): number | string {
    this.writeRaw(JSON.stringify({ jsonrpc: '2.0', id, method, ...(params !== undefined ? { params } : {}) }) + '\n');
    return id;
  }
  /** Await the reply to one id. Rejects on timeout so a hung server fails loudly instead of silently. */
  async reply(id: number | string, ms = 30_000): Promise<Rpc> {
    const deadline = Date.now() + ms;
    for (;;) {
      const hit = this.seen.find((m) => m.id === id);
      if (hit) return hit;
      if (Date.now() > deadline) throw new Error(`timed out waiting for a reply to id ${id}`);
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  async call(name: string, args?: unknown): Promise<any> {
    const id = this.send('tools/call', { name, ...(args !== undefined ? { arguments: args } : {}) });
    const res = await this.reply(id);
    if (res.error) throw new Error(`tools/call ${name} → RPC error ${res.error.code}: ${res.error.message}`);
    return res.result;
  }
  /** The JSON payload a tool result carries in its text block. */
  async callJson(name: string, args?: unknown): Promise<any> {
    const r = await this.call(name, args);
    return { payload: JSON.parse(r.content[0].text), isError: r.isError === true, raw: r };
  }
  seenCount(): number { return this.seen.length; }
  /** The replies carrying `id: null`, which answer a line no request id could be read from. */
  repliesWithoutId(): Rpc[] { return this.seen.filter((m) => m.id === null); }
  stderrText(): string { return this.stderr; }
  alive(): boolean { return this.proc.exitCode === null && !this.proc.killed; }
  stop(): void { this.proc.kill(); }
}

const server = new Server();
// tsx has to compile before the server answers; the first reply awaits with a generous timeout.
await new Promise((r) => setTimeout(r, 3000));

// ---------------------------------------------------------------- 1. TRANSPORT
{
  // A message split ACROSS writes must still be assembled. This is the failure mode that never shows
  // up locally (where a small message arrives in one chunk) and always shows up under load.
  const before = server.seenCount();
  const msg = JSON.stringify({ jsonrpc: '2.0', id: 'split', method: 'server/discover' }) + '\n';
  server.writeRaw(msg.slice(0, 12));
  await new Promise((r) => setTimeout(r, 120));
  ok(server.seenCount() === before, 'transport: a partial message produces no reply until its newline arrives');
  server.writeRaw(msg.slice(12));
  const split = await server.reply('split');
  ok(split.result?.serverInfo?.name === 'prism3-engine', 'transport: a message split across two writes is reassembled');

  // Several messages in ONE write must all be dispatched, in order.
  server.writeRaw(
    JSON.stringify({ jsonrpc: '2.0', id: 'b1', method: 'ping' }) + '\n' +
    JSON.stringify({ jsonrpc: '2.0', id: 'b2', method: 'ping' }) + '\n');
  const [b1, b2] = [await server.reply('b1'), await server.reply('b2')];
  ok(!!b1.result && !!b2.result, 'transport: two messages in a single write both get replies');

  // Blank lines are skipped, not treated as a parse error.
  server.writeRaw('\n\n');
  await new Promise((r) => setTimeout(r, 120));

  // A parse error is REPORTED and the server keeps serving. A transport that dies on one bad line
  // takes the whole session with it.
  const beforeBad = server.seenCount();
  server.writeRaw('{ this is not json }\n');
  await new Promise((r) => setTimeout(r, 250));
  ok(server.seenCount() > beforeBad, 'transport: malformed JSON produces a parse-error response');
  const stillUp = await server.reply(server.send('server/discover'));
  ok(!!stillUp.result && server.alive(), 'transport: the server survives a malformed message and keeps answering');

  // JSON that is not an object is answered too, and the server keeps serving. A server of its own, so a stop is named
  // here and the rest of the suite still runs. Mutation: drop the object check in `mcp.ts`'s stdin loop → `transport: null`.
  const lines = new Server();
  await lines.reply(lines.send('ping'));
  for (const line of ['null', '7', '"text"', 'true', '[]', '[null]']) {
    const n = lines.repliesWithoutId().length;
    if (lines.alive()) lines.writeRaw(line + '\n');
    for (let i = 0; i < 80 && lines.alive() && lines.repliesWithoutId().length === n; i++) await new Promise((r) => setTimeout(r, 25));
    const codes = lines.repliesWithoutId().slice(n).map((g) => g.error?.code);
    ok(lines.alive() && JSON.stringify(codes) === '[-32600]', `transport: ${line} on a line is answered once with -32600 and the server stays up (${JSON.stringify(codes)}, alive ${lines.alive()})`);
  }
  if (lines.alive()) ok(!!(await lines.reply(lines.send('ping'))).result, 'transport: and it still answers a request after them');
  lines.stop();

  // A notification gets NO reply — the one case where silence is correct.
  const beforeNote = server.seenCount();
  server.writeRaw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  await new Promise((r) => setTimeout(r, 250));
  ok(server.seenCount() === beforeNote, 'transport: a notification produces no response at all');

  ok(/protocols .*2026-07-28/.test(server.stderrText()), 'transport: the banner goes to stderr (stdout is the protocol channel) and names the protocols');
}

// ------------------------------------------------------------- 2. CONFORMANCE
{
  /** A method's result, or `{}` when the call errored — with the error recorded as a failure.
   *
   *  Without this, a REMOVED method threw on the first property read and took the rest of the suite
   *  with it (found by mutation-testing this file: deleting `server/discover` produced a TypeError
   *  rather than a readable assertion). A suite that dies on the first defect reports one problem per
   *  run; the point of a suite is to report all of them. */
  const resultOf = async (method: string, params?: unknown): Promise<any> => {
    const res = await server.reply(server.send(method, params));
    if (res.error) { fails.push(`conformance: ${method} → unexpected RPC error ${res.error.code}: ${res.error.message}`); return {}; }
    return res.result ?? {};
  };

  const disco = await resultOf('server/discover');
  ok(Array.isArray(disco?.protocolVersions) && disco.protocolVersions.includes('2026-07-28'),
    'conformance: server/discover advertises 2026-07-28 (a MUST in that revision)');
  ok(disco?.serverInfo?.name === 'prism3-engine' && !!disco?.capabilities?.tools,
    'conformance: server/discover carries identity + capabilities');

  // resultType + the _meta server identity on EVERY result, not a sample.
  for (const m of ['server/discover', 'tools/list', 'ping', 'initialize']) {
    const r = await resultOf(m);
    ok(r?.resultType === 'complete', `conformance: ${m} → resultType 'complete'`);
    ok(r?._meta?.[SERVER_INFO_KEY]?.name === 'prism3-engine', `conformance: ${m} → _meta identifies the server`);
  }

  const list = await resultOf('tools/list');
  ok(list.ttlMs > 0 && (list.cacheScope === 'public' || list.cacheScope === 'private'),
    'conformance: tools/list carries the required ttlMs + cacheScope');
  const names = (list.tools ?? []).map((t: any) => t.name);
  const again = ((await resultOf('tools/list')).tools ?? []).map((t: any) => t.name);
  ok(JSON.stringify(names) === JSON.stringify(again), 'conformance: tools/list order is deterministic across calls');
  ok((list.tools ?? []).length > 0 && list.tools.every((t: any) => typeof t.name === 'string' && t.inputSchema && typeof t.inputSchema === 'object'),
    'conformance: every tool has a name and a non-null object inputSchema');
  ok((list.tools ?? []).every((t: any) => /^[A-Za-z0-9_.-]{1,128}$/.test(t.name)),
    'conformance: every tool name matches the allowed character set and length');
  ok((list.tools ?? []).every((t: any) => t.title && t.annotations), 'conformance: every tool carries a title + annotations');
  // The size ceiling that keeps discovery affordable — the schema must be inlined once, not per tool.
  // 60,000 is our own ceiling, not raised (#1368). Since #1760 it fails 5,000 chars BEFORE that wall,
  // and the inline schema carries no prose for an optional field (#6203), so a setting's description
  // never counts here. Kept in lockstep with test.ts, which also holds the per-summary cap. At 54,509 and 491
  // under the alarm (2026-11-21) the owner chose to scale again rather than move it: the inline copy now drops
  // the descriptions beneath every optional field (54,897 → 41,731), and test.ts holds where prose stays.
  const listChars = JSON.stringify(list.tools ?? []).length;
  ok(listChars <= 55_000, `conformance: tools/list keeps 5,000 chars of headroom under its 60,000 ceiling (${listChars.toLocaleString()} chars; fails above 55,000)`);

  // Per-request version negotiation, which is how a stateless server learns the version at all.
  const good = await server.reply(server.send('tools/list', { _meta: { [V]: '2026-07-28' } }));
  ok(good.result?.tools?.length > 0, 'conformance: a request carrying a supported protocolVersion is served');
  const bad = await server.reply(server.send('tools/list', { _meta: { [V]: '1999-01-01' } }));
  ok(bad.error?.code === -32022, 'conformance: an unsupported protocolVersion → -32022 (the reserved MCP range)');
  ok(Array.isArray((bad.error?.data as any)?.supported), 'conformance: the version error names what IS supported, so a client can renegotiate');
  const none = await server.reply(server.send('tools/list'));
  ok(none.result?.tools?.length > 0, 'conformance: a request with no version is still served (older clients never send one)');

  // Error taxonomy: an unknown METHOD and an unknown TOOL are both protocol errors; a tool that RAN
  // and failed is an isError result. Conflating the last two is the common mistake.
  ok((await server.reply(server.send('no/such/method'))).error?.code === -32601, 'conformance: unknown method → -32601');
  ok((await server.reply(server.send('tools/call', { name: 'ghost' }))).error?.code === -32602, 'conformance: unknown tool → -32602 protocol error');
  const ranAndFailed = await server.callJson('validate_brand', { id: 'nope' });
  ok(ranAndFailed.raw.isError !== true && ranAndFailed.payload.valid === false,
    'conformance: a tool that ran and found a problem reports it in the RESULT, not as an RPC error');
  const toolErr = await server.call('theme_brand', { brand: { id: 'bad' } });
  ok(toolErr.isError === true, 'conformance: a tool that could not do its job returns isError so the model can self-correct');

  // Dual support: the older handshake still works and echoes a version we still speak. #1867: Claude
  // Code asks for 2025-11-25, and answering 2026-07-28 (a revision with no handshake) made it refuse to
  // connect. The probes are shared with every other MCP server's suite (`mcp-handshake-probes.ts`).
  for (const p of HANDSHAKE_PROBES) {
    const init = await resultOf('initialize', { protocolVersion: p.asked, capabilities: {}, clientInfo: { name: 'probe', version: '1' } });
    ok(init?.protocolVersion === p.answer,
      `#1867 conformance: initialize asking for ${p.asked} answers ${p.answer} over stdio, ${p.why} (got ${init?.protocolVersion})`);
  }

  // structuredContent must AGREE with the text block, or a client reading one sees different data
  // from a client reading the other.
  const vb = await server.call('validate_brand', { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } });
  ok(vb.structuredContent !== undefined && JSON.stringify(vb.structuredContent) === JSON.stringify(JSON.parse(vb.content[0].text)),
    'conformance: structuredContent and the text block carry identical data');
}

// ---------------------------------------------------- #5170: orientation on connect
// A client that connects is told which call to make first. The oracle is the served surface itself: every tool name
// and skill URI the instructions point at must be one `tools/list` and `skills/list` really serve, and the prompts
// capability must agree with the method (declared exactly when `prompts/list` answers), on both handshakes.
{
  const disco = (await server.reply(server.send('server/discover'))).result;
  const init = (await server.reply(server.send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'orient-probe', version: '1' } }))).result;
  const listedPrompts = (await server.reply(server.send('prompts/list')));
  const answers = !listedPrompts.error;
  for (const [label, r] of [['server/discover', disco], ['initialize', init]] as const)
    ok(!!r?.capabilities?.prompts === answers && answers,
      `#5170 handshake agreement: ${label} declares the prompts capability exactly when prompts/list answers (declared ${!!r?.capabilities?.prompts}, answers ${answers})`);
  ok(typeof disco?.instructions === 'string' && disco.instructions.length > 0 && disco.instructions === init?.instructions,
    '#5170: server/discover and initialize carry the same non-empty instructions');
  const toolNames: string[] = ((await server.reply(server.send('tools/list'))).result?.tools ?? []).map((t: any) => t.name);
  const skillUris: string[] = ((await server.reply(server.send('skills/list'))).result?.skills ?? []).map((e: any) => e.uri);
  const named = [...String(disco?.instructions ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  ok(named.length >= 3, `#5170: the instructions name a first call, a second call and a skill (found ${named.join(', ')})`);
  for (const n of named) ok(n.startsWith('skill://') ? skillUris.includes(n) : toolNames.includes(n),
    `#5170: the instructions name ${n}, which the server must serve (tools/list or skills/list)`);
  // #6007: building UI comes first, since an agent handed a brand has nothing to author, and an agent holding a BrandInput is
  // sent to theme_brand, not only to the design.md tool. The order is typed here.
  // BY-NAME MUTATION: restore the old sentence in `INSTRUCTIONS` (mcp.ts) → this arm fails.
  ok(named.join(',') === 'skill://prism3-build-ui/SKILL.md,list_components,get_component,get_tokens,score_consumption,list_levers,theme_brand,theme_from_brief',
    `#6007: the instructions give building UI first (the skill, the components, the tokens, the check), then authoring a brand (got ${named.join(', ')})`);
  const pl = listedPrompts.result;
  ok(pl?.resultType === 'complete' && pl.ttlMs > 0 && pl.cacheScope && pl.prompts?.length === 1 && pl.prompts[0].name === 'start-here',
    '#5170: prompts/list is a complete result with ttlMs + cacheScope and the one start-here prompt');
  const pg = (await server.reply(server.send('prompts/get', { name: 'start-here' }))).result;
  ok(pg?.messages?.[0]?.content?.text === disco?.instructions,
    '#5170: prompts/get start-here returns the same text as the instructions');
  const bad = await server.reply(server.send('prompts/get', { name: 'nope' }));
  ok(bad.error?.code === -32602, '#5170: prompts/get of an unknown prompt is -32602');
}

// ---------------------------------------------------- #4156: llms.txt's example calls run as written
// `docs/public/llms.txt` is the agent entry point, and its "Use the MCP server" block gives one minimal call per
// tool. EXPECTED is that block, read from the file as text; ACTUAL is each call's result from a server started the
// way the block says. Run in a scratch directory, so `export_theme`'s "./tokens" writes there and not into the repo.
// Represented, not counted (docs/34 shape 13): every tool `tools/list` advertises has an example.
// BY-NAME MUTATIONS: break the brand in one example (`"neutral": {"hue": "cool"}`) → the runs-as-written arm names
// that line; delete the export_theme line → the every-tool arm names export_theme; write `"include": ["tokens"]` in the
// prose under the block → the include arm names the missing notes.
{
  const llms = readFileSync(resolve(HERE, '../../docs/public/llms.txt'), 'utf8');
  const section = llms.split(/\n## /).find((s) => s.startsWith('Use the MCP server')) ?? '';
  const fenced = /```jsonl\n([\s\S]*?)```/.exec(section)?.[1] ?? '';
  const lines = fenced.split('\n').filter((l) => l.trim());
  const examples = lines.map((l) => { try { return JSON.parse(l) as { name: string; arguments: unknown }; } catch { return { name: `(unparsed) ${l.slice(0, 60)}`, arguments: undefined }; } });
  ok(/npx --yes tsx@4 packages\/engine\/mcp\.ts/.test(section) && lines.length > 0,
    `#4156: llms.txt says how to start the MCP server and gives example calls (${lines.length} example lines)`);
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'p3-llms-'));
  const proc = spawn(resolve(HERE, '../../node_modules/.bin/tsx'), [resolve(HERE, 'mcp.ts')], { cwd: scratch });
  let out = ''; const got = new Map<number, Rpc>();
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (d: string) => {
    out += d; let nl: number;
    while ((nl = out.indexOf('\n')) >= 0) { const line = out.slice(0, nl).trim(); out = out.slice(nl + 1); if (line) { const m = JSON.parse(line) as Rpc; got.set(Number(m.id), m); } }
  });
  examples.forEach((ex, i) => proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i + 1, method: 'tools/call', params: ex }) + '\n'));
  proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 0, method: 'tools/list' }) + '\n');
  // The prose under the block promises the decisions log AND the token tree from the `include` it names; that sentence
  // is run too, with the theme_brand example's brand (#4335 review: `include` replaces the default, it does not add).
  const prose = section.slice(section.indexOf('```', section.indexOf('```jsonl') + 3) + 3);
  const proseInclude = (() => { try { return JSON.parse(/"include":\s*(\[[^\]]*\])/.exec(prose)?.[1] ?? 'null') as unknown; } catch { return null; } })();
  const themeEx = examples.find((ex) => ex.name === 'theme_brand');
  const PROSE_ID = 9999;
  if (themeEx && Array.isArray(proseInclude)) {
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: PROSE_ID, method: 'tools/call',
      params: { name: 'theme_brand', arguments: { ...(themeEx.arguments as object), include: proseInclude } } }) + '\n');
  }
  const want = examples.length + 1 + (themeEx && Array.isArray(proseInclude) ? 1 : 0);
  const deadline = Date.now() + 60_000;
  while (got.size < want && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
  proc.kill();
  const broken = examples.map((ex, i) => [ex, got.get(i + 1)] as const)
    .filter(([, r]) => !r || r.error || r.result?.isError === true)
    .map(([ex, r]) => `${ex.name}: ${!r ? 'no reply' : r.error ? `RPC ${r.error.code} ${r.error.message}` : String(r.result?.content?.[0]?.text ?? '').replace(/\s+/g, ' ').slice(0, 200)}`);
  ok(examples.length > 0 && broken.length === 0, `#4156: every llms.txt example call runs as written (${examples.length - broken.length} of ${examples.length}; failing: ${broken.join('; ') || 'none'})`);
  const advertised = ((got.get(0)?.result?.tools ?? []) as Array<{ name: string }>).map((t) => t.name);
  const unshown = advertised.filter((n) => !examples.some((ex) => ex.name === n));
  ok(advertised.length > 0 && unshown.length === 0, `#4156: llms.txt gives an example call for every tool tools/list advertises (${advertised.length} tools; no example: ${unshown.join(', ') || 'none'})`);
  ok(existsSync(join(scratch, 'tokens')), '#4156: the export_theme example wrote into the directory the server was started in');
  const proseKeys = (() => { try { return Object.keys(JSON.parse(String(got.get(PROSE_ID)?.result?.content?.[0]?.text ?? '{}'))); } catch { return []; } })();
  ok(/decisions log/.test(prose) && proseKeys.includes('notes') && proseKeys.includes('tokens'),
    `#4156: the include llms.txt names returns the decisions log and the token tree it promises (include ${JSON.stringify(proseInclude)} → ${proseKeys.join(', ') || 'no reply'})`);
  rmSync(scratch, { recursive: true, force: true });
}

// ---------------------------------------------- #2146: validate_brand reports the engine's own refusals
// The schema is not the whole contract: `brandTheme` refuses inputs the schema accepts, and `validate_brand`
// called them valid while `theme_brand` then refused them. EXPECTED is each refusal's owner-approved sentence,
// typed here literally. BY-NAME MUTATION: drop the whole build call from the `validate_brand` handler → every
// refusal arm below fails; the valid-brand and malformed-input arms do not.
{
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const bp = (await server.callJson('validate_brand', { ...B, layout: { breakpoints: [320, 768] } })).payload;
  ok(bp.valid === false && bp.errors.length === 1 && bp.errors[0] === 'The first breakpoint must be 0px. This brand starts at 320px.',
    `#2146 validate_brand reports the first-breakpoint refusal (#2132), not just the schema (got ${JSON.stringify(bp)})`);
  const vp = (await server.callJson('validate_brand', { ...B, typography: { responsive: { fluid: true, minViewport: 1280, maxViewport: 375 } } })).payload;
  ok(vp.valid === false && vp.errors.length === 1 && vp.errors[0] === 'The minimum viewport (1280px) must be smaller than the maximum viewport (375px).',
    `#2146 validate_brand reports the viewport-range refusal (#2068), not just the schema (got ${JSON.stringify(vp)})`);
  // #2137, owed by #2157 and #2158 (whichever merged second): the empty breakpoints list. Since #3698 R2 the
  // schema carries `minItems: 2`, so the schema refuses it (and one floor) before `brandTheme` runs, in the
  // validator's own words. EXPECTED typed here literally. BY-NAME MUTATION: drop `minItems` from the schema →
  // both arms fail (the empty list falls through to `brandTheme`'s sentence, and one floor validates).
  const empty = (await server.callJson('validate_brand', { ...B, layout: { breakpoints: [] } })).payload;
  ok(empty.valid === false && empty.errors.length === 1 && empty.errors[0] === 'layout.breakpoints has 0 item(s); it takes at least 2',
    `#2137 / #3698 R2 validate_brand refuses an empty breakpoints list (got ${JSON.stringify(empty)})`);
  const one = (await server.callJson('validate_brand', { ...B, layout: { breakpoints: [0] } })).payload;
  ok(one.valid === false && one.errors.length === 1 && one.errors[0] === 'layout.breakpoints has 1 item(s); it takes at least 2',
    `#3698 R2 validate_brand refuses a single breakpoint (got ${JSON.stringify(one)})`);
  // #2159: refusals that fire only in `buildTree`, once the modes resolve, after `brandTheme` has accepted the
  // brand. `validate_brand` runs the same build path `theme_brand` does, so they are reported in the engine's
  // own words. EXPECTED is each message typed here literally. BY-NAME MUTATION: drop `buildTree(…)` from the
  // handler (back to `brandTheme` alone) → these two arms fail; the brandTheme arms above do not.
  const step = (await server.callJson('validate_brand', { ...B, overrides: { light: { 'foreground.brand': { palette: 'neutral', step: '999' } } } })).payload;
  ok(step.valid === false && step.errors.length === 1 && step.errors[0] === "overrides[light]: unknown step '999' in palette 'neutral' (role 'foreground.brand')",
    `#2159 validate_brand reports an override naming an unknown step, a refusal only buildTree reaches (got ${JSON.stringify(step)})`);
  const pal = (await server.callJson('validate_brand', { ...B, overrides: { light: { 'foreground.brand': { palette: 'nope', step: '500' } } } })).payload;
  ok(pal.valid === false && pal.errors.length === 1 && pal.errors[0] === "overrides[light]: unknown palette 'nope' (role 'foreground.brand')",
    `#2159 validate_brand reports an override naming an unknown palette, a refusal only buildTree reaches (got ${JSON.stringify(pal)})`);
  // #2198: more than seven breakpoints. The schema says so since #6024, as it does for fewer than two.
  const eight = (await server.callJson('validate_brand', { ...B, layout: { breakpoints: [0, 360, 480, 768, 1024, 1440, 1920, 2560] } })).payload;
  ok(eight.valid === false && eight.errors.length === 1 && eight.errors[0] === 'layout.breakpoints has 8 item(s); it takes at most 7',
    `#2198 validate_brand reports the more-than-seven refusal (got ${JSON.stringify(eight)})`);
  // …and so does a generating tool, through #2200's guarded build (isError, the sentence in `errors`).
  const eightTheme = await server.reply(server.send('tools/call', { name: 'theme_brand', arguments: { brand: { ...B, layout: { breakpoints: [0, 360, 480, 768, 1024, 1440, 1920, 2560] } } } }));
  const eightPayload = eightTheme.result ? JSON.parse(eightTheme.result.content[0].text) : null;
  ok(!eightTheme.error && eightTheme.result?.isError === true && eightPayload?.errors?.[0] === 'layout.breakpoints has 8 item(s); it takes at most 7',
    `#2198 theme_brand refuses an eighth breakpoint as an isError result carrying the sentence (got ${eightTheme.error ? 'RPC error ' + eightTheme.error.code : JSON.stringify(eightPayload)})`);
  const good = (await server.callJson('validate_brand', B)).payload;
  ok(good.valid === true && good.errors.length === 0, `#2146 a brand the engine builds is still valid, with no errors (got ${JSON.stringify(good)})`);
  // A schema-invalid input is NOT handed to brandTheme: it would fail there with a TypeError rather than a
  // reason. So its errors are the schema's alone, and none reads like a crash.
  const bad = (await server.callJson('validate_brand', { id: 'nope' })).payload;
  ok(bad.valid === false && bad.errors.length > 0 && !bad.errors.some((e: string) => /TypeError|Cannot read|is not a function|undefined/.test(e)),
    `#2146 a schema-invalid input reports schema errors only, never a brandTheme crash (got ${JSON.stringify(bad.errors).slice(0, 200)})`);
}

// ---------------------------------------- #2146 item 2: the breakpoint prose says the first is always 0
// Owner-approved wording (Q26 a), read over the wire an agent uses: the lever description in `list_levers`,
// and the schema description `list_levers describe` returns. BY-NAME MUTATIONS: restore either old sentence
// → its arm fails.
{
  const levers = JSON.stringify((await server.callJson('list_levers')).payload.levers);
  ok(levers.includes('smallest first. The first is always 0px. Names follow') && !levers.includes('Studio keeps the first at 0px'),
    '#2146 the layout.breakpoints lever description says "The first is always 0px." (Q26 a)');
  const schemaBp = (await server.callJson('list_levers', { describe: ['layout'] })).payload.described?.properties?.layout?.properties?.breakpoints?.description ?? '';
  ok(schemaBp.includes('ascending. The first must be 0.'),
    `#2146 the schema's layout.breakpoints description says "The first must be 0." (Q26 a; got "${schemaBp}")`);
  // #2160: the schema stated the names as "Auto-named sm/md/lg/xl/2xl", true only up to five breakpoints. It
  // now carries the lever's approved naming sentence (#2070) word for word. Pinned to EACH OTHER, not to a
  // phrase, so an edit to either one alone fails here: the two are authored separately, and drifted once.
  // BY-NAME MUTATIONS: restore the schema's old "Auto-named …" text → this arm fails; edit the lever's
  // sentence alone → this arm fails.
  const leverNames = /Names follow the count:[^.]*\./.exec(levers)?.[0] ?? '';
  ok(leverNames.length > 40 && schemaBp.includes(leverNames),
    `#2160 the schema's breakpoints description carries the lever's naming sentence word for word (lever: "${leverNames}"; schema: "${schemaBp}")`);
}

// ------------------------------- #2162: a build-time refusal is an isError result, never a protocol error
// An override naming an unknown step passes `brandTheme` and is refused in `buildTree`, once the modes resolve.
// Every generating tool returned that as a -32603 protocol error, which a client may not hand to the model. It
// must be an `isError` result carrying the engine's sentence in `errors`, the shape `validate_brand` reports.
// Read off the RAW reply: `server.call` throws on an RPC error, which would crash this suite rather than fail
// an arm by name. EXPECTED is the engine's sentence, typed here literally. BY-NAME MUTATION: take `buildTree`
// back out of `buildBrand`'s try in mcp.ts → every arm below fails.
{
  const UNKNOWN_STEP = "overrides[light]: unknown step '999' in palette 'neutral' (role 'foreground.brand')";
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 }, overrides: { light: { 'foreground.brand': { palette: 'neutral', step: '999' } } } };
  const refusedAs = async (tool: string, args: unknown) => {
    const res = await server.reply(server.send('tools/call', { name: tool, arguments: args }));
    let payload: any = null;
    try { payload = res.result ? JSON.parse(res.result.content[0].text) : null; } catch { /* reported below */ }
    const okShape = !res.error && res.result?.isError === true && Array.isArray(payload?.errors) && payload.errors.length === 1 && payload.errors[0] === UNKNOWN_STEP;
    return { okShape, seen: res.error ? `RPC error ${res.error.code}: ${res.error.message}` : JSON.stringify(payload).slice(0, 200) };
  };
  const brief = ['---', 'id: refusal', 'primary: { l: 0.5, c: 0.15, h: 250 }', 'neutral: { hue: 250, chroma: 0.01 }',
    "overrides: { light: { foreground.brand: { palette: neutral, step: '999' } } }", '---', '', 'A brand with a bad override.'].join('\n');
  for (const [tool, args] of [
    ['theme_brand', { brand: B }],
    ['theme_from_brief', { brief }],
    ['export_theme', { brand: B, outDir: 'mcp-test-refusal-out' }],
    ['score_consumption', { brand: B, refs: ['color.text.primary'] }],
  ] as const) {
    const r = await refusedAs(tool, args);
    ok(r.okShape, `#2162 ${tool}: a build-time refusal comes back as an isError result carrying the engine's sentence, not a protocol error (got ${r.seen})`);
  }
}

// ------------------------------------------- #4122: every tool refuses an argument its schema does not declare
// All six tools declare `additionalProperties: false`, and `include` is an enum, but only `export_theme` checked either:
// a typo in `include` quietly shrank the answer. EXPECTED is typed here per tool, never read from the schemas. The one
// named exception is a call with no `brand` key to a tool that requires one (#4120), such as theme_brand's bare
// BrandInput; test.ts's #4120 block holds the missing-`brand` message. BY-NAME MUTATION: turn the
// shared argument check off in mcp.ts → every refusal arm below fails.
{
  const B = { id: 'args', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const brief = ['---', 'id: args', 'primary: { l: 0.5, c: 0.15, h: 250 }', 'neutral: { hue: 250, chroma: 0.01 }', '---'].join('\n');
  for (const [tool, args, named] of [
    ['theme_brand', { brand: B, include: ['tokenz'] }, 'tokenz'],
    ['theme_from_brief', { brief, include: ['aiMetaData'] }, 'aiMetaData'],
    ['theme_from_brief', { brief, brand: B }, 'brand'],
    ['list_levers', { foo: 1 }, 'foo'],
    ['score_consumption', { brand: B, refs: ['color.text.primary'], ref: ['x'] }, 'ref'],
    ['export_theme', { brand: B, outDir: 'packages/engine/.mcp-test-4122-out', bogus: true }, 'bogus'],
  ] as const) {
    const r = await server.callJson(tool, args);
    ok(r.isError === true && JSON.stringify(r.payload).includes(named),
      `#4122 ${tool} refuses the undeclared ${JSON.stringify(named)} by name instead of ignoring it (got ${JSON.stringify(r.payload).slice(0, 200)})`);
  }
  rmSync(resolve(HERE, '.mcp-test-4122-out'), { recursive: true, force: true });   // written only when the check is off
  const bare = await server.callJson('theme_brand', B);
  ok(!bare.isError, '#4122 theme_brand still accepts a bare BrandInput, the one named exception (#4120)');
  const none = await server.callJson('theme_brand', { brand: B, include: [] });
  ok(!none.isError && none.payload.omitted?.length === 3, '#4122 theme_brand still accepts an empty include');
  // A present `include` that is not an array (#4277 review): it fell through to the default sections with no error, and
  // export_theme threw `want.filter is not a function` (#4281). EXPECTED: an isError result naming the argument.
  // BY-NAME MUTATION: drop the array-type check from mcp.ts `argumentErrors` → each of these fails.
  for (const [tool, args] of [
    ['theme_brand', { brand: B, include: 'tokens' }],
    ['theme_brand', { brand: B, include: null }],
    ['theme_from_brief', { brief, include: 'aiMetadata' }],
    ['export_theme', { brand: B, outDir: 'packages/engine/.mcp-test-4122-out', include: 'tokenz' }],
  ] as const) {
    let seen: string;
    let refused = false;
    try {
      const r = await server.callJson(tool, args);
      seen = JSON.stringify(r.payload ?? r).slice(0, 200);
      refused = r.isError === true && seen.includes('include must be an array');
    } catch (err) { seen = `threw: ${(err as Error).message.slice(0, 160)}`; }
    ok(refused, `#4122 ${tool} refuses include ${JSON.stringify(args.include)} as not an array instead of answering with the default sections (got ${seen})`);
  }
  rmSync(resolve(HERE, '.mcp-test-4122-out'), { recursive: true, force: true });
}

// ---------------------------------- #4214: export_theme refuses a brand id Windows can't use as a file name
// The owner kept the published schema as it is and moved the refusal to where a file is written (2026-11-20). The
// MCP writes files too, so `export_theme` refuses `CON`, `nul` and `a?b` by name as an isError result, before any write;
// the schema still accepts them (validate_brand stays valid). EXPECTED: isError naming the file and why, no directory.
// BY-NAME MUTATION: drop the `windowsInvalidName` check from mcp.ts export_theme → each export arm fails.
{
  const B = { id: 'args', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const out = 'packages/engine/.mcp-test-4214-out';
  for (const id of ['CON', 'nul', 'a?b']) {
    rmSync(resolve(HERE, '.mcp-test-4214-out'), { recursive: true, force: true });
    const r = await server.callJson('export_theme', { brand: { ...B, id }, outDir: out, include: ['tokens'] });
    const seen = JSON.stringify(r.payload ?? r).slice(0, 240);
    ok(r.isError === true && String(r.payload?.error ?? '').includes(`'${id}.tokens.json' is not a file name Windows can write`)
      && String(r.payload?.error ?? '').endsWith('nothing was written.') && !existsSync(resolve(HERE, '.mcp-test-4214-out')),
      `#4214 export_theme refuses the id ${JSON.stringify(id)} by name, before writing anything (got ${seen})`);
    const v = await server.callJson('validate_brand', { brand: { ...B, id } });
    ok(v.isError !== true && v.payload?.valid === true, `#4214 validate_brand still accepts the id ${JSON.stringify(id)}: the schema is unchanged (got ${JSON.stringify(v.payload).slice(0, 200)})`);
  }
  rmSync(resolve(HERE, '.mcp-test-4214-out'), { recursive: true, force: true });
}

// ---------------------------------- #6100: the MCP fails every pair the CLI fails
// `theme_brand` counted a role's own pair alone, so a brand the CLI failed on a second surface or a second pair came back
// with every check passing, and `export_theme` said nothing. EXPECTED: the failed pair typed HERE for each kind, and the
// CLI's own count and lines, read off its printed output. The CLI keeps its own listing, so the two can disagree.
// BY-NAME MUTATION: in mcp.ts `contractsOf`, keep `pair === 'own'` alone → the second-tier and second-pair arms fail; drop
// `contracts` from export_theme's result → its arms fail.
{
  const D = { id: 't6100', primary: { l: 0.55, c: 0.2, h: 260 }, neutral: { hue: 260, chroma: 0.01 } };
  const rel = `packages/engine/.mcp-test-6100-out-${process.pid}`, abs = resolve(HERE, '..', '..', rel);
  type Failure = { role: string; mode: string; ratio: number; against: string; min: number };
  const cases: Array<{ what: string; brand: Record<string, unknown>; fails: Failure[] }> = [
    { what: 'a second surface', brand: { ...D, modeAnchors: { dark: { primary: 500 } } },
      fails: [{ role: 'interactive.primary.fill.rest', mode: 'dark', ratio: 2.77, against: 'background.tertiary', min: 3 }] },
    { what: 'a second pair', brand: { ...D, overrides: { light: { 'inverse.foreground.tertiary': { palette: 'neutral', step: '450' } } } },
      fails: [{ role: 'inverse.foreground.tertiary', mode: 'light', ratio: 3.59, against: 'inverse.text.primary', min: 4.5 }] },
    { what: "a role's own pair", brand: { ...D, overrides: { light: { 'disabled.fill': { palette: 'neutral', step: '500' }, 'disabled.on-fill': { palette: 'neutral', step: '600' } } } },
      fails: [{ role: 'disabled.on-fill', mode: 'light', ratio: 1.46, against: 'disabled.fill', min: 3 }] },
    { what: 'nothing', brand: D, fails: [] },
  ];
  try {
    for (const c of cases) {
      const brief = join(realpathSync(tmpdir()), `prism3-6100-${process.pid}.design.md`), cliOut = join(realpathSync(tmpdir()), `prism3-6100-${process.pid}-out`);
      writeFileSync(brief, `---\n${Object.entries(c.brand).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n`);
      const cli = spawnSync('npx', ['tsx', join(HERE, 'cli.ts'), brief, '--out', cliOut], { encoding: 'utf8' });
      rmSync(brief, { force: true }); rmSync(cliOut, { recursive: true, force: true });
      const [, cliPass, cliChecks] = /mode contracts: (\d+)\/(\d+) pass/.exec(cli.stdout) ?? [];
      ok(Number(cliChecks) > 900 && cli.status === (c.fails.length ? 1 : 0), `#6100 the CLI ${c.fails.length ? 'fails' : 'passes'} a brand short on ${c.what} (precondition; ${cliPass}/${cliChecks}, exit ${cli.status}${cliChecks ? '' : `, ${cli.stderr.slice(0, 200)}`})`);
      for (const [tool, args] of [['theme_brand', { brand: c.brand }], ['export_theme', { brand: c.brand, outDir: rel, include: ['aiMetadata'] }]] as const) {
        const r = await server.callJson(tool, args), got = r.payload?.contracts;
        ok(!r.isError && got?.checks === Number(cliChecks) && got?.pass === Number(cliPass), `#6100 ${tool} counts what the CLI counts for a brand short on ${c.what}: ${cliPass}/${cliChecks} (got ${got?.pass}/${got?.checks})`);
        ok(JSON.stringify(got?.failures) === JSON.stringify(c.fails), `#6100 ${tool} names the pair short on ${c.what} (got ${JSON.stringify(got?.failures)})`);
        for (const f of got?.failures ?? []) ok(cli.stderr.includes(`${f.mode}: ${f.role} is ${f.ratio}:1 against ${f.against}, below its ${f.min}:1 floor`), `#6100 ${tool}'s failure is the line the CLI prints (${f.mode} ${f.role}; CLI said ${cli.stderr.slice(0, 300)})`);
      }
    }
  } finally { rmSync(abs, { recursive: true, force: true }); }
}

// ---------------------------------- #2553: export_theme `consumer: true` writes the handoff set
// Q256 A, Q-B A (option name DRAFT). Default: the single-file tree beside the base + overlay set, as before. With
// `consumer: true`: base, overlays and media overlays only (no `<id>.tokens.json`, no unprefixed `tokens.json` or `ai-metadata.json`),
// and the sidecar names the base file as its companion. A non-boolean is refused by name.
// BY-NAME MUTATION: ignore `consumer` in mcp.ts export_theme → "consumer writes base + overlays" fails.
{
  const B = JSON.parse(readFileSync(resolve(HERE, 'schema/example-brands.json'), 'utf8')).harbor;   // a brand with more than one mode, so overlays exist
  const rel = 'packages/engine/.mcp-test-2553-out';
  const dir = resolve(HERE, '.mcp-test-2553-out');
  const names = (): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);
  rmSync(dir, { recursive: true, force: true });
  const d = await server.callJson('export_theme', { brand: B, outDir: rel, include: ['tokens', 'aiMetadata'] });
  const dn = names();
  ok(d.isError !== true && dn.includes(`${B.id}.tokens.json`) && dn.includes('tokens.json') && dn.includes(`${B.id}.base.tokens.json`),
    `#2553 export_theme without consumer still writes the single-file tree beside the base + overlay set (got ${dn.join(', ')})`);
  rmSync(dir, { recursive: true, force: true });
  const c = await server.callJson('export_theme', { brand: B, outDir: rel, include: ['tokens', 'aiMetadata'], consumer: true });
  const cn = names();
  const overlays = cn.filter((n) => n.endsWith('.overlay.tokens.json'));
  const side = existsSync(join(dir, `${B.id}.ai.json`)) ? JSON.parse(readFileSync(join(dir, `${B.id}.ai.json`), 'utf8')) : {};
  ok(c.isError !== true && cn.includes(`${B.id}.base.tokens.json`) && overlays.length > 0
    && !cn.includes(`${B.id}.tokens.json`) && !cn.includes('tokens.json') && !cn.includes('ai-metadata.json'),
    `#2553 consumer writes base + overlays, and no single-file tree or unprefixed copy (got ${cn.join(', ')})`);
  ok(String(side.note ?? '').includes(`companion to ${B.id}.base.tokens.json`),
    `#2553 consumer: the sidecar names the base file as its companion (got ${String(side.note ?? '').slice(0, 90)})`);
  rmSync(dir, { recursive: true, force: true });
  const bad = await server.callJson('export_theme', { brand: B, outDir: rel, consumer: 'false' });
  ok(bad.isError === true && String(bad.payload?.error ?? '').includes('consumer must be true or false') && names().length === 0,
    `#2553 a non-boolean consumer is refused by name before any write (got ${JSON.stringify(bad.payload).slice(0, 160)})`);
  rmSync(dir, { recursive: true, force: true });
  // #5790: export_theme writes the same DTCG set as every other route. The expected side is the committed emission the
  // CLI path wrote, listed off disk; Studio's and the plugin's downloads are held to the same files by
  // `test-export-settings.ts` and `test:export-parity`. The media names are typed here too, so losing one from the shared
  // list (and so from `out/` as well) still fails by name.
  // BY-NAME MUTATIONS: drop the `mediaOverlayFiles` line in mcp.ts → "writes the committed set" names each missing file;
  // drop reduced motion from `mediaOverlayFiles` → "writes <id>.reduced-motion.media.tokens.json" fails.
  const OUT = resolve(HERE, 'out');
  const inSet = (id: string) => (f: string): boolean => f === `${id}.base.tokens.json` || (f.startsWith(`${id}.`) && /\.(overlay|media)\.tokens\.json$/.test(f));
  const routed = Object.values(JSON.parse(readFileSync(resolve(HERE, 'schema/example-brands.json'), 'utf8')) as Record<string, { id: string }>);
  ok(routed.length >= 3, `#5790 at least three example brands are held (${routed.map((b) => b.id).join(', ')})`);
  for (const b of routed) for (const consumer of [false, true]) {
    const r = await server.callJson('export_theme', { brand: b, outDir: rel, include: ['tokens'], consumer });
    const got = names().filter(inSet(b.id)), want = readdirSync(OUT).filter(inSet(b.id)).sort();
    const missing = want.filter((f) => !got.includes(f)), extra = got.filter((f) => !want.includes(f));
    const differ = got.filter((f) => want.includes(f) && readFileSync(join(dir, f), 'utf8') !== readFileSync(join(OUT, f), 'utf8'));
    const tag = `#5790 ${b.id}${consumer ? ', consumer' : ''}: export_theme`;
    ok(r.isError !== true && want.length >= 4 && !missing.length && !extra.length && !differ.length,
      `${tag} writes the committed set byte for byte (${got.length} of ${want.length} files${missing.length ? `; missing ${missing.join(', ')}` : ''}${extra.length ? `; extra ${extra.join(', ')}` : ''}${differ.length ? `; differs ${differ.join(', ')}` : ''})`);
    for (const m of ['reduced-motion', 'mobile']) ok(got.includes(`${b.id}.${m}.media.tokens.json`), `${tag} writes ${b.id}.${m}.media.tokens.json`);
    rmSync(dir, { recursive: true, force: true });
  }
  // #5790: exporting again to one folder clears the phone-size files that no longer apply, as the CLI does (#4152), and
  // only the ones an export wrote. The four names are typed; the second brand's own type settings are what give it them.
  // BY-NAME MUTATIONS: drop the `removeFile` call → "#5790 a second export to one folder" fails; remove by name alone
  // (skip the `record[name]` comparison) → "#5790 an edited phone-size file is kept" and "… no export wrote" fail.
  {
    const two = routed.find((b) => b.id === 'prism3') as Record<string, unknown> & { id: string };
    const phone = (): string[] => names().filter((f) => f.startsWith('prism3.mobile.')).sort();
    const own = ['brand-b-dark', 'brand-b-hc-dark', 'brand-b-hc-light', 'brand-b-light'].map((m) => `prism3.mobile.${m}.media.tokens.json`);
    for (const consumer of [false, true]) {
      const tag = consumer ? ', consumer' : '';
      const export_ = (brand: unknown) => server.callJson('export_theme', { brand, outDir: rel, include: ['tokens'], consumer });
      await export_(two);
      ok(own.every((f) => phone().includes(f)), `#5790 the two-brand export writes each Brand B phone-size file${tag} (${phone().join(', ')})`);
      // Mine, not an export's: at a mode that has no file, and at one that is about to lose its own.
      const hand = '{\n  "pds3": {\n    "type": {}\n  }\n}\n';
      writeFileSync(join(dir, 'prism3.mobile.dark.media.tokens.json'), hand);
      writeFileSync(join(dir, own[0]), '{ "mine": true }\n');
      // An export's own file, then edited: one line height pointed elsewhere, in the form Prism3 writes.
      const edited = readFileSync(join(dir, own[1]), 'utf8').replace(/core\.font\.line-height-role\.\w+/, 'core.font.line-height-role.loose');
      ok(edited !== readFileSync(join(dir, own[1]), 'utf8'), `#5790 the edit changes a line height${tag}`);
      writeFileSync(join(dir, own[1]), edited);
      const r = await export_({ ...two, modeLevers: {} });
      const listed = (key: string): string => JSON.stringify((r.payload?.[key] as string[] ?? []).map((p) => p.split('/').pop()).sort());
      ok(r.isError !== true && JSON.stringify(phone()) === JSON.stringify([own[0], own[1], 'prism3.mobile.dark.media.tokens.json', 'prism3.mobile.media.tokens.json']),
        `#5790 a second export to one folder removes the phone-size files that no longer apply${tag} (left ${phone().join(', ')})`);
      const held = (f: string): string | null => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : null);
      ok(held(own[0]) === '{ "mine": true }\n' && held('prism3.mobile.dark.media.tokens.json') === hand,
        `#5790 a file at a phone-size name that no export wrote is kept${tag}`);
      ok(held(own[1]) === edited, `#5790 an edited phone-size file is kept, edits and all${tag}`);
      ok(listed('removed') === JSON.stringify(own.slice(2)),
        `#5790 the result lists what it removed${tag} (${JSON.stringify(r.payload?.removed)})`);
      ok(listed('kept') === JSON.stringify([own[0], own[1], 'prism3.mobile.dark.media.tokens.json']),
        `#5790 the result names what it kept${tag} (${JSON.stringify(r.payload?.kept)})`);
      rmSync(dir, { recursive: true, force: true });
    }
  }
  // The boolean check covers every tool with a boolean property, not only `consumer`: the text is typed here.
  const ll = await server.callJson('list_levers', { summary: 'true' });
  ok(ll.isError === true && String(ll.payload?.error ?? '').includes('summary must be true or false (got string)'),
    `#2553 list_levers refuses a non-boolean summary with "summary must be true or false (got string)" (got ${JSON.stringify(ll.payload).slice(0, 160)})`);
}

// ---------------------------------- #5117: the full token CSS for any brand, from the gated stock build
// `export_theme` `include: ["css"]` and `cli.ts --css` each write css/<id>.css for a brand that is not the house brand.
// EXPECTED: both files byte-identical to what `packages/tokens/sd.ship.mjs --brand harbor` writes from the engine's
// committed out/, the build `check-package.mjs` holds to the contract in every mode block. So either route is the gated
// build itself, not a second flattener. Plus a light-defaults rule and every mode rule, named here, not read off the build.
// BY-NAME MUTATION: replace `io.buildCss(tree, id)` in mcp.ts with a string, or point brand-css.ts at another build → the
// export_theme arm fails; drop `if (css) writeBrandCss(...)` from cli.ts → the cli arm fails.
{
  const harbor = JSON.parse(readFileSync(resolve(HERE, 'schema/example-brands.json'), 'utf8')).harbor;
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-mcp-5117-'));
  try {
    const shipped = join(scratch, 'ship');
    const sd = spawnSync(process.execPath, [resolve(HERE, '../tokens/sd.ship.mjs'), '--brand', 'harbor', '--in', resolve(HERE, 'out'), '--out', shipped], { encoding: 'utf8' });
    const want = sd.status === 0 ? readFileSync(join(shipped, 'harbor.css'), 'utf8') : '';
    ok(want.length > 0, `#5117 sd.ship.mjs --brand harbor builds from the committed out/ (exit ${sd.status}: ${(sd.stderr || '').trim().slice(-200)})`);
    const rel = `packages/engine/.mcp-test-5117-out`;
    rmSync(resolve(HERE, '.mcp-test-5117-out'), { recursive: true, force: true });
    const r = await server.callJson('export_theme', { brand: harbor, outDir: rel, include: ['css'] });
    const mcpFile = resolve(HERE, '.mcp-test-5117-out', 'css', 'harbor.css');
    const mcpCss = existsSync(mcpFile) ? readFileSync(mcpFile, 'utf8') : '';
    ok(r.isError !== true && r.payload?.total === 1 && mcpCss === want && want.length > 0,
      `#5117 export_theme include:["css"] writes css/harbor.css alone, byte-identical to the stock ship build (total ${r.payload?.total}; ${mcpCss ? `${mcpCss.length} vs ${want.length} bytes` : `no file: ${JSON.stringify(r.payload).slice(0, 200)}`})`);
    rmSync(resolve(HERE, '.mcp-test-5117-out'), { recursive: true, force: true });
    const cliOut = join(scratch, 'cli');
    const c = spawnSync('npx', ['tsx', resolve(HERE, 'cli.ts'), resolve(HERE, 'examples', 'harbor.design.md'), '--out', cliOut, '--css', '--committed'], { cwd: HERE, encoding: 'utf8' });
    const cliFile = join(cliOut, 'css', 'harbor.css');
    const cliCss = existsSync(cliFile) ? readFileSync(cliFile, 'utf8') : '';
    ok(c.status === 0 && cliCss === want && want.length > 0,
      `#5117 cli.ts --css writes css/harbor.css, byte-identical to the stock ship build (exit ${c.status}; ${cliCss ? `${cliCss.length} vs ${want.length} bytes` : 'no file'}${c.status ? `: ${(c.stderr || '').trim().slice(-200)}` : ''})`);
    const rules = [':root, [data-theme="light"] {', '[data-theme="dark"] {', '[data-theme="hc-dark"] {', '[data-theme="hc-light"] {', '@media (prefers-color-scheme: dark) {', '@media (prefers-reduced-motion: reduce) {'];
    const absent = rules.filter((x) => !cliCss.includes(x));
    ok(cliCss.length > 0 && absent.length === 0 && cliCss.includes('--hds-color-text-primary:'),
      `#5117 css/harbor.css carries the light defaults, each mode, the system-dark and the reduced-motion rules, under the brand's own root (missing: ${absent.join(' · ') || 'none'})`);
    // A brand id the schema accepts but no file-safe build would: brand-css.ts stages the inputs under a fixed id, so
    // the CSS is the same bytes as the slug build, at css/<the real id>.css. EXPECTED: css/acme co.css and css/café.css,
    // each one file, each byte-identical to `want` (harbor under its slug id).
    // BY-NAME MUTATION: in brand-css.ts, stage and build under the brand's own id again → both arms fail.
    for (const id of ['acme co', 'café']) {
      rmSync(resolve(HERE, '.mcp-test-5117-out'), { recursive: true, force: true });
      const r2 = await server.callJson('export_theme', { brand: { ...harbor, id }, outDir: rel, include: ['css'] });
      const f = resolve(HERE, '.mcp-test-5117-out', 'css', `${id}.css`);
      const got = existsSync(f) ? readFileSync(f, 'utf8') : '';
      ok(r2.isError !== true && r2.payload?.total === 1 && got === want && want.length > 0,
        `#5117 export_theme include:["css"] builds css/${id}.css for the brand id ${JSON.stringify(id)}, byte-identical to the same brand under the slug id harbor (total ${r2.payload?.total}; ${got ? `${got.length} vs ${want.length} bytes` : `no file: ${JSON.stringify(r2.payload).slice(0, 200)}`})`);
    }
    rmSync(resolve(HERE, '.mcp-test-5117-out'), { recursive: true, force: true });
    // An all-dot brand id would make sd.ship.mjs clear --out itself or its parent. EXPECTED: exit 2, the id named.
    // BY-NAME MUTATION: drop the `(?!\.+$)` lookahead from sd.ship.mjs → both arms fail.
    for (const id of ['.', '..']) {
      const outDir = join(scratch, 'dots', 'out');
      const s = spawnSync(process.execPath, [resolve(HERE, '../tokens/sd.ship.mjs'), '--brand', id, '--in', resolve(HERE, 'out'), '--out', outDir], { encoding: 'utf8' });
      ok(s.status === 2 && (s.stderr || '').includes(`sd.ship.mjs: --brand is ${JSON.stringify(id)}; it takes a brand id`),
        `#5117 sd.ship.mjs --brand ${id} is refused by name (exit ${s.status}: ${(s.stderr || '').trim().slice(-200)})`);
    }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
}

// ---------------------------------- every real font name reads back out of every CSS export as itself
// One brand holding the names below, built by `cli.ts --css --tailwind --shadcn`, and each file parsed by Lightning CSS, the
// parser Tailwind ships. EXPECTED: the names typed here; ACTUAL: what the parser reads. No rule beyond the build's own
// appears in any file. The two writers are then given text no brand can hold, and it must read back whole.
// BY-NAME MUTATIONS: `webFontName` returning the name → `font names/token CSS`; `cssFontName` not escaping a backslash →
// `font names/any text`; the same for `cssString` in the web writer → `font names/any text`.
{
  const NAMES = ['Exo 2', '3270', '0xProto', 'Söhne', 'Neue Haas Grotesk Display Pro', "D'Nealian", "L'Engle Sans", 'Hoefler & Frere-Jones', 'A&S Speedway', 'Gotham+', 'DIN+ Next', 'Jost*', 'Bodoni* 11',
    'M PLUS 1p', 'Press Start 2P', '.SF NS', '@MS Gothic', 'Noto Sans JP', '微软雅黑', 'ITC Avant Garde Gothic (OTF)', 'Univers 55/56', 'Yikes!', 'Señor Saloon', 'Çelebi', 'Łódź Sans', 'P22 FLW Eaglefeather', 'Rock 3D', 'Font #9', 'C059', '100% Sans', 'FF Meta-Book', "Rock 'n' Roll One"];
  type CssToken = { type: string; value: any };
  const { transform } = createRequire(import.meta.url)('lightningcss') as { transform(o: object): { warnings: unknown[] } };
  /** Every custom property in `css`, as the parser reads it: its name, and each string or bare word in its value. */
  const read = (css: string): { fonts: Map<string, string[]>; rules: number } => {
    const fonts = new Map<string, string[]>(); let rules = 0;
    // A file the parser can't read is a file with nothing in it, so the arms below name what was lost.
    try { transform({ filename: 'x.css', code: Buffer.from(css), errorRecovery: false, visitor: {
      Rule: () => { rules++; },
      Declaration: (d: any) => {
        if (d.property !== 'custom') return;
        const list: string[] = []; let word: string[] = [];
        const flush = (): void => { if (word.length) list.push(word.join(' ')); word = []; };
        for (const t of d.value.value as CssToken[]) {
          if (t.type !== 'token') { word.push(`(${t.type})`); continue; }
          const k = t.value.type;
          if (k === 'comma') flush(); else if (k === 'string') word.push(t.value.value); else if (k === 'ident') word.push(t.value.value); else if (k !== 'white-space') word.push(`(${k})`);
        }
        flush();
        if (!fonts.has(d.value.name)) fonts.set(d.value.name, list);
      },
    } }); } catch { return { fonts: new Map(), rules: 0 }; }
    return { fonts, rules };
  };
  const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-font-names-'));
  try {
    const CATS = ['display', 'title', 'body', 'label', 'caption', 'eyebrow', 'code'];
    const lib = (names: string[]): string => `[${names.map((n) => JSON.stringify(n)).join(', ')}]`;
    // Two names in letters no slug keeps would share one token name, so the library holds one of them.
    const brief = (families: string[]): string => ['---', 'id: names', 'primary: { l: 0.5, c: 0.15, h: 250 }', 'neutral: { hue: 250, chroma: 0.01 }',
      `typography: { families: { ${CATS.map((c, i) => `${c}: ${JSON.stringify(families[i % families.length])}`).join(', ')} }, typefaceLibrary: ${lib(NAMES)} }`, '---', ''].join('\n');
    const build = (families: string[], dir: string): { css: string; tailwind: string; registry: string; err: string } => {
      const at = join(scratch, dir), md = join(scratch, `${dir}.design.md`);
      writeFileSync(md, brief(families));
      const r = spawnSync(resolve(HERE, '../../node_modules/.bin/tsx'), [resolve(HERE, 'cli.ts'), md, '--out', at, '--css', '--tailwind', '--shadcn'], { cwd: HERE, encoding: 'utf8' });
      const file = (f: string): string => { const p = join(at, f); return existsSync(p) ? readFileSync(p, 'utf8') : ''; };
      return { css: file('css/names.css'), tailwind: file('tailwind/names.theme.css'), registry: file('shadcn/names.registry-item.json'), err: r.status === 0 ? '' : (r.stderr || '').trim().slice(-300) };
    };
    const plain = build(['Inter'], 'plain'), odd = build(["D'Nealian", '3270', 'Jost*'], 'odd');
    ok(!plain.err && !odd.err && odd.css.length > 0 && odd.tailwind.length > 0, `font names/build: the brand builds its token CSS and its Tailwind theme (${plain.err || odd.err || `${odd.css.length} and ${odd.tailwind.length} characters`})`);
    if (odd.css && odd.tailwind) {
      const css = read(odd.css), was = read(plain.css);
      const faces = [...css.fonts].filter(([k]) => /-font-typeface-/.test(k)).map(([, v]) => v[0]);
      const lost = NAMES.filter((n) => !faces.includes(n));
      ok(faces.length >= NAMES.length && lost.length === 0, `font names/token CSS: each of the ${NAMES.length} names reads back out of the token CSS as itself (lost: ${lost.join(', ') || 'none'}; read ${faces.filter((f) => !NAMES.includes(f!)).join(', ') || 'no others'})`);
      ok(css.rules === was.rules, `font names/token CSS rules: the file holds the rules it has with a plain name, no more (${css.rules} and ${was.rules})`);
      // `@theme` is Tailwind's own rule; its body is plain declarations, read here as one.
      const tw = [...read(odd.tailwind.replace(/@theme[^{]*\{/g, ':root {')).fonts].filter(([k]) => /^--font-/.test(k) && !/weight/.test(k)).map(([, v]) => v[0]);
      const own = ["D'Nealian", '3270', 'Jost*'];
      ok(tw.length > 0 && tw.every((n) => own.includes(n!)), `font names/Tailwind: each font in the Tailwind theme reads back as the brand's name (${tw.join(', ') || 'none read'})`);
      const reg = Object.values(JSON.parse(odd.registry || '{}').cssVars ?? {}).flatMap((m) => Object.entries(m as Record<string, string>)).filter(([k]) => /^font-/.test(k) && !/weight/.test(k));
      const regOff = reg.filter(([, v]) => !own.includes(read(`:root{--x: ${v}}`).fonts.get('--x')?.[0] ?? '')).map(([k, v]) => `${k}: ${v}`);
      ok(regOff.length === 0, `font names/registry: each of the ${reg.length} fonts in the shadcn registry item is written as CSS that reads back as the brand's name (off: ${regOff.join('; ') || 'none'})`);
    }
  } finally { rmSync(scratch, { recursive: true, force: true }); }
  const ANY = ['a"b', 'a\\b', 'a\\"b', 'a\nb', 'a}b{c:d}', "a';b", 'a*/b', '\\', '"', "'x'", '\u0001f'];
  const whole = (write: (n: string) => string): string[] => ANY.filter((n) => { const r = read(`:root{--x: ${write(n)}, serif; --y: ok}`); return JSON.stringify([...r.fonts]) !== JSON.stringify([['--x', [n, 'serif']], ['--y', ['ok']]]) || r.rules !== 1; });
  const broken = [...whole(cssFontName).map((n) => `web theme ${JSON.stringify(n)}`), ...whole(webFontName).map((n) => `token file ${JSON.stringify(n)}`)];
  ok(broken.length === 0, `font names/any text: whatever a name holds, each writer writes one CSS value that reads back as it (broken: ${broken.join('; ') || 'none'})`);
}

// ---------------------------------- #4151: a tool that returns structuredContent declares an outputSchema it meets
// theme_brand and theme_from_brief returned structuredContent with no outputSchema, so the generated reference said
// they had none. Every tool in tools/list is called once with a valid input (a tool missing from SAMPLES fails by
// name), and each structured result is checked against the declared schema with a small validator written here, not
// imported from mcp.ts. BY-NAME MUTATION: drop theme_brand's outputSchema → its arm fails.
{
  const conforms = (v: any, s: any, at = '$'): string[] => {
    if (!s || typeof s !== 'object') return [];
    const e: string[] = [];
    const t = s.type;
    const typeOk = !t || (t === 'array' ? Array.isArray(v) : t === 'object' ? v !== null && typeof v === 'object' && !Array.isArray(v)
      : t === 'integer' ? Number.isInteger(v) : typeof v === t);
    if (!typeOk) return [`${at}: not ${t}`];
    if (Array.isArray(s.required)) for (const k of s.required) if (v?.[k] === undefined) e.push(`${at}: missing '${k}'`);
    if (s.properties && v && typeof v === 'object') for (const [k, sub] of Object.entries(s.properties)) if (v[k] !== undefined) e.push(...conforms(v[k], sub, `${at}.${k}`));
    if (s.items && Array.isArray(v)) v.forEach((x: unknown, i: number) => e.push(...conforms(x, s.items, `${at}[${i}]`)));
    if (Array.isArray(s.anyOf) && !s.anyOf.some((b: any) => conforms(v, b, at).length === 0)) e.push(`${at}: matches no anyOf branch`);
    return e;
  };
  const B = { id: 'schema', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const SAMPLES: Record<string, unknown> = {
    list_levers: {},
    theme_brand: { brand: B, include: ['notes', 'tokens', 'aiMetadata'] },
    score_consumption: { brand: B, refs: ['color.text.primary'], pairs: [{ fg: 'color.text.primary', bg: 'color.background.primary' }] },
    theme_from_brief: { brief: ['---', 'id: schema', 'primary: { l: 0.5, c: 0.15, h: 250 }', 'neutral: { hue: 250, chroma: 0.01 }', '---'].join('\n') },
    export_theme: { brand: B, outDir: 'packages/engine/.mcp-test-4151-out', include: ['tokens'] },
    validate_brand: B,
    list_components: {},
    get_component: { id: 'button', brand: B },
    get_tokens: { brand: B, names: ['radius', 'color.text.secondary'] },
  };
  const listed = ((await server.reply(server.send('tools/list'))).result?.tools ?? []) as Array<{ name: string; outputSchema?: unknown }>;
  try {
    for (const tool of listed) {
      if (!(tool.name in SAMPLES)) { ok(false, `#4151 ${tool.name} has no sample input here, so its output contract went unchecked`); continue; }
      const res = await server.call(tool.name, SAMPLES[tool.name]);
      if (res.isError || res.structuredContent === undefined) {
        ok(res.structuredContent === undefined && !res.isError, `#4151 ${tool.name}: the sample call succeeded (got ${JSON.stringify(res).slice(0, 200)})`);
        continue;
      }
      const bad = tool.outputSchema ? conforms(res.structuredContent, tool.outputSchema) : ['declares no outputSchema'];
      ok(bad.length === 0, `#4151 ${tool.name} returns structuredContent and declares an outputSchema it meets (${bad.slice(0, 4).join('; ') || 'ok'})`);
    }
  } finally {
    rmSync(resolve(HERE, '.mcp-test-4151-out'), { recursive: true, force: true });
  }
}

// ------------------------------- #2227: a contrast floor no page ground sits on is refused, by sentence
// `surfaces.light.floorStep: 25` sits under no light page ground (white, neutral.050, neutral.100). The DTCG and
// Figma prose name the ground every floor-gated fill clears its bar on, so the Figma color emission had no ground
// to name and threw, outside #2200's guard: export_theme include:["figma"] returned -32603. Since owner Q57 A the
// build refuses such a floor, so validate_brand reports the sentence and export_theme returns it as isError. A
// floor ON a ground (100, background.tertiary) still builds. EXPECTED is the engine's sentence, typed here
// literally. Read off the RAW reply, as #2162 does. BY-NAME MUTATION: drop the refusal from modes.ts `resolve()`
// → the validate_brand and export_theme arms fail (the latter as RPC error -32603); the floor-on-a-ground arm does not.
{
  const OFF_GROUND = 'surfaces.light.floorStep: 25 is not a step a light page ground sits on — the floor is the ground every floor-gated role is measured against. Use 50 (background.secondary) or 100 (background.tertiary).';
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const off = (await server.callJson('validate_brand', { ...B, surfaces: { light: { floorStep: 25 } } })).payload;
  ok(off.valid === false && off.errors.length === 1 && off.errors[0] === OFF_GROUND,
    `#2227 validate_brand refuses a contrast floor no light page ground sits on, by sentence (got ${JSON.stringify(off)})`);
  const res = await server.reply(server.send('tools/call', { name: 'export_theme', arguments: { brand: { ...B, surfaces: { light: { floorStep: 25 } } }, outDir: 'mcp-test-refusal-out', include: ['figma'] } }));
  let payload: any = null;
  try { payload = res.result ? JSON.parse(res.result.content[0].text) : null; } catch { /* reported below */ }
  ok(!res.error && res.result?.isError === true && payload?.errors?.length === 1 && payload.errors[0] === OFF_GROUND,
    `#2227 export_theme include:["figma"] refuses an off-ground floor as an isError result carrying the sentence, not a protocol error (got ${res.error ? `RPC error ${res.error.code}: ${res.error.message}` : JSON.stringify(payload).slice(0, 200)})`);
  const on = (await server.callJson('validate_brand', { ...B, surfaces: { light: { floorStep: 100 } } })).payload;
  ok(on.valid === true && on.errors.length === 0, `#2227 a contrast floor on a page ground (100, background.tertiary) is still valid (got ${JSON.stringify(on)})`);
}

// ------------------------------- #2209: a malformed score_consumption entry is an isError result naming it
// `pairs: [null]` threw in `scoreContractCompliance` (`pair.fg` of null), and `refs: [null]` in `normalizeRef`,
// outside #2162's `buildBrand` guard, so both escaped as -32603 protocol errors. Each case must be an `isError`
// result whose `errors` name the bad entry by index and say what is wrong. Read off the RAW reply, for the same
// reason as #2162 above. EXPECTED sentences are typed here literally, never read from mcp.ts. BY-NAME MUTATION:
// skip `scoreInputErrors` in mcp.ts's score_consumption → the `pairs: [null]`, missing-`bg` and `refs: [null]`
// arms fail as RPC errors, and the bad-`kind` arm fails on the scored result it now gets.
{
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const GOOD = { fg: 'text.primary', bg: 'background.primary' };
  const call = async (args: unknown) => {
    const res = await server.reply(server.send('tools/call', { name: 'score_consumption', arguments: args }));
    let payload: any = null;
    try { payload = res.result ? JSON.parse(res.result.content[0].text) : null; } catch { /* reported below */ }
    return { res, payload, seen: res.error ? `RPC error ${res.error.code}: ${res.error.message}` : JSON.stringify(payload).slice(0, 300) };
  };
  for (const [label, args, want] of [
    ['pairs: [null]', { brand: B, refs: [], pairs: [null] },
      ['pairs[0] is null; each pair is an object with `fg` and `bg` color roles, such as { "fg": "text.primary", "bg": "background.primary" }']],
    ['a pair missing bg, after a good one', { brand: B, refs: [], pairs: [GOOD, { fg: 'text.primary' }] },
      ['pairs[1].bg is missing; it takes a color role, such as "background.primary"']],
    ['a pair that is an array, and one with a numeric fg', { brand: B, refs: [], pairs: [['text.primary', 'background.primary'], { fg: 7, bg: 'background.primary' }] },
      ['pairs[0] is an array; each pair is an object with `fg` and `bg` color roles, such as { "fg": "text.primary", "bg": "background.primary" }',
        'pairs[1].fg is 7; it takes a color role, such as "text.primary"']],
    ['a pair whose kind is outside the enum', { brand: B, refs: [], pairs: [{ ...GOOD, kind: 'heading' }] },
      ['pairs[0].kind is "heading"; it takes text, large-text or ui']],
    ['refs: [null]', { brand: B, refs: ['color.text.primary', null] },
      ['refs[1] is null; each ref is a token path or a CSS custom property, such as "color.text.primary" or "--pds3-color-text-primary"']],
  ] as const) {
    const r = await call(args);
    const okShape = !r.res.error && r.res.result?.isError === true && JSON.stringify(r.payload?.errors) === JSON.stringify(want);
    ok(okShape, `#2209 score_consumption, ${label}: an isError result naming the bad entry, not a protocol error (want ${JSON.stringify(want)}; got ${r.seen})`);
  }
  // Control: well-formed input, with every kind and a pair naming no color role, still scores and is not refused.
  const c = await call({ brand: B, refs: ['color.text.primary'], pairs: [GOOD, { ...GOOD, kind: 'text' }, { ...GOOD, kind: 'large-text' }, { ...GOOD, kind: 'ui' }, { fg: 'not.a.role', bg: '' }] });
  ok(!c.res.error && c.res.result?.isError !== true && c.payload?.contracts?.checked > 0 && c.payload?.contracts?.unresolved?.length === 1,
    `#2209 control: well-formed score_consumption input still scores, every kind accepted, an unknown role reported as unresolved (got ${c.seen})`);
}

// ------------------------------- #4125: score_consumption reports coverage, and measures palette colors in pairs
// Owner decisions A and A (2026-11-20): `coverage` beside `rate`, and a pair naming a raw palette color is measured and
// listed in `leaks`. Driven through the server, so the published result is what is held, not `eval.ts` alone.
// EXPECTED is typed from the input and from contrast arithmetic, never read from eval.ts or the tree:
//   - every pair but the invented one resolves in every mode, so coverage is 3/4 whatever the mode count;
//   - white on white is 1:1 in every mode, so it fails each mode at its floor of 4.5; black on white is 21:1 and passes;
//     so rate is 2/3, again whatever the mode count.
// BY-NAME MUTATIONS: `coverage: 1` in eval.ts → the mixed and all-unresolved arms; the palette lookup dropped (roles
// only) → the palette arm, both palette pairs then read as unresolved.
{
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const ROLE = { fg: 'color.text.primary', bg: 'color.background.primary' };
  const WHITE_ON_WHITE = { fg: 'core.palette.white', bg: 'core.palette.white' };
  const BLACK_ON_WHITE = { fg: '{prism.core.palette.black}', bg: 'core.palette.white' };
  const INVENTED = { fg: 'color.text.nope', bg: 'color.background.primary' };
  const mixed = (await server.callJson('score_consumption', { brand: B, refs: [], pairs: [ROLE, WHITE_ON_WHITE, BLACK_ON_WHITE, INVENTED] })).payload?.contracts;
  const seen = JSON.stringify(mixed).slice(0, 400);
  ok(mixed?.coverage === 3 / 4 && mixed.vacuous === false && JSON.stringify(mixed.unresolved) === '["color.text.nope on color.background.primary"]',
    `#4125 a mixed run reports coverage 3/4 beside the rate: one pair of four never resolved (got ${seen})`);
  const ww = (mixed?.failures ?? []).filter((f: any) => f.pair === 'core.palette.white on core.palette.white');
  ok(JSON.stringify(mixed?.leaks) === JSON.stringify(['core.palette.white on core.palette.white', '{prism.core.palette.black} on core.palette.white'])
    && mixed.checked > 0 && mixed.checked % 3 === 0 && ww.length === mixed.checked / 3 && ww.every((f: any) => f.ratio === 1 && f.min === 4.5)
    && mixed.failures.length === ww.length && Math.abs(mixed.rate - 2 / 3) < 1e-12,
    `#4125 palette colors in pairs are measured and listed as leaks: white on white fails 1:1 in every mode, black on white passes, rate 2/3 (got ${seen})`);
  const none = (await server.callJson('score_consumption', { brand: B, refs: [], pairs: [INVENTED] })).payload?.contracts;
  ok(none?.coverage === 0 && none.vacuous === true && none.checked === 0,
    `#4125 an all-unresolved run reports coverage 0, and vacuous (got ${JSON.stringify(none)})`);
}

// ------------------------------- #4129: score_consumption reads CSS custom properties, and suggests a name for an invented ref
// A consumer's CSS names tokens as `--pds3-…` (the shipped build) or `--<root>-…`, usually inside `var()`. Before #4129
// every one of them scored as invented, and an invented ref came back with no nearest name. EXPECTED is typed by hand
// from the token names, never read from eval.ts or the tree. The brand sets no `root`, so its root is `prism`.
// The #4129 review: a far name gets no suggestion (it would swap one wrong name for another; by meaning since #5995), and its
// cost is bounded, because the server is single-threaded.
// BY-NAME MUTATIONS: the CSS lookup dropped in eval.ts (every ref through `normalizeRef`) → CSS NAMES; `suggestions` left
// empty → SUGGESTIONS; an unread word ignored in suggest.ts (`only` always answering) → NO FAR SUGGESTION.
{
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const c = (await server.callJson('score_consumption', { brand: B, refs: [
    '--pds3-color-text-primary', 'var(--prism-color-background-primary)', 'var(--pds3-color-text-on-brand, var(--pds3-color-text-primary))',
    '--pds3-color-text-primray', 'color.text.primray',
  ] })).payload?.consumption;
  const seen = JSON.stringify(c).slice(0, 600);
  ok(c?.total === 5 && c.valid === 3 && JSON.stringify(c.canonical) === JSON.stringify({
    '--pds3-color-text-primary': 'color.text.primary',
    '--prism-color-background-primary': 'color.background.primary',
    '--pds3-color-text-on-brand': 'color.text.on-brand',
  }), `#4129 CSS NAMES: a shipped --pds3- property, a --<root>- property in var() and a hyphenated segment with a nested var() fallback each score as used, keyed as --name with the token path each names (got ${seen})`);
  ok(JSON.stringify(c?.invented) === JSON.stringify(['--pds3-color-text-primray', 'color.text.primray'])
    && JSON.stringify(c.suggestions) === JSON.stringify({ '--pds3-color-text-primray': '--pds3-color-text-primary', 'color.text.primray': 'color.text.primary' }),
    `#4129 SUGGESTIONS: a one-letter typo of a property and of a path each score as invented, with the real name in the spelling written (got ${seen})`);
  const far = (await server.callJson('score_consumption', { brand: B, refs: ['banana', '--pds3-banana', 'color.avatar.purple'] })).payload?.consumption;
  ok(JSON.stringify(far?.invented) === JSON.stringify(['--pds3-banana', 'banana', 'color.avatar.purple']) && JSON.stringify(far.suggestions) === '{}' && JSON.stringify(far.alternatives) === '{}',
    `#4129 NO FAR SUGGESTION: banana, --pds3-banana and color.avatar.purple score as invented with no suggestion and no alternatives, since no real token means that (got ${JSON.stringify(far).slice(0, 400)})`);
  // #5091: a `spring` leaf is in the tree but in no CSS build (#642: no CSS property holds damping and stiffness), so a
  // CSS ref to one is invented, and its nearest-name answer is never itself. The dotted path stays real (the tree has it),
  // and the spring's `linear()` curve, which the shipped CSS does write (#3510), stays real as CSS. EXPECTED is typed by
  // hand from the shipped package's names, never read from eval.ts or the tree.
  // BY-NAME MUTATIONS: the CSS lookup built from every leaf again (`valid`, not the CSS-built ones) → CSS SPRING; the
  // suggestion candidates built from every leaf again (each spring ref suggests itself) → CSS SPRING.
  const spring = (await server.callJson('score_consumption', { brand: B, refs: [
    'var(--pds3-motion-spring-snappy)', '--prism-motion-spring-gentle', '--pds3-motion-spring-easing-snappy', 'motion.spring.snappy',
  ] })).payload?.consumption;
  ok(spring?.total === 4 && spring.valid === 2
    && JSON.stringify(spring.invented) === JSON.stringify(['--pds3-motion-spring-snappy', '--prism-motion-spring-gentle'])
    && JSON.stringify(spring.canonical) === JSON.stringify({ '--pds3-motion-spring-easing-snappy': 'motion.spring-easing.snappy' })
    && JSON.stringify(spring.suggestions) === '{}',
    `#5091 CSS SPRING: var(--pds3-motion-spring-snappy) and --prism-motion-spring-gentle, which no CSS build defines, score as invented with no suggestion; the spring's easing property and its dotted path score as used (got ${JSON.stringify(spring).slice(0, 500)})`);
  // Cost: 2,000 distinct invented refs, each near no real name, against the same call with none. The difference is the
  // scoring alone; 2 s is generous (about 0.6 s measured on a loaded container), so a quadratic walk fails it.
  const many = Array.from({ length: 2000 }, (_, i) => `color.${(i * 7919).toString(36)}.x${i}.probe`);
  let t = Date.now();
  await server.callJson('score_consumption', { brand: B, refs: [] });
  const baseMs = Date.now() - t;
  t = Date.now();
  const big = (await server.callJson('score_consumption', { brand: B, refs: many })).payload?.consumption;
  const ms = Date.now() - t - baseMs;
  ok(big?.invented?.length === 2000 && ms < 2000,
    `#4129 COST: 2,000 invented refs score within 2 s of an empty call (${ms} ms over ${baseMs} ms, ${big?.invented?.length} invented)`);
}

// ------------------------------- #5088: score_consumption pairs take the CSS spellings refs take
// Since #4129 a ref may be a CSS custom property; a pair's `fg` and `bg` were still read as role paths only, so the pair
// an agent copied out of its own CSS came back unresolved, and `vacuous` when none resolved. EXPECTED: the same pairs
// written as dotted paths, scored in the same call shape (the path reading predates #4129 and is not what changed here),
// with each label as written; and counts typed by hand: this brand has four modes, three pairs resolve and one does not.
// BY-NAME MUTATIONS: the CSS lookup dropped from scoreContractCompliance (every side read as a path) → CSS PAIRS; the
// tree not passed from mcp.ts → CSS PAIRS.
{
  const B = { id: 'x', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const score = async (pairs: unknown[]) => (await server.callJson('score_consumption', { brand: B, refs: [], pairs })).payload?.contracts;
  const css = await score([
    { fg: 'var(--pds3-color-text-primary)', bg: 'var(--pds3-color-background-primary)' },
    { fg: '--prism-color-interactive-primary-on-fill', bg: 'var(--prism-color-interactive-primary-fill-rest, #000)', kind: 'ui' },
    { fg: '--pds3-core-palette-primary-600', bg: '--pds3-color-background-primary' },
    { fg: '--pds3-color-text-primray', bg: '--pds3-color-background-primary' },
  ]);
  const dotted = await score([
    { fg: 'color.text.primary', bg: 'color.background.primary' },
    { fg: 'color.interactive.primary.on-fill', bg: 'color.interactive.primary.fill.rest', kind: 'ui' },
    { fg: 'core.palette.primary.600', bg: 'color.background.primary' },
    { fg: 'color.text.primray', bg: 'color.background.primary' },
  ]);
  const seen = JSON.stringify(css).slice(0, 700);
  ok(css?.checked === 12 && css.vacuous === false && css.coverage === 0.75 && css.pass === dotted?.pass && css.rate === dotted.rate
    && JSON.stringify(css.failures.map((f: { mode: string; ratio: number; min: number }) => [f.mode, f.ratio, f.min]))
      === JSON.stringify(dotted.failures.map((f: { mode: string; ratio: number; min: number }) => [f.mode, f.ratio, f.min]))
    && JSON.stringify(css.unresolved) === JSON.stringify(['--pds3-color-text-primray on --pds3-color-background-primary'])
    && JSON.stringify(css.leaks) === JSON.stringify(['--pds3-core-palette-primary-600 on --pds3-color-background-primary']),
    `#5088 CSS PAIRS: a --pds3- pair in var(), a --<root>- pair with a var() fallback and a --pds3- palette primitive each resolve in all four modes and score as their dotted paths do, the primitive listed as a leak; a misspelled property stays unresolved, labelled as written (got ${seen}; dotted ${JSON.stringify(dotted).slice(0, 300)})`);
}

// ------------------------------- #3109: every MCP server in the repo is driven with the handshake probes
{
  // The bridge kept its own copy of the pre-#1867 fallback because nothing probed it. So find every
  // `initialize` handler in the tree by reading the source, independently of the register, and hold
  // each one to a named suite that reads the shared probes. A scan that found none would pass vacuously,
  // so each registered server must also be FOUND. A handler is a `case` label or a strict-equality
  // comparison on the method name; a test's `method:` request field is neither.
  const ROOT = resolve(HERE, '../..');
  const SKIP = new Set(['node_modules', 'dist', 'release', 'out', '.git']);
  const HANDLER = /(?:case\s+|===\s*)['"]initialize['"]/;
  const found: string[] = [];
  const walk = (rel: string): void => {
    for (const e of readdirSync(resolve(ROOT, rel), { withFileTypes: true })) {
      const path = `${rel}/${e.name}`;
      if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(path); }
      else if (/\.(ts|mts|js|mjs)$/.test(e.name) && HANDLER.test(readFileSync(resolve(ROOT, path), 'utf8'))) found.push(path);
    }
  };
  for (const top of ['packages', 'apps', 'tools']) walk(top);
  for (const f of found) {
    ok(f in MCP_SERVERS, `#3109 handshake register: ${f} answers initialize but MCP_SERVERS in mcp-handshake-probes.ts names no suite that probes it`);
  }
  for (const [server, suite] of Object.entries(MCP_SERVERS)) {
    ok(found.includes(server), `#3109 handshake register: ${server} is registered but the scan found no initialize handler in it`);
    ok(/\bHANDSHAKE_PROBES\b/.test(readFileSync(resolve(ROOT, suite), 'utf8')), `#3109 handshake register: ${suite}, the suite for ${server}, does not drive HANDSHAKE_PROBES`);
  }
}

// ----------------------------------------------------------------- 3. JOURNEY
// The end-to-end an agent performs. Each step consumes the PREVIOUS step's output, so this fails if
// the tools stop composing — which no per-tool assertion can detect.
{
  // ① Discover the controls.
  const levers = (await server.callJson('list_levers')).payload;
  ok(levers.required.includes('id'), 'journey ①: list_levers tells the agent `id` is required');
  const nonLever = levers.nonLeverFields.map((f: any) => f.key);
  ok(nonLever.includes('modeLevers'), 'journey ①: the per-mode override layer is discoverable');
  // ①b The inline schema summarizes; `describe` returns the full text for the fields the agent names (#1760).
  const described = (await server.callJson('list_levers', { describe: ['radiusHairline'] })).payload.described;
  // Matched past the first sentence, so only the full text passes (#2053 retired the lever; the text says so).
  ok(/is always emitted/.test(described?.properties?.radiusHairline?.description ?? ''),
    'journey ①b: list_levers describe returns a field\'s full description over the wire');
  // ①c What tools/list no longer carries, `describe` does (2026-11-21): a description beneath an optional
  // field is absent from the inline schema and comes back in full over the wire. A required field keeps its
  // sub-field summaries inline, so a first call can be written from tools/list alone.
  const listed = (await server.reply(server.send('tools/list'))).result?.tools ?? [];
  const inlineBrand = listed.find((t: any) => t.name === 'theme_brand')?.inputSchema?.properties?.brand;
  const familiesFull = (await server.callJson('list_levers', { describe: ['typography'] })).payload.described?.properties?.typography?.properties?.families?.description;
  ok(!('description' in (inlineBrand?.properties?.typography ?? { description: '' }))   // #6203: an optional field's own summary is gone too
    && inlineBrand?.properties?.typography?.properties?.families !== undefined
    && !('description' in inlineBrand.properties.typography.properties.families)
    && typeof familiesFull === 'string' && familiesFull.length > 0,
    'journey ①c: a description beneath an optional field is dropped from tools/list and returned by list_levers describe');
  ok(typeof inlineBrand?.properties?.neutral?.properties?.hue?.oneOf?.[0]?.description === 'string'
    && typeof inlineBrand?.$defs?.oklch?.properties?.l?.description === 'string',
    'journey ①c: the required fields (and the oklch shape they use) keep their sub-field summaries in tools/list');

  // ② Generate from a brief, the way an agent working from prose would.
  const brief = ['---', 'id: journey', 'primary: { l: 0.58, c: 0.17, h: 265 }', 'neutral: { hue: 265, chroma: 0.008 }',
    'modes: [light, dark]', '---', '', 'A considered, calm brand for a research tool.'].join('\n');
  const gen = await server.callJson('theme_from_brief', { brief });
  ok(!gen.isError, 'journey ②: theme_from_brief generates from a markdown brief');
  ok(gen.payload.derivedBrandInput?.id === 'journey', 'journey ②: the derived BrandInput comes back, so a misreading is visible');
  ok(gen.payload.contracts.checks > 0 && gen.payload.contracts.failures.length === 0,
    `journey ②: every contrast contract passes (${gen.payload.contracts.checks} checks)`);
  ok(gen.payload.aliases.broken.length === 0, 'journey ②: every alias resolves');
  // The default payload has to be small enough for an agent to actually spend context on.
  ok(gen.raw.content[0].text.length < 20_000, `journey ②: the default payload is affordable (${gen.raw.content[0].text.length.toLocaleString()} chars)`);

  // ③ The derived input round-trips through the other entry point identically.
  const direct = (await server.callJson('theme_brand', { brand: gen.payload.derivedBrandInput })).payload;
  ok(JSON.stringify(direct.contracts) === JSON.stringify(gen.payload.contracts),
    'journey ③: theme_brand on the derived input reports an identical result — two doors, one room');

  // ④ Ask for the tokens only when they are needed, and confirm they are real.
  const withTokens = (await server.callJson('theme_brand', { brand: gen.payload.derivedBrandInput, include: ['tokens'] })).payload;
  const root = withTokens.tokens?.prism;
  ok(!!root?.color?.text?.primary?.$value, 'journey ④: include:[tokens] returns a DTCG tree with resolvable semantic roles');
  ok(withTokens.omitted.includes('aiMetadata') && !withTokens.omitted.includes('tokens'),
    'journey ④: the result states what is still withheld');

  // ⑤ Score the agent's own consumption — the loop-closing step, and the reason eval.ts exists.
  const scored = (await server.callJson('score_consumption', {
    brand: gen.payload.derivedBrandInput,
    // `core.palette.primary.600` since #1102 — the leak probe must reference a path that EXISTS, or it
    // lands in `invented` and all three arms below report the wrong thing. That is exactly what the tier
    // move did here: `palette.primary.600` resolved to nothing, so `primitiveLeaks` went empty and
    // `invented` went to 2. `test.ts` carries the same probe and was corrected in the same lane; THIS copy
    // was missed, which is the argument for the arm being spelled identically in both.
    refs: ['color.text.primary', '{prism.color.background.primary}', 'core.palette.primary.600', 'color.not.a.token'],
    pairs: [{ fg: 'color.text.primary', bg: 'color.background.primary' }],
  })).payload;
  ok(scored.consumption.invented.length === 1, 'journey ⑤: score_consumption catches the invented ref');
  ok(scored.consumption.primitiveLeaks.length === 1 && scored.consumption.primitiveLeaks[0] === 'core.palette.primary.600',
    'journey ⑤: score_consumption catches the primitive leak, and names it — a count alone was satisfied by the ref becoming invented');
  // Non-vacuous: both VALID forms must be counted valid, or the invented count would be right by luck.
  ok(scored.consumption.valid === 3, `journey ⑤: brace and root-qualified refs both count as valid (${scored.consumption.valid}/4)`);
  ok(scored.contracts.checked > 0 && scored.contracts.rate === 1,
    'journey ⑤: a correctly paired fg/bg clears its floor in every mode');

  // ⑥ A brand the agent got WRONG must fail loudly rather than quietly generating something bad.
  const bogus = await server.callJson('theme_from_brief', { brief: 'no frontmatter, just prose' });
  ok(bogus.isError, 'journey ⑥: a malformed brief is an actionable tool error the model can retry');
  ok(/frontmatter/i.test(JSON.stringify(bogus.payload)), 'journey ⑥: the error says what was wrong with it');

  // ⑦ A STANDARD-dialect brief (a flat `colors:` hex map, `typography:` tokens, an `x-prism3:` block), the
  // shape an extraction exports. The CLI reads it; the tool refused it as a malformed BrandInput (#4118).
  const stdBrief = ['---', 'version: alpha', 'name: Lumen Coffee', 'x-prism3:', '  root: lcds', '  density: compact', '  tempo: brisk',
    'colors:', '  primary: "#6B3E26"', '  secondary: "#D9A441"', '  neutral-900: "#2A2522"', '  neutral-100: "#F4F0EC"',
    '  white: "#FFFFFF"', '  error: "#B3261E"', 'typography:', '  body: { fontFamily: Inter, fontSize: 16px, fontWeight: 400 }',
    '  body-alt: { fontFamily: Georgia, fontSize: 14px, fontWeight: 400 }',
    '---', '# Lumen Coffee'].join('\n');
  const std = await server.callJson('theme_from_brief', { brief: stdBrief });
  ok(!std.isError, `#4118 theme_from_brief generates from a standard-dialect brief (${std.isError ? JSON.stringify(std.payload).slice(0, 200) : 'ok'})`);
  ok(std.payload?.dialect === 'standard' && std.payload?.derivedBrandInput?.id === 'lumen-coffee',
    '#4118 theme_from_brief reports the standard dialect and the id it slugged from the name');
  ok(std.payload?.derivedBrandInput?.root === 'lcds' && (std.payload?.xApplied ?? []).includes('density=compact'),
    '#4118 theme_from_brief applies the x-prism3 levers and lists them in xApplied');
  ok(JSON.stringify(std.payload?.xWarnings ?? []).includes("'tempo'"),
    '#4118 theme_from_brief names the x-prism3 key it skipped in xWarnings, as the CLI does');
  // #4137 (#4265) put typography faces on the same xWarnings channel. The tool description's xWarnings clause must
  // name every channel the PAYLOAD carries: CLAIM is the description's own sentence, ACTUAL is each warning's
  // `<channel>:` prefix as the converter wrote it, so a new channel with no description edit fails here.
  const channels = [...new Set(((std.payload?.xWarnings ?? []) as string[]).map((w) => w.split(':')[0]))];
  const fromBrief = (((await server.reply(server.send('tools/list'))).result?.tools ?? []) as any[]).find((t) => t.name === 'theme_from_brief');
  const xClause = String(fromBrief?.description ?? '').split('For a standard brief')[1]?.split('. ')[0] ?? '';
  ok(channels.length >= 2 && channels.every((c) => xClause.includes(c)),
    `#4118 theme_from_brief's description names every kind of skip xWarnings reports (${channels.join(', ')} vs "${xClause.slice(0, 160)}")`);
  ok(Array.isArray(std.payload?.classification) && std.payload.classification.length > 0,
    '#4118 theme_from_brief returns the color classification, so a misread swatch is visible');
  ok(gen.payload.dialect === undefined && gen.payload.xWarnings === undefined,
    '#4118 theme_from_brief keeps an engine-native brief off the standard converter');
}

// ------------------------------------ #4150 / #4147: what a result costs the agent that reads it
// Measured over the wire, where an agent pays for it. #4150: a structured result's text copy is the
// object, unindented; indented it was half again the size (2.7 MB for theme_brand with tokens and
// aiMetadata). Every size an agent reads in the tool descriptions, the withheld-sections hint and the
// engine README is held to ±15% of the size measured here, so the four statements cannot disagree again.
// #4147: list_levers {summary:true} is the compact catalog, under 8,000 characters, and still names every
// lever the full catalog names. EXPECTED for the sizes is the prose itself; ACTUAL is the measured result.
// BY-NAME MUTATIONS: restore `JSON.stringify(obj, null, 2)` in mcp.ts `structured()` → the compact arm fails
// (and test.ts's ±15% arm, which measures the text copy); put back the hint's "~850KB" → the size arm fails;
// drop the `summary` branch from the list_levers handler → both #4147 arms fail.
{
  const B = { id: 'size-probe', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 } };
  const base = await server.call('theme_brand', { brand: B, include: [] });
  const full = await server.call('theme_brand', { brand: B, include: ['tokens', 'aiMetadata'] });
  ok(full.content[0].text === JSON.stringify(full.structuredContent) && base.content[0].text === JSON.stringify(base.structuredContent),
    `#4150: a structured result's text copy is its structuredContent, compact (theme_brand with tokens and aiMetadata: text ${full.content[0].text.length.toLocaleString('en-US')} chars, structuredContent ${JSON.stringify(full.structuredContent).length.toLocaleString('en-US')})`);
  const measured = {
    tokens: JSON.stringify(full.structuredContent.tokens).length,
    aiMetadata: JSON.stringify(full.structuredContent.aiMetadata).length,
  };
  const near = (stated: number, m: number): boolean => Math.abs(stated - m) / m <= 0.15;
  const num = (s: string | undefined): number => (s === undefined ? NaN : +s.replace(/,/g, ''));
  const toolsId = server.send('tools/list');
  const tools = ((await server.reply(toolsId)).result?.tools ?? []) as Array<{ name: string; description: string }>;
  const descOf = (n: string): string => tools.find((t) => t.name === n)?.description ?? '';
  const themeDesc = descOf('theme_brand').match(/roughly ([\d,]+) and ([\d,]+) characters/);
  const exportDesc = descOf('export_theme').match(/the DTCG tree alone is roughly ([\d,]+) characters/);
  const hint = String(base.structuredContent.hint ?? '').match(/tokens \(~([\d,]+) characters[^)]*\), aiMetadata \(~([\d,]+) characters/);
  const readme = readFileSync(resolve(HERE, 'README.md'), 'utf8').match(/a four-mode token tree is roughly ([\d,]+) characters in a tool result/);
  const claims: Array<[string, number, number]> = [
    ['theme_brand description, tokens', num(themeDesc?.[1]), measured.tokens],
    ['theme_brand description, aiMetadata', num(themeDesc?.[2]), measured.aiMetadata],
    ['export_theme description, tokens', num(exportDesc?.[1]), measured.tokens],
    ['theme_brand hint, tokens', num(hint?.[1]), measured.tokens],
    ['theme_brand hint, aiMetadata', num(hint?.[2]), measured.aiMetadata],
    ['engine README, tokens', num(readme?.[1]), measured.tokens],
  ];
  const off = claims.filter(([, stated, m]) => !near(stated, m)).map(([where, stated, m]) => `${where}: states ${Number.isNaN(stated) ? 'nothing' : stated.toLocaleString('en-US')}, measured ${m.toLocaleString('en-US')}`);
  ok(off.length === 0, `#4150: every stated payload size is within 15% of the measured one (${claims.length} statements; off: ${off.join('; ') || 'none'})`);

  const summary = await server.call('list_levers', { summary: true });
  const catalog = await server.call('list_levers', {});
  const fullKeys = (catalog.structuredContent?.levers?.levers ?? []).map((l: { key: string }) => l.key);
  const summaryKeys = (summary.structuredContent?.summary ?? []).map((l: { key: string }) => l.key);
  ok(summary.isError !== true && summary.content[0].text.length < 8_000,
    `#4147: list_levers {summary:true} is the compact catalog, under 8,000 characters (${summary.content[0].text.length.toLocaleString('en-US')}; the full catalog is ${catalog.content[0].text.length.toLocaleString('en-US')})`);
  const missing = fullKeys.filter((k: string) => !summaryKeys.includes(k));
  const nonLever = (summary.structuredContent?.nonLeverFields ?? []).map((f: { key: string }) => f.key).sort().join(',');
  const fullNonLever = (catalog.structuredContent?.nonLeverFields ?? []).map((f: { key: string }) => f.key).sort().join(',');
  ok(fullKeys.length > 0 && missing.length === 0 && summaryKeys.length === fullKeys.length && nonLever === fullNonLever && nonLever.length > 0,
    `#4147: the summary names every lever and non-lever field the full catalog names (${summaryKeys.length} of ${fullKeys.length} levers; missing: ${missing.join(', ') || 'none'})`);
}

// ---- #4467: list_components and get_component (owner decision A, 2026-11-25) -------------------------------------
// The oracles are not the tools' subject (docs/34): the component ids come from the committed catalog
// (`out/components/components.ai.json`, a regen artifact `regen --check` holds), never from `componentDefs`, which the
// list reads; the size figures and the pill radius are typed here; the ceilings are read from the served descriptions
// and held to the literals below.
{
  const catalog = JSON.parse(readFileSync(join(HERE, 'out/components/components.ai.json'), 'utf8')).components as Record<string, { name: string; ai?: { avoidWhen?: string } }>;
  const catalogIds = Object.keys(catalog);
  const list = await server.call('list_components', {});
  const listed: { id: string; name: string; summary: string; status: string }[] = list.structuredContent?.components ?? [];
  const listedIds = listed.map((c) => c.id);
  const notListed = catalogIds.filter((id) => !listedIds.includes(id));
  const notInCatalog = listedIds.filter((id) => !catalogIds.includes(id));
  ok(list.isError !== true && catalogIds.length > 0 && notListed.length === 0 && notInCatalog.length === 0 && list.structuredContent?.total === catalogIds.length,
    `#4467: list_components lists every component the catalog holds, and nothing else (${listedIds.length} listed, ${catalogIds.length} in the catalog; missing: ${notListed.join(', ') || 'none'}; extra: ${notInCatalog.join(', ') || 'none'})`);
  ok(listed.length > 0 && listed.every((c) => typeof c.name === 'string' && c.name && typeof c.summary === 'string' && c.summary && typeof c.status === 'string' && c.status && catalog[c.id]?.name === c.name),
    '#4467: each listed component carries its catalog name, a one-line summary and a status');

  // the size: the list sits well under the result budget, and the figure its description states is within 15% of it
  const tools = (await server.reply(server.send('tools/list'))).result?.tools ?? [];
  const desc = (n: string): string => tools.find((t: { name: string }) => t.name === n)?.description ?? '';
  const listChars = list.content[0].text.length;
  const stated = Number((desc('list_components').match(/About ([\d,]+) characters/)?.[1] ?? 'NaN').replace(/,/g, ''));
  ok(listChars <= 16_000 && Math.abs(stated - listChars) <= listChars * 0.15,
    `#4467: list_components is ${listChars.toLocaleString('en-US')} characters (ceiling 16,000), and its description states ${Number.isNaN(stated) ? 'nothing' : stated.toLocaleString('en-US')}, within 15%`);

  // one component, brand-neutral
  const neutral = await server.call('get_component', { id: 'button' });
  const n = neutral.structuredContent ?? {};
  const radiusOf = (v: { parts?: { part: string; tokens: Record<string, string> }[] }) => v.parts?.find((p) => p.part === 'container')?.tokens?.radius;
  ok(neutral.isError !== true && n.id === 'button' && n.brand === null && Array.isArray(n.props) && n.props.some((p: { name: string }) => p.name === 'label')
    && n.avoidWhen === catalog.button?.ai?.avoidWhen && Array.isArray(n.partners?.alternativeTo) && n.values === undefined,
    `#4467: get_component returns the button's contract brand-neutral: props, its catalog avoidWhen, partners and no values (brand ${JSON.stringify(n.brand)}, ${n.props?.length ?? 0} props)`);

  // the same component for a brand: the names its settings bind, and their values
  const pill = { id: 'pill', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 }, controlShape: 'pill' };
  const branded = await server.call('get_component', { id: 'button', brand: pill });
  const b = branded.structuredContent ?? {};
  const fill = b.parts?.find((p: { part: string }) => p.part === 'container')?.tokens?.fill?.['appearance=filled, surface=default, state=rest|pending|focus-visible'];
  const fillValue = fill ? b.values?.[fill] : undefined;
  ok(branded.isError !== true && b.brand?.id === 'pill' && radiusOf(n) === 'radius.md' && radiusOf(b) === 'radius.capsule'
    && b.values?.['radius.capsule'] === '999px'
    && !!fillValue && typeof fillValue === 'object' && (b.brand.modes as string[]).every((m: string) => /^#[0-9a-f]{6}$/i.test(fillValue[m] ?? '')),
    `#4467: with a pill brand, get_component binds radius.capsule (999px) where brand-neutral binds radius.md, and resolves the fill to a hex in every mode (neutral ${JSON.stringify(radiusOf(n))}, brand ${JSON.stringify(radiusOf(b))}, fill ${fill} → ${JSON.stringify(fillValue)})`);

  // THE BRAND'S VALUES, held to an oracle outside mcp-components.ts (#4606 review; docs/34). The brand's own token tree,
  // from `theme_brand include:["tokens"]`, walked by THIS file's alias resolution: the first mode's value is `$value`,
  // every other mode's is `$extensions.prism3.modes.<mode>.$value`, and a `{…}` reference is followed to its leaf. Every
  // color the button binds is compared in every mode, and every other value in the first mode. Three values are typed:
  // the pill brand's primary is pinned at `primary.550`, so the rest fill is `#0065b4` in light; and two aliased sizes.
  const tokenTree = (await server.call('theme_brand', { brand: pill, include: ['tokens'] })).structuredContent?.tokens ?? {};
  const treeRoot = Object.keys(tokenTree).find((k) => !k.startsWith('$')) ?? '';
  const brandModes: string[] = b.brand?.modes ?? [];
  const node = (path: string): any => path.split('.').reduce((n: any, k) => n?.[k], tokenTree);
  const resolveIn = (path: string, mode: string, hops = 0): unknown => {
    const n = node(path);
    if (!n || hops > 20) return undefined;
    const v = mode === brandModes[0] ? n.$value : (n.$extensions?.prism3?.modes?.[mode]?.$value ?? n.$value);
    const ref = typeof v === 'string' ? v.match(/^\{(.+)\}$/) : null;
    return ref ? resolveIn(ref[1], mode, hops + 1) : v;
  };
  const values: Record<string, unknown> = b.values ?? {};
  const colorRefs = Object.keys(values).filter((k) => k.startsWith('color.'));
  const otherRefs = Object.keys(values).filter((k) => !k.startsWith('color.'));
  const wrong: string[] = [];
  for (const ref of colorRefs) for (const m of brandModes) {
    const want = String(resolveIn(`${treeRoot}.${ref}`, m) ?? '').toLowerCase(), got = String((values[ref] as Record<string, string>)?.[m] ?? '').toLowerCase();
    if (!want || got !== want) wrong.push(`${ref} ${m}: ${got || 'none'}, the brand's tokens say ${want || 'nothing'}`);
  }
  for (const ref of otherRefs) {
    const want = JSON.stringify(resolveIn(`${treeRoot}.${ref}`, brandModes[0])), got = JSON.stringify(values[ref]);
    if (want === undefined || got !== want) wrong.push(`${ref}: ${got}, the brand's tokens say ${want}`);
  }
  ok(treeRoot !== '' && brandModes.length > 1 && colorRefs.length >= 10 && otherRefs.length >= 5 && wrong.length === 0,
    `#4467: with a brand, every value get_component gives the button matches the brand's own tokens: ${colorRefs.length} colors in ${brandModes.length} modes and ${otherRefs.length} other tokens (wrong: ${wrong.slice(0, 4).join('; ') || 'none'}${wrong.length > 4 ? ` and ${wrong.length - 4} more` : ''})`);
  const typed: [string, unknown, unknown][] = [
    ['color.interactive.primary.fill.rest (light), the pinned primary', (values['color.interactive.primary.fill.rest'] as Record<string, string> | undefined)?.light, '#0065b4'],
    ['size.md.height', values['size.md.height'], '44px'],
    ['space.200', values['space.200'], '16px'],
  ];
  const typedOff = typed.filter(([, got, want]) => got !== want).map(([what, got, want]) => `${what} is ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
  ok(typedOff.length === 0, `#4467: with a brand, get_component resolves aliased tokens to their values, as typed here (${typedOff.join('; ') || 'all three'})`);

  // refusals, by name
  const unknown = await server.callJson('get_component', { id: 'carousel' });
  ok(unknown.isError && /no component has the id "carousel"/.test(unknown.payload?.error ?? ''),
    `#4467: an unknown component id is refused by name (${JSON.stringify(unknown.payload?.error)})`);
  // #5995: the description promises the nearest ids. A typo and another name for the component each find it; typed here.
  // BY-NAME MUTATION: drop the `typo` entry in `nearestComponents` → this arm fails, naming TextField.
  const near: string[] = [];
  for (const [id, want] of [['dailog', 'dialog'], ['tootlip', 'tooltip'], ['modal', 'dialog'], ['btn', 'button'], ['TextField', 'text-field']] as const) {
    const got = (await server.callJson('get_component', { id })).payload?.nearest?.[0];
    if (got !== want) near.push(`${id}: ${got}, not ${want}`);
  }
  ok(near.length === 0, `#5995: get_component answers a mistyped id and another system's name with the component first (off: ${near.join('; ') || 'none'})`);
  const notABrand = await server.callJson('get_component', { id: 'button', brand: 'acme' });
  const schemaBrand = await server.callJson('get_component', { id: 'button', brand: { id: 'acme' } });
  ok(notABrand.isError && /get_component requires `brand`: a BrandInput object/.test(notABrand.payload?.error ?? '')
    && schemaBrand.isError && schemaBrand.payload?.error === 'the brand input fails the schema' && (schemaBrand.payload?.errors ?? []).some((e: string) => /^primary is missing/.test(e)),
    `#4467: an unknown brand is refused by name: a string that is not a BrandInput, and a BrandInput the schema fails (${JSON.stringify(notABrand.payload?.error)}; ${JSON.stringify(schemaBrand.payload?.errors?.[0])})`);

  // motion patterns (#4601): the patterns the catalog names for a def come back, with their tracks; a brand's track
  // override shows in its answer. The oracle is the committed catalog's names, and the override's preset, typed here.
  const dlg = (await server.call('get_component', { id: 'dialog' })).structuredContent ?? {};
  const dlgNames = (dlg.motion?.patterns ?? []).map((p: { name: string }) => p.name);
  const catNames = (catalog as Record<string, { motion?: { patterns?: string[] } }>).dialog?.motion?.patterns ?? [];
  const slowPanel = { ...pill, id: 'slow', motionPersonality: { patterns: { 'dialog/enter': { 'panel.opacity': { preset: 'preset.fade' } } } } };
  const dlgB = (await server.call('get_component', { id: 'dialog', brand: slowPanel })).structuredContent ?? {};
  const trackPreset = (v: { motion?: { patterns?: { name: string; tracks: { element: string; property: string; preset: string }[] }[] } }) =>
    v.motion?.patterns?.find((p) => p.name === 'dialog/enter')?.tracks.find((t) => t.element === 'panel' && t.property === 'opacity')?.preset;
  ok(catNames.length > 0 && JSON.stringify(dlgNames) === JSON.stringify(catNames) && (dlg.motion?.patterns ?? []).every((p: { tracks?: unknown[] }) => Array.isArray(p.tracks) && p.tracks.length > 0)
    && trackPreset(dlg) === 'surface' && trackPreset(dlgB) === 'fade',
    `#4467: get_component returns the motion patterns the catalog names for a def, with their tracks, and a brand's track override (dialog/enter panel.opacity: neutral ${trackPreset(dlg)}, brand ${trackPreset(dlgB)}; names ${dlgNames.join(', ') || 'none'})`);

  // content (#822): get_component carries what each content prop holds and the copy guidance. Before #822 it carried
  // neither. The oracle is literals typed here from Dialog's own prose (a required title that wraps, one or two
  // sentences of description, one to three buttons), and the committed catalog's `content` prose.
  const dlgCm = dlg.contentModel ?? {};
  const catContent = (catalog as Record<string, { content?: Record<string, string> }>).dialog?.content;
  const iconView = (await server.call('get_component', { id: 'icon' })).structuredContent ?? {};
  const contentOff = [
    JSON.stringify(dlgCm.title) === JSON.stringify({ kind: 'text', required: true, part: 'title', overflow: 'wrap' }) ? '' : `title ${JSON.stringify(dlgCm.title)}`,
    dlgCm.description?.budget?.unit === 'sentences' && dlgCm.description?.budget?.target === 2 ? '' : `description ${JSON.stringify(dlgCm.description)}`,
    dlgCm.children?.kind === 'region' && dlgCm.children?.part === 'body' && dlgCm.children?.overflow === 'scroll' ? '' : `children ${JSON.stringify(dlgCm.children)}`,
    JSON.stringify(dlgCm.actions?.accepts) === JSON.stringify(['button', 'button-destructive', 'button-neutral']) && dlgCm.actions?.min === 1 && dlgCm.actions?.max === 3 ? '' : `actions ${JSON.stringify(dlgCm.actions)}`,
    !!catContent?.labelPattern && JSON.stringify(dlg.content) === JSON.stringify(catContent) ? '' : `content ${JSON.stringify(dlg.content)?.slice(0, 60)}`,
    !('contentModel' in iconView) ? '' : 'icon carries a content model it does not have',
    JSON.stringify(dlgB.contentModel) === JSON.stringify(dlg.contentModel) ? '' : 'the brand view differs',
  ].filter(Boolean);
  ok(contentOff.length === 0,
    `#822: get_component carries the joined content model and the content prose, brand-neutral and for a brand, and no model for a component without one (off: ${contentOff.join('; ') || 'none'})`);

  // the ceiling: every component, brand-neutral and for the brand, at or under the figure its description states
  const ceiling = Number((desc('get_component').match(/At most ([\d,]+) characters/)?.[1] ?? 'NaN').replace(/,/g, ''));
  const over: string[] = [];
  let largest = 0;
  const allWrong: string[] = [];
  let allColors = 0, allOthers = 0;
  for (const id of catalogIds) for (const args of [{ id }, { id, brand: pill }]) {
    const r = await server.call('get_component', args);
    const chars = r.content?.[0]?.text?.length ?? Infinity;
    largest = Math.max(largest, chars);
    if (r.isError === true || chars > ceiling) over.push(`${id}${'brand' in args ? ' (brand)' : ''} ${r.isError ? 'refused' : chars.toLocaleString('en-US')}`);
    // and, for the brand, every value it gives held to the brand's own tokens, as the button's are above
    if ('brand' in args) for (const [ref, val] of Object.entries((r.structuredContent?.values ?? {}) as Record<string, unknown>)) {
      if (ref.startsWith('color.')) { allColors++; for (const m of brandModes) { const want = String(resolveIn(`${treeRoot}.${ref}`, m) ?? '').toLowerCase(); if (!want || String((val as Record<string, string>)?.[m] ?? '').toLowerCase() !== want) allWrong.push(`${id} ${ref} ${m}`); } }
      else { allOthers++; if (JSON.stringify(val) !== JSON.stringify(resolveIn(`${treeRoot}.${ref}`, brandModes[0]))) allWrong.push(`${id} ${ref}`); }
    }
  }
  ok(allColors >= 300 && allOthers >= 300 && allWrong.length === 0,
    `#4467: with a brand, every component's values match the brand's own tokens: ${allColors} colors in ${brandModes.length} modes and ${allOthers} other tokens (wrong: ${allWrong.slice(0, 6).join(', ') || 'none'}${allWrong.length > 6 ? ` and ${allWrong.length - 6} more` : ''})`);
  ok(ceiling === 25_000 && over.length === 0,
    `#4467: every component's get_component result, brand-neutral and for a brand, is at most the 25,000 characters its description states (stated ${Number.isNaN(ceiling) ? 'nothing' : ceiling.toLocaleString('en-US')}; largest ${largest.toLocaleString('en-US')}; over: ${over.join(', ') || 'none'})`);
}

// ── #5993: WHICH SIZE OR STATE EACH TOKEN IS FOR ──────────────────────────────────────────────────────────────────
// THE ORACLE is the committed component pages (`out/components/button.md`), whose spec tables give one row per size, slot and
// state; the rows below are typed from them, not from mcp-components.ts. Then every condition of every component is
// replayed: the full answer and the one-variant answer must agree, in each of the component's own variants.
// BY-NAME MUTATIONS: `a.members < spec.members` dropped from `partsIn` → ALWAYS THERE; `wholeVariant` answering its start without looking →
// NEAREST VARIANT; answer `Object.values` of a binding in place of its map → WHICH SIZE; `a.values[0]` replaced by the last
// value in `wholeVariant` → ONE VARIANT; drop the `tables.some` guard in `partsIn` → ONE VARIANT, naming the icon.
{
  const c = (await server.call('get_component', { id: 'button' })).structuredContent ?? {};
  const box = c.parts?.find((p: { part: string }) => p.part === 'container') ?? {};
  const holds = (b: unknown, at: Record<string, string>): string[] => (typeof b === 'string' ? [b] : Object.entries((b ?? {}) as Record<string, string>)
    .filter(([when]) => when.split(', ').every((t) => { const [k, v] = t.split('='); return v!.split('|').includes(at[k!] ?? '?'); })).map(([, v]) => v));
  const at = (more: Record<string, string>): Record<string, string> => ({ appearance: 'filled', surface: 'default', inset: 'default', size: 'medium', state: 'rest', leading: 'false', trailing: 'false', ...more });
  const rows: [string, unknown, Record<string, string>, string | undefined][] = [
    ['medium padding', box.tokens?.paddingLeft, {}, 'space.200'], ['medium padding beside a leading icon', box.tokens?.paddingLeft, { leading: 'true' }, 'space.150'],
    ['large padding', box.tokens?.paddingLeft, { size: 'large' }, 'space.300'], ['flush padding', box.tokens?.paddingLeft, { inset: 'flush' }, 'space.0'],
    ['small height', box.tokens?.minHeight, { size: 'small' }, 'size.sm.height'], ['pressed fill', box.tokens?.fill, { state: 'pressed' }, 'color.interactive.primary.fill.pressed'],
    ['disabled fill', box.tokens?.fill, { state: 'disabled' }, 'color.disabled.fill'], ['an outline button at rest, which has no fill', box.tokens?.fill, { appearance: 'outline' }, undefined],
    ['medium minimum width', box.fixed?.minWidth, {}, '104px'], ['large minimum width', box.fixed?.minWidth, { size: 'large' }, '128px'],
  ];
  const off = rows.flatMap(([what, b, more, want]) => { const got = holds(b, at(more)); return got.length === (want ? 1 : 0) && got[0] === want ? [] : [`${what}: ${got.join(' and ') || 'nothing'}, not ${want ?? 'nothing'}`]; });
  ok(off.length === 0, `#5993 WHICH SIZE: get_component says which size, state and icon side each of the button's tokens is for, and its minimum width (off: ${off.join('; ') || 'none'})`);
  // #6301: an agent built the house brand's button at 104px, the default setting's number, because the implementation
  // rule printed 88, 104 and 128. The widths below are typed from the two briefs (prism3 sets the multiplier to 1.75,
  // harbor leaves it), so the answer is checked against the brief and not against the projector.
  {
    const said = ['button', 'button-neutral', 'button-destructive'].map((id) => ({ id, line: readFileSync(resolve(HERE, `out/components/${id}.md`), 'utf8').split('\n').find((l) => /minimum width of its height/.test(l)) ?? '' }));
    const named = said.filter(({ line }) => (line.match(/\d+(\.\d+)?/g) ?? []).some((n) => n !== '8') || !/MCP server for the component and give it the brand/.test(line) || !/brand's own component contract/.test(line));
    ok(named.length === 0, `#6301 BRAND'S OWN WIDTH: each button's minimum-width rule gives no brand's numbers and says where the brand's own are (off: ${named.map((x) => `${x.id}: ${x.line}`).join('; ') || 'none'})`);
    const brands = JSON.parse(readFileSync(resolve(HERE, 'schema/example-brands.json'), 'utf8')) as Record<string, any>;
    for (const [id, want] of [['prism3', ['64px', '80px', '104px']], ['harbor', ['88px', '104px', '128px']]] as const) {
      const own = (await server.call('get_component', { id: 'button', brand: brands[id] })).structuredContent ?? {};
      const width = own.parts?.find((p: { part: string }) => p.part === 'container')?.fixed?.minWidth;
      const got = ['small', 'medium', 'large'].map((size) => holds(width, at({ size })).join());
      ok(got.join() === want.join(), `#6301 get_component with ${id}'s brand gives its own minimum widths, ${want.join(', ')} (got ${got.join(', ')})`);
    }
  }
  ok(/aria-disabled/.test(c.accessibility?.aria ?? '') && /Enter/.test(c.accessibility?.keyboard ?? ''), '#5993: get_component carries the accessibility rules (button: keyboard and ARIA)');
  const toast = (await server.call('get_component', { id: 'toast' })).structuredContent ?? {};
  ok(/role="status"/.test(toast.accessibility?.role ?? ''), `#5993: the toast's answer names its live region (${String(toast.accessibility?.role).slice(0, 60)})`);

  const big = (await server.call('get_component', { id: 'button', variant: { size: 'large', appearance: 'outline', state: 'hover' } }));
  const v = big.structuredContent ?? {};
  const only = v.parts?.find((p: { part: string }) => p.part === 'container');
  ok(only?.tokens?.paddingLeft === 'space.300' && only.tokens.stroke === 'color.interactive.primary.border.hover' && only.fixed?.minWidth === '128px'
    && v.variant?.leading === 'false' && !v.parts.some((p: { part: string }) => /Visual|focusRing|spinner/.test(p.part)) && big.content[0].text.length < 2_500,
    `#5993 ONE VARIANT: a large outline button on hover answers with its own tokens, no icon, ring or spinner, and the defaults it took, in ${big.content[0].text.length} characters (${JSON.stringify(v.parts?.map((p: { part: string }) => p.part))})`);
  // every component, at its default and at each value of each axis in turn: the two answers say the same thing
  const ids = ((await server.call('list_components', {})).structuredContent?.components ?? []).map((x: { id: string }) => x.id) as string[];
  const clash: string[] = [];
  let compared = 0;
  for (const id of ids) {
    const full = (await server.call('get_component', { id })).structuredContent ?? {};
    const base = (await server.call('get_component', { id, variant: {} })).structuredContent ?? {};
    const picks: Record<string, string>[] = [{}, ...Object.entries((full.variants ?? {}) as Record<string, unknown>).flatMap(([k, vs]) => (Array.isArray(vs) && k in (base.variant ?? {}) ? vs.map((x) => ({ [k]: x })) : [])),
      ...((full.states ?? []) as string[]).map((state) => ({ state }))];
    for (const pick of picks) {
      const r = await server.call('get_component', { id, variant: pick });
      if (r.isError) continue;   // a state in code only, refused by name above
      const one = r.structuredContent;
      for (const p of one.parts) for (const [bucket, props] of [['tokens', p.tokens], ['fixed', p.fixed ?? {}]] as const) for (const [prop, value] of Object.entries(props as Record<string, string>)) {
        compared++;
        const said = holds(full.parts.find((x: { part: string }) => x.part === p.part)?.[bucket]?.[prop], one.variant);
        if (said.length !== 1 || said[0] !== value) clash.push(`${id} ${JSON.stringify(pick)} ${p.part} ${prop}: ${value}, the full answer says ${said.join(' and ') || 'nothing'}`);
      }
    }
  }
  ok(ids.length > 50 && compared > 2_000 && clash.length === 0, `#5993: for every component, the one-variant answer and the full answer agree (${compared} values compared; off: ${clash.slice(0, 3).join('; ') || 'none'})`);
  // #6086 review: a part every variant has was dropped where it only isn't painted (a menu item's row, so no height or padding),
  // and a pick the defaults don't go with (a flush button, a disabled page number) answered with nothing. Typed from the specs.
  const one = async (id: string, variant: Record<string, string>) => (await server.callJson('get_component', { id, variant })).payload ?? {};
  const row = (await one('menu-item', {})).parts?.find((p: { part: string }) => p.part === 'row');
  const wallet = (await one('wallet-button', {})).parts?.map((p: { part: string }) => p.part) ?? [];
  ok(!!row?.tokens?.paddingLeft && !!row.tokens.minHeight && wallet.includes('container'), `#5993 ALWAYS THERE: a menu item at rest keeps its row, with its height and padding, and a wallet button its container (row ${JSON.stringify(row?.tokens)?.slice(0, 120)}; wallet button ${wallet.join(', ')})`);
  const flush = await one('button', { inset: 'flush' }), page = await one('pagination-item', { state: 'disabled' });
  const both = await server.callJson('get_component', { id: 'button', variant: { appearance: 'outline', inset: 'flush' } }), logo = await server.callJson('get_component', { id: 'provider-logo', variant: {} });
  ok(flush.variant?.appearance === 'text' && flush.variant.size === 'medium' && flush.parts?.[0]?.tokens?.paddingLeft === 'space.0'
    && page.variant?.state === 'disabled' && page.parts?.some((p: { tokens: Record<string, string> }) => p.tokens.ink || p.tokens.icon || p.tokens.fill)
    && both.isError && (both.payload?.errors ?? []).includes('variant.appearance takes text with the rest of this variant') && logo.isError && /takes no token/.test((logo.payload?.errors ?? []).join(' ')),
    `#5993 NEAREST VARIANT: a pick the defaults don't go with takes the nearest variant there is, and a pair that never goes together is refused, saying what does (flush: appearance ${flush.variant?.appearance}; outline and flush: ${JSON.stringify(both.payload?.errors)})`);
  const refusedAxis = await server.callJson('get_component', { id: 'button', variant: { size: 'huge', tone: 'x' } });
  ok(refusedAxis.isError && (refusedAxis.payload?.errors ?? []).join(' ').includes('medium, small, large') && /varies by: appearance/.test((refusedAxis.payload?.errors ?? []).join(' ')),
    `#5993: a variant the component doesn't have is refused, naming the ones it has (${JSON.stringify(refusedAxis.payload?.errors)})`);
  // #6284: a brand is passed for its values, so in the four modes most brands have, no component's answer leaves them out.
  // MUTATION: the motion left out after the values, not before → this line, naming `button` and `button-destructive`.
  const four = { id: 'four', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 }, controlShape: 'pill' };
  const lost: string[] = [];
  let held = 0;
  for (const id of ids) {
    const r = await server.call('get_component', { id, brand: four });
    const omitted: string[] = r.structuredContent?.omitted ?? [];
    if (r.isError || r.content[0].text.length > 25_000 || omitted.includes('values')) lost.push(`${id} (${omitted.join(', ')})`);
    else if (Object.keys(r.structuredContent?.values ?? {}).length > 0) held++;
  }
  ok(ids.length > 50 && held > 50 && lost.length === 0, `#6284: with a brand in four modes, no component leaves out the brand's values (${held} of ${ids.length} carry some; left out: ${lost.join('; ') || 'none'})`);
  // the ceiling holds for a brand with more modes than the default four, by leaving out what can be asked for another way
  const modes = Object.fromEntries(['a', 'b', 'c', 'd'].map((m) => [m, 1]));
  const many = { id: 'many', primary: { l: 0.5, c: 0.15, h: 250 }, neutral: { hue: 250, chroma: 0.01 }, customModes: Object.keys(modes).map((name) => ({ name, base: 'light' })) };
  const wide = await server.call('get_component', { id: 'button', brand: many });
  ok(wide.isError !== true && wide.content[0].text.length <= 25_000 && (wide.structuredContent?.omitted ?? []).includes('values') && !('values' in wide.structuredContent) && Array.isArray(wide.structuredContent.parts),
    `#5993: with eight modes the button still fits the 25,000 characters, and names what it left out (${wide.content?.[0]?.text?.length} characters, omitted ${JSON.stringify(wide.structuredContent?.omitted)})`);
}

// ── #6007: get_tokens, ONE TOKEN OR ONE GROUP ─────────────────────────────────────────────────────────────────────
// THE ORACLE is the committed emission of an example brand: `out/harbor.tokens.json` and `out/harbor.ai.json`, read off disk.
// BY-NAME MUTATIONS: read `value` from the light mode only → ONE TOKEN; drop the `siblings` branch → WRONG LAST PART; push an
// answer past the ceiling in place of `omitted` → SEVERAL AT ONCE.
{
  const brief = readFileSync(join(HERE, 'examples/harbor.design.md'), 'utf8');
  const brand = (await server.call('theme_from_brief', { brief, include: [] })).structuredContent?.derivedBrandInput;
  const ai = JSON.parse(readFileSync(join(HERE, 'out/harbor.ai.json'), 'utf8')) as { color: Record<string, { when_to_use: string; avoid_when: string; contrast_with: unknown }> };
  const tree = JSON.parse(readFileSync(join(HERE, 'out/harbor.tokens.json'), 'utf8')).hds;
  const ask = async (names: string[]) => (await server.call('get_tokens', { brand, names })) as { isError?: boolean; content: { text: string }[]; structuredContent?: { tokens: any[]; omitted?: string[] } };
  const palette = (ref: string): string => ref.replace(/^\{hds\.|\}$/g, '').split('.').reduce((n: any, k) => n?.[k], tree)?.$value;
  const leaf = tree.color.text.secondary, wantHex: Record<string, string> = { light: palette(leaf.$value), ...Object.fromEntries(['dark', 'hc-light', 'hc-dark'].map((m) => [m, palette(leaf.$extensions.prism3.modes[m].$value)])) };
  const [one, asCss] = (await ask(['color.text.secondary', '--hds-color-text-secondary'])).structuredContent?.tokens ?? [];
  ok(one?.name === 'color.text.secondary' && one.css === '--hds-color-text-secondary' && JSON.stringify(one.value) === JSON.stringify(wantHex) && Object.values(wantHex).every((h) => /^#[0-9a-f]{6}$/.test(h))
    && one.when_to_use === ai.color['text.secondary']!.when_to_use && one.avoid_when === ai.color['text.secondary']!.avoid_when && JSON.stringify(one.contrast_with) === JSON.stringify(ai.color['text.secondary']!.contrast_with).replace(/MUST clear/g, 'clear') && /^clear 4\.5:1 against/.test(one.contrast_with[0].requirement)
    && JSON.stringify(asCss) === JSON.stringify(one),
    `#6007 ONE TOKEN: its value in every mode, its CSS name and the brand's own guidance, by path or CSS name (value ${JSON.stringify(one?.value)}, want ${JSON.stringify(wantHex)})`);
  const group = await ask(['radius']);
  const radii = group.structuredContent?.tokens[0];
  ok(radii?.total === Object.keys(tree.radius).filter((k) => !k.startsWith('$')).length && radii.tokens.every((t: { value: string; use?: string }) => /px$/.test(t.value) && t.use) && group.content[0]!.text.length < 2_500,
    `#6007 A GROUP: radius lists every step with its value and one line on when to use it, in ${group.content[0]?.text.length} characters (${radii?.total} steps)`);
  // #6086 review: twenty tokens' line of use stopped at "e.g.". BY-NAME MUTATION: drop the lookbehind in `useOf` → this arm fails.
  const lines = (await ask(['color.text', 'color.icon', 'color.border'])).structuredContent?.tokens.flatMap((g) => g.tokens as { name: string; use: string }[]) ?? [];
  const cut = lines.filter((t) => /\b(?:e\.g|i\.e)\.$/.test(t.use));
  ok(lines.length > 30 && cut.length === 0 && radii.css === '--hds-radius-*', `#6007: no line of use stops at "e.g.", and a group gives its CSS names' prefix (cut: ${cut.map((t) => t.name).slice(0, 3).join(', ') || 'none'}; ${radii.css})`);
  const top = (await ask(['color'])).structuredContent?.tokens[0];
  ok(top?.groups?.['color.text'] > 5 && !top.tokens, `#6007: a group too big to list answers with its own groups and their sizes (${JSON.stringify(top?.groups)?.slice(0, 80)})`);
  const [state, none] = (await ask(['color.text.link.rest', 'banana'])).structuredContent?.tokens ?? [];
  ok(JSON.stringify(state?.nearest) === JSON.stringify(['default', 'hover', 'visited', 'focused', 'pressed'].map((x) => `color.text.link.${x}`)) && /no token or group/.test(none?.error ?? '') && none.groups.includes('space'),
    `#6007 WRONG LAST PART: link.rest answers with the link's real states, and a name that means nothing with the groups there are (${JSON.stringify(state?.nearest)})`);
  const lots = await ask(['color.text', 'color.icon', 'color.foreground', 'color.border', 'color.interactive.primary', 'color.interactive.neutral', 'color.interactive.destructive', 'type.body', 'space', 'radius', 'control.size', 'motion.duration', 'color.inverse.text', 'color.inverse.icon', 'color.inverse.foreground']);
  ok(lots.content[0]!.text.length <= 25_000 && (lots.structuredContent?.omitted ?? []).length > 0 && lots.structuredContent!.tokens.length + lots.structuredContent!.omitted!.length === 15,
    `#6007 SEVERAL AT ONCE: fifteen groups answer within 25,000 characters, and what didn't fit is named, not cut (${lots.content[0]!.text.length} characters, ${lots.structuredContent?.tokens.length} answered, ${lots.structuredContent?.omitted?.length} left out)`);
  const bad = await server.callJson('get_tokens', { brand, names: [] });
  ok(bad.isError && /requires `names`/.test(bad.payload?.error ?? ''), `#6007: get_tokens with no names is refused by name (${JSON.stringify(bad.payload?.error)})`);
}

// ── #4637 (owner decision B, 2026-12-16): THE REFERENCE BRAND, SCORED AND RESOLVED WITH NO BRIEF ───────────────────
// The reference brand has no design.md and no BrandInput, so `score_consumption` and `get_component` take its id,
// "ref-legacy", where a BrandInput goes. THE ORACLE IS THE COMMITTED EMISSION (docs/34): `out/ref-legacy.tokens.json`
// read off disk and walked by this block's own alias resolution, never the theme the server builds. A color leaf is its
// `hex` (or its `rgba()` written as #rrggbbaa); the first mode is `$value`, every other mode its `modes.<mode>.$value`.
// Typed here: the four modes, the root and the brand id.
{
  const REF_MODES = ['light', 'dark', 'hc-light', 'hc-dark'];
  const committed = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'out/ref-legacy.tokens.json'), 'utf8'));
  const node = (path: string): any => path.split('.').reduce((n: any, k) => n?.[k], committed);
  const hex8 = (v: unknown): unknown => {
    const m = typeof v === 'string' ? v.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/) : null;
    return m ? '#' + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, '0')).join('') + Math.round(+m[4] * 255).toString(16).padStart(2, '0') : v;
  };
  const resolveIn = (path: string, mode: string, hops = 0): unknown => {
    const n = node(path);
    if (!n || hops > 20) return undefined;
    const v = mode === REF_MODES[0] ? n.$value : (n.$extensions?.prism3?.modes?.[mode]?.$value ?? n.$value);
    const ref = typeof v === 'string' ? v.match(/^\{(.+)\}$/) : null;
    return ref ? resolveIn(ref[1], mode, hops + 1) : n.$type === 'color' ? hex8(n.$extensions?.prism3?.hex ?? v) : v;
  };

  const sc = await server.call('score_consumption', { brand: 'ref-legacy', refs: ['color.text.primary', 'color.text.not-a-role'], pairs: [{ fg: 'text.primary', bg: 'background.primary' }] });
  const con = sc.structuredContent?.consumption, ctr = sc.structuredContent?.contracts;
  ok(!sc.isError && node('refds.color.text.primary') !== undefined && con?.valid === 1 && JSON.stringify(con?.invented) === '["color.text.not-a-role"]',
    `#4637: score_consumption scores the reference brand by its id, "ref-legacy", with no BrandInput: a name its committed tokens hold is valid and an invented one is named (${sc.isError ? `refused: ${sc.content?.[0]?.text?.slice(0, 160)}` : JSON.stringify({ valid: con?.valid, invented: con?.invented })})`);
  ok(!sc.isError && ctr?.checked === REF_MODES.length && (ctr?.unresolved ?? []).length === 0 && ctr?.vacuous !== true,
    `#4637: score_consumption checks the reference brand's pairs in each of its ${REF_MODES.length} modes (${JSON.stringify({ checked: ctr?.checked, unresolved: ctr?.unresolved, vacuous: ctr?.vacuous })})`);

  const gc = await server.call('get_component', { id: 'button', brand: 'ref-legacy' });
  const view = gc.structuredContent ?? {};
  const values: Record<string, unknown> = view.values ?? {};
  const colorRefs = Object.keys(values).filter((k) => k.startsWith('color.')), otherRefs = Object.keys(values).filter((k) => !k.startsWith('color.'));
  const wrong: string[] = [];
  for (const ref of colorRefs) for (const m of REF_MODES) {
    const want = String(resolveIn(`refds.${ref}`, m) ?? '').toLowerCase(), got = String((values[ref] as Record<string, string>)?.[m] ?? '').toLowerCase();
    if (!want || got !== want) wrong.push(`${ref} ${m}: ${got || 'none'}, the committed tokens say ${want || 'nothing'}`);
  }
  for (const ref of otherRefs) {
    const want = JSON.stringify(resolveIn(`refds.${ref}`, REF_MODES[0])), got = JSON.stringify(values[ref]);
    if (want === undefined || got !== want) wrong.push(`${ref}: ${got}, the committed tokens say ${want}`);
  }
  ok(!gc.isError && view.brand?.id === 'ref-legacy' && view.brand?.root === 'refds' && JSON.stringify(view.brand?.modes) === JSON.stringify(REF_MODES)
    && colorRefs.length >= 10 && otherRefs.length >= 5 && wrong.length === 0,
    `#4637: get_component resolves the button for the reference brand by its id, and every value matches its committed tokens: ${colorRefs.length} colors in ${REF_MODES.length} modes and ${otherRefs.length} other tokens (brand ${JSON.stringify(view.brand ?? null)}; wrong: ${wrong.slice(0, 4).join('; ') || 'none'}${wrong.length > 4 ? ` and ${wrong.length - 4} more` : ''})`);

  // #4637 (review of #5478, should-fix 1): the view is resolved with the reference brand's own settings, not only its
  // values. The values arm above cannot see it, because the brand-neutral overlay roles exist in the reference tree too.
  // The oracle is the reference THEME's outline interaction, and a map typed here from what each setting binds on a
  // button's hover and press, never read off the export. BY-NAME MUTATION: in `mcp-components.ts`, resolve the reference
  // brand with `{}` in place of `{ theme: brand.theme }` → this arm fails (it binds `overlay.*`).
  {
    const OUTLINE_REFS: Record<string, { want: RegExp; not: RegExp }> = {
      'opaque-fill': { want: /^color\.interactive\.[a-z-]+\.hover-fill\.(hover|pressed)$/, not: /^color\.interactive\.[a-z-]+\.overlay\./ },
      'overlay-neutral': { want: /^color\.interactive\.[a-z-]+\.overlay\.(hover|pressed)$/, not: /^color\.interactive\.[a-z-]+\.hover-fill\./ },
    };
    const setting = refLegacyTheme().outlineInteraction;
    const rule = OUTLINE_REFS[setting];
    const refs = Object.keys(values);
    const want = rule ? refs.filter((r) => rule.want.test(r)) : [], stray = rule ? refs.filter((r) => rule.not.test(r)) : [];
    ok(!gc.isError && setting === 'opaque-fill' && want.length >= 2 && stray.length === 0,
      `#4637: get_component resolves the reference brand's button with its own outline interaction (${setting}): the hover and press bind ${want.join(', ') || 'nothing of it'}, and no ${setting === 'opaque-fill' ? 'overlay' : 'hover-fill'} role (stray: ${stray.join(', ') || 'none'})`);
  }

  const other = await server.callJson('score_consumption', { brand: 'aurora', refs: [] });
  const otherGet = await server.callJson('get_component', { id: 'button', brand: 'not-a-brand' });
  const named = (r: any, tool: string) => r.isError === true && r.payload?.error === `${tool} requires \`brand\`: a BrandInput object or "ref-legacy"`;
  ok(named(other, 'score_consumption') && named(otherGet, 'get_component'),
    `#4637: a brand id other than the reference brand's is refused, and the refusal names the one id a string may be (${JSON.stringify([other.payload?.error, otherGet.payload?.error])})`);
}

// ---------------------------------------------------------------- 4. SKILLS OVER MCP (#5293)
// The shipped skills, served so a connector user never uploads one. INDEPENDENCE (docs/34): the expected side is read
// here, on its own, and never through `mcp.ts`. SHIPPED is every folder under `skills/` that holds a SKILL.md, read
// from disk, not `ENGINE_SKILLS`, so a skill added to `skills/` and left out of the server fails by its name. Each
// served file is compared byte for byte with its committed file, and each digest is recomputed here with node:crypto.
// The entry's shape is checked against the MCP SDK's own `skillEntry` (the reference SEP-2640 implementation the
// figma-bridge serves through), built from the committed files, so the engine's hand-written frontmatter reader and
// digests are held to a second, independent derivation.
{
  const repo = resolve(HERE, '../..');
  const skillsDir = join(repo, 'skills');
  const SHIPPED = readdirSync(skillsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, 'SKILL.md'))).map((d) => d.name).sort();
  const committedFiles = (name: string): string[] => (readdirSync(join(skillsDir, name), { recursive: true }) as string[])
    .map((r) => r.split('\\').join('/')).filter((r) => !r.split('/').some((seg) => seg.startsWith('.')) && statSync(join(skillsDir, name, r)).isFile()).sort();
  const EXT = 'io.modelcontextprotocol/skills';

  const disco = (await server.reply(server.send('server/discover'))).result;
  const init = (await server.reply(server.send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'skills-probe', version: '1' } }))).result;
  ok(!!disco?.capabilities?.extensions?.[EXT] && !!init?.capabilities?.extensions?.[EXT] && !!disco?.capabilities?.resources,
    `skills: server/discover and initialize both declare the ${EXT} extension and resources`);

  const listed = (await server.reply(server.send('skills/list'))).result;
  ok(listed?.resultType === 'complete' && listed.ttlMs > 0 && (listed.cacheScope === 'public' || listed.cacheScope === 'private'),
    'skills: skills/list is a complete result with ttlMs + cacheScope');
  const entries: any[] = listed?.skills ?? [];
  const servedNames = entries.map((e) => e.frontmatter?.name);
  ok(SHIPPED.length >= 7, `skills: skills/ holds the shipped skills (${SHIPPED.length} found, ${SHIPPED.join(', ')})`);
  for (const name of SHIPPED) ok(servedNames.includes(name), `skills: shipped skill ${name} is served by skills/list`);
  for (const name of servedNames) ok(SHIPPED.includes(name), `skills: served skill ${name} is a shipped skill under skills/`);

  let sdkSkillEntry: ((n: string, f: Record<string, string>, o: { baseUri: string }) => Promise<any>) | undefined;
  try { sdkSkillEntry = (await import('@modelcontextprotocol/server/ext/skills')).skillEntry; }
  catch (e) { fails.push(`skills: cannot load the MCP SDK's skillEntry to check the entries against (run npm ci): ${(e as Error).message}`); }

  for (const name of SHIPPED) {
    const entry = entries.find((e) => e.frontmatter?.name === name);
    if (!entry) continue;   // already failed by name above
    const files = committedFiles(name);
    const servedUris = (entry.resources ?? []).map((r: any) => r.uri).sort();
    ok(JSON.stringify(servedUris) === JSON.stringify(files.map((f) => `skill://${name}/${f}`).sort()),
      `skills: ${name}'s entry lists every committed file of skills/${name}/ and nothing else (served ${servedUris.join(', ')})`);
    const committed: Record<string, string> = {};
    for (const f of files) {
      const uri = `skill://${name}/${f}`;
      const bytes = readFileSync(join(skillsDir, name, f));
      committed[f] = bytes.toString('utf8');
      const read = await server.reply(server.send('resources/read', { uri }));
      const text = read.result?.contents?.[0]?.text;
      ok(text === committed[f], `skills: served ${uri} is byte for byte its committed file skills/${name}/${f}`);
      const res = (entry.resources ?? []).find((r: any) => r.uri === uri);
      ok(res?.digest === `sha256:${createHash('sha256').update(bytes).digest('hex')}` && res?.size === bytes.length,
        `skills: ${uri}'s digest and size are those of its committed bytes`);
    }
    const got = (await server.reply(server.send('skills/get', { uri: `skill://${name}/SKILL.md` }))).result;
    ok(JSON.stringify(got?.skill) === JSON.stringify(entry), `skills: skills/get ${name} answers the entry skills/list carries`);
    if (sdkSkillEntry) {
      try {
        const ref = await sdkSkillEntry(name, committed, { baseUri: 'skill://' });
        const want = JSON.stringify({ uri: ref.uri, frontmatter: ref.frontmatter, resources: ref.resources });
        ok(JSON.stringify({ uri: entry.uri, frontmatter: entry.frontmatter, resources: entry.resources }) === want,
          `skills: ${name}'s served entry equals the MCP SDK's skillEntry for the committed files (frontmatter, digests, order)`);
      } catch (e) { fails.push(`skills: the MCP SDK refuses skills/${name} as a skill: ${(e as Error).message}`); }
    }
  }

  const ghost = await server.reply(server.send('skills/get', { uri: 'skill://no-such-skill/SKILL.md' }));
  ok(ghost.error?.code === -32602, 'skills: skills/get of an unserved uri → -32602');
  const ghostRead = await server.reply(server.send('resources/read', { uri: 'skill://prism3-theme/NOPE.md' }));
  ok(ghostRead.error?.code === -32602 && (ghostRead.error?.data as any)?.uri === 'skill://prism3-theme/NOPE.md',
    'skills: resources/read of a file no skill holds → -32602 naming the uri');
  const escape = await server.reply(server.send('resources/read', { uri: 'skill://prism3-theme/../../package.json' }));
  ok(!!escape.error, 'skills: resources/read cannot climb out of a skill folder');
  // An inherited key of the files map is not a file (#5503 review): each must be -32602, not a success with no text.
  for (const key of ['constructor', 'toString', '__proto__']) {
    const r = await server.reply(server.send('resources/read', { uri: `skill://prism3-theme/${key}` }));
    ok(r.error?.code === -32602, `skills: resources/read of skill://prism3-theme/${key} → -32602`);
  }
}

server.stop();

console.log(`\nPrism3 MCP suite: ${pass} passed, ${fails.length} failed`);

// Population floor — same reasoning as `test.ts`'s, and the same measurement: neutering `ok()` printed
// `0 passed, 0 failed` and the confident line below it, at exit 0 (#659). More exposed than `test.ts`
// here, because this suite drives a real subprocess over stdio: a transport that fails to hand back
// any response leaves every assertion unreached rather than failing, which is precisely the shape a
// count floor catches and an outcome check cannot. Loose for the same reason — see `MIN_ASSERTIONS`
// in `test.ts` for why a tracking pin would be worse than this.
const MIN_ASSERTIONS = 40;
if (pass + fails.length < MIN_ASSERTIONS) {
  console.log(`  ❌ only ${pass + fails.length} assertions ran, expected at least ${MIN_ASSERTIONS} — the harness or the transport collapsed, so "0 failed" means nothing.`);
  process.exitCode = 1;
}
if (fails.length) { fails.forEach((f) => console.log(`  ❌ ${f}`)); process.exitCode = 1; }
else if (pass + fails.length >= MIN_ASSERTIONS) console.log('  ✓ transport, 2026-07-28 conformance, and the agent journey all hold over real stdio');
