/**
 * The MCP server's `tools/list`, obtained the way a client obtains it (#1806).
 *
 * The prose gates (`lint-us-english.ts`, `lint-voice.ts`) scan shipped text, and the tool and argument
 * descriptions an agent reads on connecting are shipped text. They are not a file: `toolDefs` assembles
 * them at request time from `mcp.ts` and the inlined theme schema. So a source grep of `mcp.ts` is the
 * wrong surface twice over. It sees comments that never ship, and it misses prose that arrives from the
 * schema. This spawns the real server over stdio, as `mcp-test.ts` does, sends one `tools/list`, and
 * returns what came back.
 *
 * Only the ACQUISITION is shared between the two gates, never a rule: each gate applies its own rules to
 * the result and asserts, with its own literal list of tool names, that the surface was represented. A
 * failure here is a verdict (`error`), never an empty list, so a server that stops answering makes both
 * gates blind rather than clean.
 *
 * WHY `servedStrings` AND NOT THE JSON TEXT (#1806 review). The first cut ran the rules over
 * `JSON.stringify(tool, null, 2)`. JSON escapes a newline inside a string as the two characters `\n`,
 * so the word after it starts with `n` glued to it (`\nSimply` reads as `nSimply`) and every
 * word-boundary rule missed it: measured, a description with `\nSimply` and `\nMUST NOT` caught 1 of 3,
 * and `\nprogramme` passed the US-English rules. So the gates now walk the PARSED reply and scan each
 * string on its own, values AND keys, reporting its JSON path. The file scans of `.json` close the same blind
 * spot by blanking the escape (`maskEscapes` in `prose-rules.ts`, #1874).
 *
 * SINCE #1875 the same process also answers `tools/call`: each tool's result and its refusals (`CALLS`), because an
 * agent reads that text too. It is one spawn for both, so the gates pay for no second server start.
 *
 * THE SPAWN. Under `tsx` (how every gate runs), `process.execArgv` carries tsx's loader flags, so this
 * starts ONE node process with them rather than `npx tsx`, which forks a node under a node: a
 * `spawnSync` timeout kills only the direct child, and the grandchild would be orphaned. Outside tsx it
 * falls back to `npx tsx`, the command `mcp-test.ts` uses. tsx is not a repo dependency (CI fetches it
 * with `npx --yes tsx@4`), so its path cannot be named here directly.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type ServedTool = { name: string; [k: string]: unknown };
export type Served = { tools: ServedTool[]; calls: ServedCall[] } | { error: string };
export type ServedCall = { label: string; payload: unknown };

const ID = 'prose-gate-tools-list';
const BRAND = { id: 'acme', primary: { l: 0.55, c: 0.18, h: 265 }, neutral: { hue: 'cool', chroma: 0.01 } };
const NOT_A_BRAND = { id: 'acme' };
/** Passes the schema and is refused when the modes resolve (#2159): the engine's own sentence. */
const REFUSED_BRAND = { ...BRAND, overrides: { light: { 'text.primary': { palette: 'neutral', step: '333' } } } };

/** A file in the server's throwaway directory, so an export aimed at it is refused by the disk. */
const A_FILE = 'a-file';

/** THE CALLS (#1875): what an agent gets back from each tool, success and refusal, so the prose it reads is scanned too.
 *  `want` is what the reply must be: a result, a refusal the tool returns, or a protocol error. A reply of another kind
 *  is an error here, so a call that stops exercising its path cannot leave the scan reading nothing. */
const CALLS: readonly { tool: string; args: Record<string, unknown>; want: 'result' | 'refusal' | 'protocol' }[] = [
  { tool: 'list_levers', args: {}, want: 'result' },
  { tool: 'list_levers', args: { describe: ['neutral'] }, want: 'result' },
  { tool: 'list_levers', args: { describe: [] }, want: 'refusal' },
  { tool: 'list_levers', args: { describe: ['nope'] }, want: 'refusal' },
  { tool: 'list_levers', args: { summary: 'yes' }, want: 'refusal' },
  { tool: 'list_levers', args: { nope: 1 }, want: 'refusal' },
  { tool: 'validate_brand', args: { brand: BRAND }, want: 'result' },
  { tool: 'validate_brand', args: { brand: NOT_A_BRAND }, want: 'result' },
  { tool: 'theme_brand', args: { brand: BRAND }, want: 'result' },
  { tool: 'theme_brand', args: { brand: NOT_A_BRAND }, want: 'refusal' },
  { tool: 'theme_brand', args: { brand: REFUSED_BRAND }, want: 'refusal' },
  { tool: 'theme_from_brief', args: { brief: '---\nid: acme\nprimary: { l: 0.55, c: 0.18, h: 265 }\nneutral: { hue: cool, chroma: 0.01 }\n---\nA calm brand.' }, want: 'result' },
  { tool: 'theme_from_brief', args: {}, want: 'refusal' },
  { tool: 'theme_from_brief', args: { brief: 'no fence' }, want: 'refusal' },
  { tool: 'score_consumption', args: { brand: BRAND, refs: ['color.text.primary'], pairs: [{ fg: 'color.text.primary', bg: 'color.background.primary' }] }, want: 'result' },
  { tool: 'score_consumption', args: { refs: [] }, want: 'refusal' },
  { tool: 'score_consumption', args: { brand: BRAND }, want: 'refusal' },
  { tool: 'score_consumption', args: { brand: BRAND, refs: [null], pairs: [null, { fg: 1, bg: 1, kind: 'heading' }] }, want: 'refusal' },
  { tool: 'export_theme', args: { brand: BRAND, outDir: './tokens' }, want: 'result' },
  { tool: 'export_theme', args: { brand: BRAND, outDir: '/tokens' }, want: 'refusal' },
  { tool: 'export_theme', args: { brand: BRAND, outDir: './tokens', include: ['nope'] }, want: 'refusal' },
  { tool: 'export_theme', args: { brand: BRAND, outDir: './tokens', include: 'tokens' }, want: 'refusal' },   // "must be an array"
  { tool: 'export_theme', args: { brand: BRAND, outDir: `./${A_FILE}` }, want: 'refusal' },   // "write failed: "
  { tool: 'export_theme', args: { brand: { ...BRAND, id: 'CON' }, outDir: './tokens' }, want: 'refusal' },
  { tool: 'list_components', args: {}, want: 'result' },
  { tool: 'get_component', args: { id: 'button' }, want: 'result' },
  { tool: 'get_component', args: { id: 'button', variant: { size: 'large' } }, want: 'result' },
  { tool: 'get_component', args: {}, want: 'refusal' },
  { tool: 'get_component', args: { id: 'buton' }, want: 'refusal' },
  { tool: 'get_component', args: { id: 'button', variant: 'large' }, want: 'refusal' },
  { tool: 'get_component', args: { id: 'button', variant: { size: 'huge' } }, want: 'refusal' },
  { tool: 'get_tokens', args: { brand: BRAND, names: ['radius', 'color.text.secondary', 'color.text.nope', 'nope'] }, want: 'result' },
  { tool: 'get_tokens', args: { brand: BRAND, names: [] }, want: 'refusal' },
  { tool: 'no_such_tool', args: {}, want: 'protocol' },
];

/** Refusals `mcp.ts` writes that no call here can reach. Named, and an entry that IS reached fails. A host or a failed
 *  build can still send most of them, so their fixed wording is read from the source and scanned with the replies. */
const UNREACHABLE: readonly string[] = [
  'export_theme is unavailable: ',   // the stdio server always grants the filesystem
  'export_theme cannot write "css" here: ',   // …and the CSS build
  'could not build the token CSS: ',   // needs the CSS build to throw
  'list_levers `summary` must be true or false',   // the argument check answers first
  'Unknown tool: ',   // the protocol error answers first
];

/** The fixed wording of each `text({ error: … })` refusal in `mcp.ts`, every piece between its `${…}`: the independent side of "every refusal was
 *  driven". Read from the source, never from `CALLS`, so a refusal added there with no call here fails by its own words. */
export const refusalTexts = (src: string): string[][] =>
  [...src.matchAll(/text\(\{ error: (?:'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`)/g)].flatMap((m) => {
    const fixed = (m[1] !== undefined ? [m[1]] : m[2]!.split(/\$\{[^}]*\}?/)).map((t) => t.replace(/\\(.)/g, '$1'));
    const worded = fixed.filter((t) => /[a-z]{4}/i.test(t));
    return worded.length ? [worded] : [];
  });

export const servedToolsList = (repo: string): Served => {
  const line = (m: Record<string, unknown>): string => JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n';
  const request = line({ id: ID, method: 'tools/list' })
    + CALLS.map((c, i) => line({ id: i, method: 'tools/call', params: { name: c.tool, arguments: c.args } })).join('');
  // stdin closes after the last request, so the server answers and exits on its own.
  const server = join(repo, 'packages/engine/mcp.ts');
  const underTsx = process.execArgv.some((a) => /[\\/]tsx[\\/]/.test(a));
  const [cmd, args] = underTsx ? [process.execPath, [...process.execArgv, server]] : ['npx', ['tsx', server]];
  // `export_theme` writes under the working directory, so the server runs in a throwaway one.
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'p3-prose-mcp-'));
  try {
    writeFileSync(join(cwd, A_FILE), '');
    const run = spawnSync(cmd, args, { cwd, input: request, encoding: 'utf8', timeout: 120_000, maxBuffer: 64 * 1024 * 1024 });
    if (run.error) return { error: `the MCP server did not run (${run.error.message})` };
    const replies = run.stdout.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      try { return JSON.parse(l); } catch { return undefined; }
    });
    const reply = replies.find((m) => m?.id === ID);
    if (!reply) return { error: `no reply to tools/list (exit ${run.status}; stderr: ${run.stderr.trim().slice(0, 300)})` };
    if (reply.error) return { error: `tools/list returned RPC error ${reply.error.code}: ${reply.error.message}` };
    const tools = reply.result?.tools;
    if (!Array.isArray(tools)) return { error: 'the tools/list reply carried no tools array' };

    const calls: ServedCall[] = [];
    for (const [i, c] of CALLS.entries()) {
      const label = `${c.tool}(${JSON.stringify(c.args).slice(0, 60)})`;
      const r = replies.find((m) => m?.id === i);
      const got = !r ? 'nothing' : r.error ? 'protocol' : r.result?.isError === true ? 'refusal' : 'result';
      if (got !== c.want) return { error: `tools/call ${label} answered with ${got === 'nothing' ? 'nothing' : `a ${got}`}, expected a ${c.want}` };
      let payload: unknown = r.error;
      if (!r.error) { try { payload = JSON.parse(r.result.content[0].text); } catch { return { error: `tools/call ${label} returned text that is not JSON` }; } }
      calls.push({ label, payload });
    }
    const uncalled = tools.map((t: ServedTool) => t.name).filter((n: string) => !['result', 'refusal'].every((w) => CALLS.some((c) => c.tool === n && c.want === w))
      && !(CALLS.some((c) => c.tool === n) && ['validate_brand', 'list_components'].includes(n)));   // neither has a refusal of its own
    if (uncalled.length) return { error: `tools/call is not driven for ${uncalled.join(', ')}: add a call that succeeds and one that is refused to CALLS in mcp-served.ts` };
    const said = calls.flatMap((c) => servedStrings({ name: c.label, payload: c.payload })).map((s) => s.text).join('\n');
    const refusals = refusalTexts(readFileSync(server, 'utf8'));
    const texts = [...new Set(refusals.map((r) => r[0]!))];
    if (texts.length < 15) return { error: `only ${texts.length} refusal wording(s) read from mcp.ts, expected 15 or more: the reader no longer matches how they are written` };
    const silent = texts.filter((t) => !UNREACHABLE.some((u) => t.startsWith(u)) && !said.includes(t));
    if (silent.length) return { error: `no call reaches the refusal(s) ${silent.map((t) => `"${t}"`).join(', ')}: add one to CALLS in mcp-served.ts` };
    const stale = UNREACHABLE.filter((u) => !texts.some((t) => t.startsWith(u)));
    if (stale.length) return { error: `UNREACHABLE in mcp-served.ts names ${stale.map((t) => `"${t}"`).join(', ')}, which mcp.ts no longer writes: remove it` };
    const reached = UNREACHABLE.filter((u) => said.includes(u) && u !== 'Unknown tool: ');
    if (reached.length) return { error: `UNREACHABLE in mcp-served.ts names ${reached.map((t) => `"${t}"`).join(', ')}, which a call now reaches: remove it` };
    for (const pieces of refusals) if (UNREACHABLE.some((u) => pieces[0]!.startsWith(u))) calls.push({ label: `mcp.ts refusal no call reaches: "${pieces[0]!.slice(0, 40)}"`, payload: { error: pieces } });
    return { tools, calls };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
};

/** Every string in a served tool, values and keys, each with its JSON path (`theme_from_brief.inputSchema.
 *  properties.brief.description`; a key reports as `….properties.brief (key)`). The gates run their rules
 *  on each string alone, never on serialized JSON: see the header on `\n`. */
export const servedStrings = (tool: ServedTool): { path: string; text: string }[] => {
  const out: { path: string; text: string }[] = [];
  const walk = (node: unknown, path: string): void => {
    if (typeof node === 'string') { out.push({ path, text: node }); return; }
    if (Array.isArray(node)) { node.forEach((v, i) => walk(v, `${path}[${i}]`)); return; }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        out.push({ path: `${path}.${k} (key)`, text: k });
        walk(v, `${path}.${k}`);
      }
    }
  };
  walk(tool, String(tool.name));
  return out;
};

/**
 * The desktop bridge's connect note, as served (#3300): the `instructions` string in the reply to `initialize`, which
 * an agent reads before its first command. Shipped prose, so both prose gates scan it. Obtained the way a client
 * obtains it, by spawning `tools/figma-bridge/server.ts` over stdio, for the reason the header gives for `tools/list`:
 * the constant's source line is not what ships. The bridge also binds a loopback port and keeps a pairing secret, so it
 * is started on a free port (`--port 0`) with a throwaway secret file, never the owner's.
 */
export const servedBridgeInstructions = (repo: string): { text: string } | { error: string } => {
  const ID = 'prose-gate-bridge-initialize';
  const request = JSON.stringify({ jsonrpc: '2.0', id: ID, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'prose-gate', version: '1' } } }) + '\n';
  const server = join(repo, 'tools/figma-bridge/server.ts');
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-prose-bridge-'));
  const flags = ['--port', '0', '--config', join(dir, 'figma-bridge.json')];
  const underTsx = process.execArgv.some((a) => /[\\/]tsx[\\/]/.test(a));
  const [cmd, args] = underTsx ? [process.execPath, [...process.execArgv, server, ...flags]] : ['npx', ['tsx', server, ...flags]];
  try {
    const run = spawnSync(cmd, args, { cwd: repo, input: request, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024 });
    if (run.error) return { error: `the bridge did not run (${run.error.message})` };
    const reply = run.stdout.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      try { return JSON.parse(l); } catch { return undefined; }
    }).find((m) => m?.id === ID);
    if (!reply) return { error: `no reply to initialize (exit ${run.status}; stderr: ${run.stderr.trim().slice(0, 300)})` };
    if (reply.error) return { error: `initialize returned RPC error ${reply.error.code}: ${reply.error.message}` };
    const text = reply.result?.instructions;
    if (typeof text !== 'string' || !text.trim()) return { error: 'the initialize reply carried no instructions' };
    return { text };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
