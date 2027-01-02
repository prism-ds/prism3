/**
 * Prism3 engine — MCP adapter (docs/08 §5, roadmap C: "an agent themes Prism3").
 *
 * An agent-callable surface over the pure core. **Dependency-free JSON-RPC 2.0 over
 * stdio** — deliberately NO `@modelcontextprotocol/sdk`: MCP is JSON-RPC plus a small
 * method set (`server/discover` / `tools/list` / `tools/call`, and `initialize` for
 * older clients), so we own the transport the same way the engine owns its YAML parser
 * and colour math. Owning it also meant the 2026-07-28 migration was a day's work in one
 * file rather than an SDK upgrade across a dependency tree. Keeps the
 * no-`npm install` invariant (docs/07 §3) and fits the "pure core, hosts at the edges"
 * posture (docs/15): this file is an **I/O SHELL** — `node:` is allowed here, the pure
 * core (`theme`/`tree`/`modes`/`ai-metadata`/`levers`) is imported and never modified.
 *
 * The request handler `handleRpc` + `callTool` are PURE and unit-tested directly; only
 * the stdio read/write loop behind `isMain` touches the process. Tools:
 *
 *   • list_levers      — the lever manifest: what an agent can turn (labels, groups, knob
 *                        types, enums, defaults, ranges). The presentation catalogue, the
 *                        same one the plugin + playground render from (continuity by source).
 *                        With `describe`, the named fields' full schema prose, which the
 *                        inline `theme_brand` schema summarizes (#1760).
 *   • get_tokens       — one token's entry, or a group's list, for a brand (#6007, `mcp-tokens.ts`).
 *   • theme_brand      — a `BrandInput` (shape = `schema/theme-schema.json`) → the DTCG token
 *                        tree + `.ai.json` agent metadata + per-mode contrast-contract results
 *                        + the decisions log. The generate-and-verify payoff over one call.
 *   • theme_from_brief — the same generate-and-verify payoff, from a design.md brief (YAML
 *                        frontmatter + prose) instead of a hand-assembled BrandInput.
 *   • score_consumption — scores an agent's generated output against a brand's token system:
 *                         invented-token rate, primitive-leak rate, contrast-contract compliance.
 *   • export_theme     — generates a brand and WRITES its artifacts (tokens.json, ai-metadata.json,
 *                        figma/, and on request the component-defs export, #3425) to a directory, returning a
 *                        manifest rather than the content.
 *   • validate_brand   — a `BrandInput` → schema errors and the engine's input refusals (or ok), without generating.
 *
 * Skills: the shipped skills under `skills/`, served over MCP (`skills/list`, `skills/get`, `resources/read` of
 * `skill://…`), each from its committed folder (#5293, `ENGINE_SKILLS`).
 *
 * The knob CATALOGUE derives from the lever manifest (list_levers); the input SHAPE is
 * `theme-schema.json` (the manifest is presentation, the schema is the precise OKLCH-aware
 * validation half — a `control:'color'` lever is an OKLCH object, not a string).
 *
 * PROTOCOL: speaks `2026-07-28` (stateless — version + client capabilities arrive per
 * request in `_meta`; `server/discover` replaces the handshake) AND `2024-11-05` (the
 * `initialize` handshake, kept so pinned clients keep working). See PROTOCOL_VERSIONS.
 *
 * Run: `npx tsx packages/engine/mcp.ts`  (speaks MCP over stdin/stdout; point a client at it).
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, lstatSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { writeFailure } from './fs-errors';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { brandTheme, BrandInput, type Theme } from './theme';
import { buildTree, FAILS_SCHEMA, validateBrandInput, windowsInvalidName } from './emit-dtcg';
import { refLegacyTheme, REFERENCE_BRAND } from './ref-legacy-fixture';
import { buildOverlaySet, isScriptFile, mediaOverlayFiles, treeBrands } from './emit-dtcg-overlay';
import { addBrand, brandModeSlug, droppedSet, type BrandModes } from './brand-mode';
import type { BrandInputAuthored } from './theme-types';
import { buildAiMetadata } from './ai-metadata';
import { buildLeverManifest, type Lever } from './levers';
import { figmaArtifacts } from './emit-figma';
import { scoreConsumption, scoreContractCompliance, UsedPair } from './eval';
import { floorRatio } from './color';
import { contrastChecks, type ModeResult } from './modes';
import { parseDesignMd } from './design-md';
import { parseStandardDesignMd, isStandardDesignMd, standardToBrandInput } from './standard-design-md';
import { ENGINE_VERSION } from './version';
import { componentDefsFileNames, exportComponentDefs, toSpecsComponents } from './component-defs-export';
import { componentDefs } from './components/index';
import { webThemeHandoff, shadcnFiles, tailwindFiles, lightOnlyNote } from './web-themes';
import { buildBrandCss, brandCssPath } from './brand-css';
import { listComponents, getComponent, variantErrors, combinationErrors } from './mcp-components';
import { tokenLookup, type TokenAnswer } from './mcp-tokens';
import { BUILD_IDENTITY } from './build-identity';
import { nearestComponents } from './mcp-components';
import { isEntry } from './entry-point';

// Reads the shared constant rather than restating it: a hardcoded duplicate is exactly how a
// server ends up reporting a version the artifacts it emits do not agree with.
// #3698 R1: the BUILD identity, `<ENGINE_VERSION>+pending.<n>` between folds and the plain version at one, so two servers
// on one ENGINE_VERSION with different code report differently. The trees and exports it writes carry the same value.
export const SERVER_INFO = { name: 'prism3-engine', version: BUILD_IDENTITY };

/** Protocol revisions this server speaks, newest first.
 *
 *  `2026-07-28` made MCP STATELESS: the `initialize` / `notifications/initialized` handshake and
 *  `ping` were removed, every request carries its protocol version and client capabilities in `_meta`,
 *  and `server/discover` became a MUST. `2024-11-05` is kept because dropping it would break any
 *  client pinned to the handshake, and the two cost one branch to support side by side.
 *
 *  DUAL SUPPORT, concretely: `initialize` and `ping` still answer (they are simply absent from the
 *  newer spec, not forbidden), while `server/discover`, `resultType`, the `_meta` envelope and the
 *  `tools/list` cache hints are added unconditionally — a `2024-11-05` client ignores fields it does
 *  not know, so there is no need to branch the RESPONSE shape on the negotiated version. */
export const PROTOCOL_VERSIONS = ['2026-07-28', '2024-11-05'] as const;
export const LATEST_PROTOCOL_VERSION = PROTOCOL_VERSIONS[0];
/** What `initialize` answers when the client asks for a version this server does not speak (#1867).
 *  A client that sends `initialize` is on a pre-2026 revision, because `2026-07-28` removed the
 *  handshake. So the answer is the newest HANDSHAKE revision we speak, never `2026-07-28`: Claude Code
 *  asks for `2025-11-25`, and answering `2026-07-28` made it refuse to connect. */
export const HANDSHAKE_PROTOCOL_VERSION = '2024-11-05';
/** The `initialize` answer for a client that asked for `want`: echoed when it is a handshake revision
 *  this server speaks, otherwise HANDSHAKE_PROTOCOL_VERSION, never `2026-07-28` (#1867). The Figma bridge
 *  answered by this rule from #3109, after its own copy of the old fallback made Claude Code refuse it; since
 *  #4646 step 1 it has its own list, which adds `2025-11-25` for Tasks (`negotiateBridgeHandshake`). Both
 *  servers are held to the literal answers in `mcp-handshake-probes.ts`, which never include `2026-07-28`. */
export const negotiateHandshakeVersion = (want: unknown): string =>
  typeof want === 'string' && want !== LATEST_PROTOCOL_VERSION && (PROTOCOL_VERSIONS as readonly string[]).includes(want) ? want : HANDSHAKE_PROTOCOL_VERSION;

/** `_meta` keys the 2026-07-28 revision defines. Spelled out rather than string-literalled at each
 *  use so a typo cannot silently produce an unread field. */
export const META = {
  protocolVersion: 'io.modelcontextprotocol/protocolVersion',
  clientInfo: 'io.modelcontextprotocol/clientInfo',
  clientCapabilities: 'io.modelcontextprotocol/clientCapabilities',
  serverInfo: 'io.modelcontextprotocol/serverInfo',
} as const;

/** Error codes. `-32020`–`-32099` is the range the 2026-07-28 spec reserved for itself; `-32000`–
 *  `-32019` stays implementation-defined. The three below were renumbered by that revision. */
export const ERR = {
  headerMismatch: -32020,
  missingRequiredClientCapability: -32021,
  unsupportedProtocolVersion: -32022,
} as const;

/** Server capabilities, shared by `initialize` and `server/discover` so the two can never disagree.
 *  `listChanged: false` is stated rather than omitted: this tool set is a static array, so the honest
 *  answer is that it never changes — and a client can then skip opening a subscription for it. */
export const CAPABILITIES = {
  tools: { listChanged: false },
  // #5293: the skill files are read through `resources/read`, so the server declares resources. It lists none: each
  // file is reached from its skill's entry (`skills/list`), the way the SDK's skills extension serves them.
  resources: { listChanged: false },
  extensions: { 'io.modelcontextprotocol/skills': {} },
  // #5170: one start-here prompt (`prompts/list`, `prompts/get`). Static, so it never changes.
  prompts: { listChanged: false },
};

/** #5170, #6007: what a client sees on connect, so it knows which call to make first: building UI, then authoring a brand,
 *  since most agents hold a brand already. DRAFT (#6007): the owner approves this wording on the PR. Served as `instructions` by `initialize` and `server/discover`, and as the body of the
 *  `start-here` prompt, so the three can never disagree. The names it uses are checked against `tools/list` and
 *  `skills/list` by `mcp-test.ts`. */
export const INSTRUCTIONS = 'To build UI for a brand: read `skill://prism3-build-ui/SKILL.md`, then use `list_components`, `get_component` for each component you place and `get_tokens` for any other token, and check what you wrote with `score_consumption`. To author a brand: call `list_levers`, then `theme_brand` with a BrandInput or `theme_from_brief` with a design.md.';
/** DRAFT (#5170): the prompt's name and description. */
export const START_PROMPT = { name: 'start-here', description: 'Which calls to make to build UI for a brand, and which to make to author one.' } as const;

/**
 * SKILLS OVER MCP (#5293, SEP-2640). The shipped skills an agent reads to work with Prism3, served so a connector user
 * never uploads one (owner direction, 2026-12-11). Each is read from its committed folder under `skills/` when the
 * server starts, never a second copy, so `lint-skills.ts` stays the one gate on what they say.
 *
 * The extension's methods are answered here by hand, like the rest of this server (no SDK, see the header):
 * `skills/list`, `skills/get {uri}`, and `resources/read` of `skill://<name>/<path>` for each file of a skill. An
 * entry carries the `SKILL.md` frontmatter, and every file's URI, `sha256:` digest and byte size, the shape the
 * figma-bridge serves through the SDK (#4646 step 2, `BRIDGE_SKILLS` in `tools/figma-bridge/server.ts`).
 *
 * The list is explicit, not every folder under `skills/`, so a new skill is served by a decision. `mcp-test.ts`
 * reads `skills/` on its own and fails by name when a shipped skill is missing here, or a served file differs from
 * its committed bytes.
 */
export const ENGINE_SKILLS = ['prism3-theme', 'prism3-build-ui', 'prism3-motion', 'prism3-rebind', 'prism3-build-screens', 'prism3-bridge', 'prism3-build-component'] as const;
export const SKILL_BASE = 'skill://';
export const SKILLS_CACHE = { ttlMs: 3_600_000, cacheScope: 'public' } as const;
export type SkillEntry = {
  uri: string;
  frontmatter: Record<string, string>;
  resources: { uri: string; digest: string; size: number }[];
};
/** A served skill: its entry and its files' text, by path under the skill's folder. */
export type ServedSkill = { entry: SkillEntry; files: Record<string, string> };

/** The frontmatter of a `SKILL.md`, as JSON. Reads the subset the shipped skills use: top-level `key: value` lines,
 *  plain scalars that continue on indented lines, double- or single-quoted strings, `>`/`>-` folded and `|`/`|-`
 *  literal blocks, and `#` comments. Anything else throws, so a skill it cannot read is not served (and the
 *  served-skill check fails by name) rather than served with a wrong description. */
export const readSkillFrontmatter = (text: string): Record<string, string> => {
  if (!text.startsWith('---\n')) throw new Error('SKILL.md must begin with a "---" line');
  const end = text.indexOf('\n---\n', 3);
  if (end < 0) throw new Error('SKILL.md frontmatter has no closing "---" line');
  const lines = text.slice(4, end).split('\n');
  const out: Record<string, string> = {};
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(#.*)?$/.test(line)) continue;
    const m = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/.exec(line);
    if (!m) throw new Error(`frontmatter line ${i + 2} is not a top-level "key: value": ${line}`);
    const [, key, rawValue = ''] = m;
    // The indented lines that follow belong to this key.
    const more: string[] = [];
    while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || (lines[i + 1].trim() === '' && /^\s+\S/.test(lines[i + 2] ?? '')))) more.push(lines[++i]);
    const value = rawValue.trim();
    const block = /^([>|])([-+]?)$/.exec(value);
    if (block) {
      const indent = /^\s*/.exec(more[0] ?? '')![0].length;
      const body = more.map((l) => l.slice(indent).trimEnd());
      // Folded: lines join with a space, and an empty line is a line break. Literal: lines keep their breaks.
      let joined = '';
      if (block[1] === '|') joined = body.join('\n');
      else body.forEach((l, k) => { joined += l === '' ? '\n' : (k === 0 || body[k - 1] === '' ? '' : ' ') + l; });
      out[key] = block[2] === '-' ? joined : `${joined}\n`;
    } else if (value.startsWith('"')) {
      if (more.length) throw new Error(`frontmatter key "${key}": a quoted string on several lines is not read`);
      out[key] = JSON.parse(value) as string;
    } else if (value.startsWith("'")) {
      if (more.length || !value.endsWith("'")) throw new Error(`frontmatter key "${key}": a quoted string on several lines is not read`);
      out[key] = value.slice(1, -1).replace(/''/g, "'");
    } else {
      if (/^[[{&*!%@`]/.test(value)) throw new Error(`frontmatter key "${key}": a flow collection, anchor or tag is not read`);
      out[key] = [value, ...more.map((l) => l.trim())].filter((s) => s !== '').join(' ').replace(/\s+#.*$/, '');
    }
  }
  return out;
};

const MIME: Record<string, string> = { md: 'text/markdown', js: 'text/javascript', json: 'application/json' };
export const skillMimeType = (path: string): string => MIME[path.slice(path.lastIndexOf('.') + 1)] ?? 'text/plain';

/** One skill's entry from its files (path under the folder → text). `sha256` is injected so this stays pure. */
export const skillEntry = (name: string, files: Record<string, string>, sha256: (text: string) => string): SkillEntry => {
  const manifest = files['SKILL.md'];
  if (manifest === undefined) throw new Error(`skills/${name} has no SKILL.md`);
  const frontmatter = readSkillFrontmatter(manifest);
  if (frontmatter.name !== name) throw new Error(`skills/${name}/SKILL.md names itself "${frontmatter.name}"`);
  if (!frontmatter.description) throw new Error(`skills/${name}/SKILL.md has no description`);
  const resources = Object.keys(files).map((path) => ({
    uri: `${SKILL_BASE}${name}/${path}`, digest: `sha256:${sha256(files[path])}`, size: new TextEncoder().encode(files[path]).length,
  })).sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : 0));
  return { uri: `${SKILL_BASE}${name}/SKILL.md`, frontmatter, resources };
};

export type RpcId = number | string | null;
export type RpcRequest = { jsonrpc?: string; id?: RpcId; method: string; params?: any };
export type RpcResponse = { jsonrpc: '2.0'; id: RpcId; result?: unknown; error?: { code: number; message: string; data?: unknown } };
type ToolResult = { content: { type: 'text'; text: string }[]; structuredContent?: unknown; isError?: boolean };

/** The BrandInput fields that are NOT levers, derived from the schema so it cannot drift again.
 *
 *  The lever manifest is a UI PRESENTATION catalogue — labels, groups, knob types, ranges — and it is
 *  right to omit things that are not knobs. The MCP adapter reused it as if it were the API contract,
 *  which is a different job: measured, `list_levers` advertised 21 of the schema's 33 top-level fields.
 *  The 12 it never mentioned included REQUIRED `id` and the whole per-mode override layer (`overrides`,
 *  `modeAnchors`, `modeLevers`). An agent following this tool's own instruction — "call this first to
 *  learn what theme_brand accepts" — produced an input that failed validation on the missing `id`.
 *
 *  Derived by DIFFING the schema against the manifest rather than hand-listing, so a field added to
 *  either side shows up here automatically. `test.ts` asserts the union is total. */
export const nonLeverFields = (brandSchema: unknown, leverKeys: Set<string>): Array<Record<string, unknown>> => {
  const props = ((brandSchema as { properties?: Record<string, { type?: unknown; description?: string; enum?: unknown }> }).properties) ?? {};
  const required: string[] = ((brandSchema as { required?: string[] }).required) ?? [];
  return Object.entries(props)
    .filter(([k]) => !leverKeys.has(k))
    // `enum` is carried through (#471). It was dropped, so `list_levers` could describe a closed set
    // in prose but never name its members — an agent learning that `personality` takes "traits", or
    // `modes` takes "appearance modes", still had to go read `theme_brand`'s inlined schema to find
    // out which. The values are the discoverable part; a description that lists them in sentences is
    // a catalogue an agent has to parse. Item-level enums (arrays) count: that is where the values
    // actually live for both of those fields.
    .map(([k, v]) => {
      const items = (v as { items?: { enum?: unknown } }).items;
      const values = v.enum ?? items?.enum;
      return { key: k, required: required.includes(k), type: v.type, description: v.description, ...(values ? { enum: values } : {}) };
    });
};

/** Every root key the lever manifest advertises. */
export const manifestRootKeys = (manifest: unknown): Set<string> => {
  const out = new Set<string>();
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (o && typeof o === 'object') {
      const r = o as Record<string, unknown>;
      if (typeof r.key === 'string') out.add(r.key.split('.')[0]);
      Object.values(r).forEach(walk);
    }
  };
  walk(manifest);
  return out;
};

/** What a `theme_brand` call may ask to be included. The token tree and the agent metadata are the
 *  two enormous ones and are OPT-IN — see the tool description for the measured numbers. `notes` is
 *  in the DEFAULT set (see `DEFAULT_THEME_SECTIONS`); it is listed here so a caller can drop it. */
export const THEME_SECTIONS = ['tokens', 'aiMetadata', 'notes'] as const;

/** Where each sentence of a description ends: a `.` followed by whitespace and a character that is not
 *  lowercase, or by the end of the string. `e.g.` and `i.e.` are not ends ("(e.g. 'aurora')"), and a
 *  decimal point never is (it is not followed by whitespace). A `?` is not an end either: the schema uses
 *  it for optional keys (`{ desktop?, mobile? }`), never to ask a question. */
const sentenceEnds = (d: string): number[] => {
  const ends: number[] = [];
  const re = /\.(?=\s+[^\sa-z]|\s*$)/g;
  for (let m = re.exec(d); m; m = re.exec(d)) {
    if (/(?:^|[^A-Za-z])(?:e\.g|i\.e)\.$/.test(d.slice(0, m.index + 1))) continue;
    ends.push(m.index + 1);
  }
  return ends;
};

/** The inline summary of one schema description: its first sentence. Always a PREFIX of the full text.
 *  Compaction truncates and never rewrites, so the summary and the full description cannot disagree, and
 *  no prose is authored twice. No description opens with a status tag (`OPTIONAL`, `OPT-IN`) since #5340:
 *  `required` says which keys may be left out, so a summary has no tag to carry past. */
export const summarizeDescription = (d: string): string => {
  const end = sentenceEnds(d)[0];
  return end === undefined ? d : d.slice(0, end);
};

/** The brand schema as `tools/list` inlines it, compacted in three steps. Every keyword but `description`
 *  (types, enums, ranges, defaults, `required`, `$defs`, `$ref`, `$id`) is left exactly as the file has it,
 *  so validation is unchanged: only prose moves, and all of it stays one `list_levers` `describe` call away.
 *
 *  STEP 1 (#1760): each description cut to its summary. Measured on the schema as #1759 left it, the inlined
 *  schema was 52,589 of `tools/list`'s 59,969 characters, 32,333 of them description prose. Cutting it took
 *  the list to 42,314.
 *
 *  STEP 2 (owner decision 2026-11-21, "compress, not raise" again): prose stays inline only where an agent
 *  needs it before its first call. That is the schema's own description, each TOP-LEVEL field's summary,
 *  and the summaries beneath the REQUIRED fields (`id`, `primary`, `neutral`) and in the `$defs` they reach
 *  (`oklch`), so a minimal valid call can be written from `tools/list` alone. Every other description, under
 *  an optional field (its nested properties, items, `oneOf` branches) or in a `$defs` entry only optional
 *  fields use, is dropped. By 2026-11 the list had grown back to 54,509, 491 under the 55,000 alarm (54,897 by merge), and
 *  these deeper descriptions were most of what was growing. Dropping them took it to 41,731 (measured).
 *  What an agent gives up is the prose under an optional field it has not chosen yet; that field's summary,
 *  its whole structure and the enums, ranges and defaults that say what it accepts all stay. `list_levers`
 *  with `describe` returns the field exactly as the file has it, every nested description and the `$defs`
 *  it references included (`test.ts` and `mcp-test.ts` each hold an arm on that). A new optional lever now
 *  costs its structure plus one summary, however much prose its sub-fields carry.
 *
 *  STEP 3 (owner decision 2026-12-24, #6203, "compress, not raise" a third time): an optional top-level field
 *  carries no description inline at all. By 2026-12 the list was 61 characters under the alarm, and one new brand
 *  setting costs at least 91 before its summary, so none could be added. Inline prose is now the schema's own
 *  description and the required fields' (`id`, `primary`, `neutral`, and the `$defs` they reach). An optional field
 *  keeps its name, type, enum, range and default. What it does is in `list_levers`: the catalog describes every
 *  lever and non-lever field, and `describe` returns a field's full schema text. A new optional setting now costs
 *  its structure alone. The measured sizes are beside the check in `mcp-test.ts`.
 *
 *  STEP 4 (#6404): an optional field with nested parts carries its type inline and nothing beneath it. In the agent
 *  round on #6288 every one of ten sessions that built a page read this schema on every turn, and none called
 *  `theme_brand`. The owner allowed it (2026-12-24, A on #6404), which changes what Q-BL4 A kept inline for these
 *  fields. Three fields (`typography`, `modeLevers`, `motionPersonality`) were half of it. A field with no nested
 *  parts keeps its whole entry: type, enum, range and default. `list_levers` with `describe` returns a nested field
 *  whole, and the tool's description says to read it first. The server checks a call against the full schema, so a wrong
 *  nested value is still refused by name. A new nested setting now costs its name and its type. */
export const compactSchema = (schema: unknown): unknown => {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return schema;
  const root = schema as { properties?: Record<string, unknown>; required?: unknown; $defs?: Record<string, unknown> };
  const required = new Set(Array.isArray(root.required) ? root.required as string[] : []);
  const defs = root.$defs ?? {};
  const keptDefs = new Set(Object.keys(referencedDefs(
    Object.fromEntries(Object.entries(root.properties ?? {}).filter(([k]) => required.has(k))), defs)));
  return Object.fromEntries(Object.entries(schema as Record<string, unknown>).map(([k, v]) => {
    if (k === 'description' && typeof v === 'string') return [k, summarizeDescription(v)];
    if ((k === 'properties' || k === '$defs') && v && typeof v === 'object' && !Array.isArray(v)) {
      const entries = Object.entries(v as Record<string, unknown>);
      if (k === '$defs') return [k, Object.fromEntries(entries.filter(([name]) => keptDefs.has(name)).map(([name, d]) => [name, prose(d, true)]))];
      return [k, Object.fromEntries(entries.map(([name, field]) =>
        [name, required.has(name) ? prose(field, true) : isNested(field) ? { type: typesOf(field, defs) } : prose(field, false)]))];
    }
    return [k, prose(v, false)];
  }));
};

/** Does a field hold parts of its own: an object with named or free keys, or a shape from `$defs`, at any depth? */
const isNested = (schema: unknown): boolean => {
  if (Array.isArray(schema)) return schema.some(isNested);
  if (!schema || typeof schema !== 'object') return false;
  const s = schema as Record<string, unknown>;
  return s.type === 'object' || '$ref' in s || 'properties' in s || ['oneOf', 'anyOf', 'allOf', 'items'].some((k) => isNested(s[k]));
};
/** The JSON types a field accepts, one name or a sorted list, with `$ref` followed. A field with none it can name throws. */
const typesOf = (schema: unknown, defs: Record<string, unknown>): string | string[] => {
  const out = new Set<string>();
  const walk = (s: Record<string, any>): void => {
    if (typeof s.$ref === 'string') { walk(defs[s.$ref.replace('#/$defs/', '')] as Record<string, any>); return; }
    if (s.type !== undefined) { for (const t of [s.type].flat()) out.add(t); return; }
    const branches = [...(s.oneOf ?? []), ...(s.anyOf ?? []), ...(s.allOf ?? [])] as Record<string, any>[];
    if (branches.length) { branches.forEach(walk); return; }
    if (s.properties) { out.add('object'); return; }
    for (const v of s.enum ?? ('const' in s ? [s.const] : [])) out.add(v === null ? 'null' : typeof v);
  };
  walk(schema as Record<string, any>);
  if (!out.size) throw new Error(`a brand field names no type: ${JSON.stringify(schema).slice(0, 120)}`);
  const types = [...out].sort();
  return types.length === 1 ? types[0] : types;
};

/** Keywords whose value is a map of NAMES to schemas, and keywords whose value is data, not a schema.
 *  Under a name map a key is a field name, so a field called `default` or `description` is walked as a
 *  schema; a data value (a `default` object, an `enum` list) is copied as it is. */
const SCHEMA_MAPS = new Set(['properties', '$defs', 'patternProperties']);
const DATA_KEYWORDS = new Set(['default', 'enum', 'const', 'examples']);

/** A schema with every `description` keyword in it summarized (`keep`) or removed, and nothing else changed. */
const prose = (schema: unknown, keep: boolean): unknown => {
  if (Array.isArray(schema)) return schema.map((x) => prose(x, keep));
  if (!schema || typeof schema !== 'object') return schema;
  return Object.fromEntries(Object.entries(schema as Record<string, unknown>)
    .filter(([k, v]) => keep || !(k === 'description' && typeof v === 'string'))
    .map(([k, v]) => [k,
      k === 'description' && typeof v === 'string' ? summarizeDescription(v)
      : DATA_KEYWORDS.has(k) ? v
      : SCHEMA_MAPS.has(k) && v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([n, x]) => [n, prose(x, keep)]))
        : prose(v, keep)]));
};

/** Every `$defs` entry a schema fragment reaches through `$ref: "#/$defs/<name>"`, followed transitively,
 *  so a described field brings the full text of the shapes it is built from (`surfaces` → `surfaceMode`
 *  → `surfaceSpec`). */
export const referencedDefs = (fragment: unknown, defs: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      const m = k === '$ref' && typeof v === 'string' ? /^#\/\$defs\/(.+)$/.exec(v) : null;
      if (m && defs[m[1]] !== undefined && !(m[1] in out)) { out[m[1]] = defs[m[1]]; walk(defs[m[1]]); }
      else walk(v);
    }
  };
  walk(fragment);
  return Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
};

/** #4151: what `theme_brand` returns (and `theme_from_brief`, plus `derivedBrandInput`). Both returned structuredContent
 *  with no outputSchema, so a client, and the generated reference, read them as untyped. Open, not
 *  `additionalProperties: false`: a field added to the payload must not make every older client reject it. */
/** #4472: a result's `brands`, only with an added brand. `recoloredPalettes`, `dropped`, `snapped` and `notes` are on the entries
 *  `brands` gave: the file's colors a second add gave another value (#5976), what the file kept instead, each duration moved to its steps, and what was read from a word or hex. Kept to one line,
 *  because three tools' declarations carry it and tools/list has a size gate. */
const BRANDS_OUTPUT = { type: 'array', items: { type: 'object' } } as const;
/** #4472: the `brands` argument, on the two tools that generate a file. */
const BRANDS_INPUT = { type: 'array', items: { type: 'object' }, description: 'More brands for the same file, each a BrandInput.' } as const;
const THEME_OUTPUT_PROPERTIES = {
  id: { type: 'string' },
  modes: { type: 'array', items: { type: 'string' } },
  brands: BRANDS_OUTPUT,
  contracts: {
    type: 'object', description: 'Every contrast check in every mode: how many ran, how many pass, and each failure.',
    properties: { checks: { type: 'number' }, pass: { type: 'number' }, failures: { type: 'array', items: { type: 'object' } } },
    required: ['checks', 'pass', 'failures'],
  },
  aliases: {
    type: 'object', description: 'Alias integrity: how many aliases, how many resolve, and each broken one.',
    properties: { total: { type: 'number' }, resolved: { type: 'number' }, broken: { type: 'array' } },
    required: ['total', 'resolved', 'broken'],
  },
  omitted: { type: 'array', items: { type: 'string' }, description: 'The sections this result leaves out.' },
  hint: { type: 'string', description: 'How to add the sections it leaves out.' },
  notes: { type: 'array', items: { type: 'string' }, description: 'With include notes (the default): the decisions log.' },
  tokens: { type: 'object', description: 'With include tokens: the DTCG token tree.' },
  aiMetadata: { type: 'object', description: 'With include aiMetadata: the agent metadata.' },
} as const;
const THEME_OUTPUT_REQUIRED = ['id', 'modes', 'contracts', 'aliases', 'omitted'];

/** Tool catalogue.
 *
 *  `theme_brand` takes `{ brand, include }` rather than a bare BrandInput. The old shape is still
 *  accepted (see `readThemeArgs`) because the schema is `additionalProperties: false`, so there was
 *  no way to add an argument alongside the brand without either polluting BrandInput or breaking the
 *  call. Wrapping is the honest fix: a tool's arguments are the tool's own contract, not literally a
 *  domain object.
 *
 *  `validate_brand` does NOT re-inline the 52KB brand schema. Two copies made `tools/list` 91,528
 *  characters — roughly 23,000 tokens to discover three tools — and the second copy taught a client
 *  nothing the first had not. It points at `theme_brand` instead. */
export const toolDefs = (brandSchema: unknown) => [
  {
    name: 'list_levers',
    title: 'List brand controls',
    // #4200 E (DRAFT): what it lists, without the history of why the non-lever fields were added.
    description: 'List every brand field theme_brand accepts: the levers (typed, with enums, defaults and ranges) and the non-lever fields (id, modes, per-mode overrides). Call it before you author a brand, not to build UI for one; pass `summary: true` for the compact form (about 7,000 characters: each field\'s key, control, range or options and default, without the prose). Pass `describe` with field names for those fields\' full schema descriptions instead.',
    inputSchema: {
      type: 'object',
      properties: {
        describe: { type: 'array', items: { type: 'string' }, description: 'BrandInput field names (e.g. ["typography", "radiusHairline"]). Returns each field\'s schema entry with every description in full, plus the $defs it references, instead of the catalog.' },
        summary: { type: 'boolean', description: 'true returns the compact catalog: one entry per lever (key, group, control, range or option values, default), the non-lever fields by key, and the required fields. No labels or descriptions; `describe` returns those.' },
      },
      additionalProperties: false,
    },
    // Two result shapes, one schema: a client validates every result against it, and a `describe` call
    // returns `described` alone. `anyOf` over the two `required` sets keeps the root an object (what
    // MCP asks of an outputSchema) while still requiring all three catalog fields on a catalog call.
    outputSchema: {
      type: 'object',
      anyOf: [{ required: ['levers', 'nonLeverFields', 'required'] }, { required: ['described'] }, { required: ['summary', 'nonLeverFields', 'required'] }],
      properties: {
        levers: { type: 'object', description: 'The lever manifest — UI presentation contract.' },
        nonLeverFields: {
          type: 'array', description: 'BrandInput fields that are not UI knobs but are still accepted (and sometimes required).',
          items: { type: 'object', properties: { key: { type: 'string' }, required: { type: 'boolean' }, description: { type: 'string' } }, required: ['key', 'required'] },
        },
        required: { type: 'array', items: { type: 'string' }, description: 'Fields theme_brand will reject a call without.' },
        described: { type: 'object', description: 'With `describe`: { properties, $defs }, the named fields\' full schema.' },
        summary: { type: 'array', description: 'With `summary: true`: one compact entry per lever, in the catalog\'s order.', items: { type: 'object', properties: { key: { type: 'string' }, group: { type: 'string' }, control: { type: 'string' } }, required: ['key', 'group', 'control'] } },
      },
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'theme_brand',
    title: 'Generate a design-token system',
    description: `Generate a full design-token system from a brand input, and verify it. Returns the contrast-contract results (every declared a11y pair, computed on the resolved colors across all modes, each failure as { role, mode, ratio, against, min }, plus { brand, appearance } with brands), alias integrity, and the decisions log by default. The DTCG token tree and the .ai.json agent metadata are OPT-IN via \`include\` because they are large — for a four-mode brand they measure roughly ${PAYLOAD_CHARS.tokens.toLocaleString('en-US')} and ${PAYLOAD_CHARS.aiMetadata.toLocaleString('en-US')} characters respectively (~250,000 tokens combined). Arguments: { brand, brands, include }; the plugin's agent link takes the same object as \`input\`. Call list_levers to see the controls, or validate_brand to check an input first. The \`brand\` schema below describes its required fields in one line each. An optional field gives its type, values and default, and one with parts of its own (such as \`typography\`) gives its type only. list_levers says what each field does, and list_levers with \`describe\` returns a field in full: call it before you set one with parts.`,
    inputSchema: {
      type: 'object',
      properties: {
        // Compacted (#1760, 2026-11-21, then #6203): summaries for the required fields and beneath them, no prose on an optional field, every other keyword verbatim.
        brand: compactSchema(brandSchema),
        brands: BRANDS_INPUT,
        include: {
          type: 'array', description: 'Sections to return, replacing the default ["notes"]. Add "tokens" and/or "aiMetadata" for the large payloads; pass [] for the verification result alone.',
          items: { type: 'string', enum: [...THEME_SECTIONS] },
        },
      },
      required: ['brand'],
      additionalProperties: false,
    },
    outputSchema: { type: 'object', properties: THEME_OUTPUT_PROPERTIES, required: THEME_OUTPUT_REQUIRED },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'score_consumption',
    title: 'Score how an agent used the tokens',
    description: 'Check generated output against a brand\'s token system. Give it the token refs your output used and, optionally, the foreground/background pairs it put together. Returns: invented-token rate (refs naming tokens that do not exist), primitive-leak rate (refs reaching past the semantic layer into raw palette/dimension/font tiers), and contrast-contract compliance for every pair across every mode.',
    inputSchema: {
      type: 'object',
      properties: {
        // NOT a second inline copy of the 52KB brand schema — that is what made tools/list 91,500
        // chars before, and adding this tool put it straight back to 95,907 until the size gate
        // caught it. One canonical copy lives on theme_brand; everything else points at it.
        // #4637: or the reference brand's id, which has no BrandInput. DRAFT (#4637): the added sentence.
        brand: { anyOf: [{ type: 'object' }, { type: 'string', enum: [REFERENCE_BRAND] }], description: `The BrandInput theme_brand takes: its schema is there. Or "${REFERENCE_BRAND}", the reference brand, which has no BrandInput: it is scored from its committed tokens.` },
        refs: { type: 'array', items: { type: 'string' }, description: 'Token refs the output used. It accepts brace syntax, root-qualified or root-relative paths, and CSS custom properties: --<root>-color-text-primary, the shipped --pds3-color-text-primary, or either inside var().' },
        pairs: {
          type: 'array', description: 'Optional foreground/background pairs the output placed together, checked against the contrast floor in EVERY mode.',
          items: {
            type: 'object',
            properties: {
              fg: { type: 'string' }, bg: { type: 'string' },
              kind: { type: 'string', enum: ['text', 'large-text', 'ui'], description: 'Sets the floor: text 4.5:1, large-text and ui 3:1. Defaults to text.' },
            },
            required: ['fg', 'bg'],
          },
        },
      },
      required: ['brand', 'refs'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        consumption: { type: 'object', description: 'total / valid / invented / inventedRate / primitiveLeaks / primitiveLeakRate / canonical / suggestions / alternatives. inventedRate divides by total, and primitiveLeakRate by valid; each is 0 when its divisor is 0. canonical gives each CSS property\'s token path. suggestions gives the real name an invented ref stands for, as it was written; alternatives lists them when several fit.' },
        contracts: { type: 'object', description: 'checked / pass / rate / vacuous / coverage / failures / unresolved / leaks — omitted when no pairs were given. vacuous is true when no pair resolved in any mode, so rate 1 measured nothing. coverage is the share of pair-and-mode checks that resolved, 0 to 1. leaks lists pairs measured through a raw palette color (core.palette.*) rather than a role.' },
      },
      required: ['consumption'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'theme_from_brief',
    title: 'Generate from a markdown brief',
    description: 'Generate a token system from a design.md brief — YAML frontmatter — instead of a hand-assembled BrandInput. It parses either dialect (engine-native frontmatter, or the standard shape: a flat colors: hex map, typography tokens and an optional x-prism3: block), reports the BrandInput it derived, and returns the same result as theme_brand (with the same opt-in `include`). For a standard brief it also returns dialect: "standard", how each color was classified (classification), the x-prism3 keys it applied (xApplied), and what it skipped (xWarnings): unknown x-prism3 keys, and typography faces it does not read. Call theme_brand directly when you already hold exact values.',
    inputSchema: {
      type: 'object',
      properties: {
        brief: { type: 'string', description: 'A design.md document. It must open with a --- YAML frontmatter fence on the first line.' },
        include: { type: 'array', items: { type: 'string', enum: [...THEME_SECTIONS] }, description: 'Sections to return, replacing the default ["notes"]; same meaning as theme_brand.' },
      },
      required: ['brief'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: { ...THEME_OUTPUT_PROPERTIES, derivedBrandInput: { type: 'object', description: 'The BrandInput the brief was read as.' } },
      required: [...THEME_OUTPUT_REQUIRED, 'derivedBrandInput'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'export_theme',
    title: 'Write the token system to disk',
    description: 'Generate a brand and WRITE its files to a directory, returning a list of what was written. For one component or a few tokens, use get_component and get_tokens: the DTCG tree alone is roughly ' + PAYLOAD_CHARS.tokens.toLocaleString('en-US') + ' characters for a four-mode brand. "tokens" writes <id>.tokens.json (the full DTCG tree), <id>.base.tokens.json and one <id>.<mode>.overlay.tokens.json per other mode (what a multi-mode build reads), with `brands` <id>.brands.json, plus the overlays a media query applies: <id>.reduced-motion.media.tokens.json, and <id>.mobile.media.tokens.json with an <id>.mobile.<mode>.media.tokens.json for a mode whose phone sizes differ (an unchanged old one is removed, listed in `removed`; an edited one stays, in `kept`; see `.<id>.export-record.json`); "aiMetadata" writes <id>.ai.json; "figma" writes a figma/ directory of Figma collection files; "componentSpecs" writes <id>.component-contracts.json (every component contract, for this brand) and <id>.component-defs.specs.json (the Specs format); "shadcn" writes shadcn/<id>.css and shadcn/<id>.registry-item.json (the item a shadcn/ui project installs); "tailwind" writes tailwind/<id>.theme.css (a Tailwind v4 theme); "css" writes css/<id>.css (every token as a custom property, per mode). With `brands`, the last three switch on data-brand. `include` replaces the default. For one release each file is also written under its old unprefixed name. Needs a host that granted filesystem access.',
    inputSchema: {
      type: 'object',
      properties: {
        // Points at theme_brand rather than inlining the 52KB brand schema a second time — the same
        // rule score_consumption follows, and the reason tools/list has a size gate at all.
        brand: { type: 'object', description: 'The BrandInput theme_brand takes: its schema is there.' },
        brands: BRANDS_INPUT,
        outDir: { type: 'string', description: 'Relative directory to write into (e.g. "./tokens"). Absolute paths and ".." segments are refused.' },
        include: {
          type: 'array', description: 'Artifact families to write, replacing the default ["tokens", "aiMetadata", "figma"]. For everything, pass all seven.',
          items: { type: 'string', enum: [...EXPORT_SECTIONS] },
        },
        consumer: { type: 'boolean', description: 'true writes the handoff set a client team receives: the base, overlay and media overlay token files, with no single-file tree and no old names, and an .ai.json that names the base file. Default false.' },
      },
      required: ['brand', 'outDir'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        outDir: { type: 'string' },
        directory: { type: 'string', description: 'The absolute path the files are in.' },
        total: { type: 'number', description: 'How many files were written.' },
        totalBytes: { type: 'number' },
        written: { type: 'array', items: { type: 'object', properties: { path: { type: 'string' }, bytes: { type: 'number' } }, required: ['path', 'bytes'] } },
        sections: { type: 'array', items: { type: 'string' } },
        brands: BRANDS_OUTPUT,
        contracts: { type: 'object' },
        note: { type: 'string', description: 'What the shadcn or tailwind theme leaves out, when the brand has no Dark mode.' },
      },
      required: ['total', 'written'],
    },
    // The ONLY tool on this surface that is not read-only, stated rather than inherited. Clients use
    // this annotation to decide what to auto-approve, so a writing tool that claimed readOnlyHint
    // would be actively misleading — which is also why this is its own tool rather than a flag on
    // theme_brand: a flag would flip the annotation's truth depending on the arguments.
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'validate_brand',
    title: 'Validate a brand input',
    description: 'Validate a BrandInput against the engine schema and the engine\'s own input refusals, WITHOUT generating tokens. Returns { valid, errors }. A bare BrandInput, with no `brand` key, is still accepted for one release.',
    // #4120 (owner decision A, 2026-11-19): `{ brand }`, the shape every other brand-taking tool takes, so one
    // object passes through the documented pre-flight unchanged. The bare form (this tool's old shape) is still
    // read for one release, as `theme_brand` reads it (`readBrandArg`).
    inputSchema: {
      type: 'object',
      properties: {
        brand: { type: 'object', description: 'The BrandInput theme_brand takes: its schema is there.' },
      },
      required: ['brand'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: { valid: { type: 'boolean' }, errors: { type: 'array', items: { type: 'string' } } },
      required: ['valid', 'errors'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  // #4467 (owner decision A, 2026-11-25): the component surface, so an agent asks for one component instead of
  // reading the whole contract export. Both read `componentDefs` and the export live (`mcp-components.ts`).
  {
    name: 'list_components',
    title: 'List the components',
    description: `List every component the system defines: its id, name, one-line summary and status. About ${COMPONENT_LIST_CHARS.toLocaleString('en-US')} characters. Call it before composing UI, then call get_component for each component you place.`,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: {
      type: 'object',
      properties: {
        total: { type: 'number', description: 'How many components are listed.' },
        components: {
          type: 'array', description: 'One entry per component, in registry order.',
          items: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, summary: { type: 'string' }, status: { type: 'string' } }, required: ['id', 'name', 'summary', 'status'] },
        },
      },
      required: ['total', 'components'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'get_component',
    title: 'Get one component\'s contract',
    description: 'One component\'s contract: its props with their allowed values and defaults, its variants and states, each part\'s tokens and the size, state or other variant each is for ({ "size=small|medium": "space.100" }), its accessibility rules, what its props hold and how to write them, when to use it and when not, its partners and its motion. Pass `variant` for one variant alone, in about a tenth of the length. Pass `brand`, the same BrandInput theme_brand takes, to resolve it for that brand: the token names the brand\'s settings bind, and `values`, each named token\'s value (a color as a hex per mode). Without it, token names at the default settings. Take the id from list_components; an unknown id is refused, with the nearest ids. At most ' + COMPONENT_RESULT_CEILING.toLocaleString('en-US') + ' characters.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'A component id from list_components, such as "button".' },
        // #4637: or the reference brand's id, which has no BrandInput. DRAFT (#4637): the added sentence.
        variant: { type: 'object', additionalProperties: { type: 'string' }, description: 'Optional. One variant, such as { "size": "large", "state": "hover", "leading": "true" }. An axis you leave out takes its default, or the nearest value that goes with the rest; the answer\'s variant names them all.' },
        brand: { anyOf: [{ type: 'object' }, { type: 'string', enum: [REFERENCE_BRAND] }], description: `Optional. The BrandInput theme_brand takes: its schema is there. Or "${REFERENCE_BRAND}", the reference brand, which has no BrandInput: its names and values come from its committed tokens.` },
      },
      required: ['id'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }, name: { type: 'string' }, status: { type: 'string' }, summary: { type: 'string' },
        brand: { description: 'null when brand-neutral; else the brand\'s id, token root and modes.' },
        props: { type: 'array', description: 'The code API.' },
        variants: { type: 'object', description: 'Each variant axis and its values.' },
        states: { type: 'array', items: { type: 'string' } },
        parts: { type: 'array', description: 'Each part: its path, kind and when it is present; tokens, by property: one, or a map of condition to token; fixed, the same for a size no token holds.' },
        variant: { type: 'object' }, accessibility: { type: 'object' },
        omitted: { type: 'array', items: { type: 'string' }, description: 'What was left out to stay under the limit; pass variant for the values.' },
        values: { type: 'object', description: 'With brand: each named token\'s value for the brand.' },
        contentModel: { type: 'object', description: 'Each content prop\'s kind, length budget and overflow.' },
        content: { type: 'object', description: 'Copy guidance for a writer.' },
        whenToUse: { type: 'string' }, avoidWhen: { type: 'string' },
        partners: { type: 'object', description: 'commonPartners, composesWith and alternativeTo: component ids.' },
        motion: { type: 'object', description: 'The motion prose, the motion.* tokens it binds and its motion patterns.' },
        digest: { type: 'string', description: 'A change signal for this component\'s contract.' },
      },
      required: ['id', 'name', 'parts'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  // #6007: one token or one group, so an agent with only the MCP never needs the whole tree and its metadata.
  {
    name: 'get_tokens',
    title: 'Look up tokens',
    description: 'Look up a brand\'s tokens by name. A token (color.text.secondary, or its CSS name) returns its value in every mode, its CSS name, when to use it and its contrast. A group (radius, color.text, type.title) returns each token in it with its value and when to use it. Ask for several at once.',
    inputSchema: {
      type: 'object',
      properties: {
        brand: { anyOf: [{ type: 'object' }, { type: 'string', enum: [REFERENCE_BRAND] }], description: 'The BrandInput theme_brand takes, or "' + REFERENCE_BRAND + '".' },
        names: { type: 'array', items: { type: 'string' }, description: 'Token or group names, such as ["radius", "color.text.secondary"].' },
      },
      required: ['brand', 'names'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: { tokens: { type: 'array', items: { type: 'object' } }, omitted: { type: 'array', items: { type: 'string' }, description: 'Names left out to keep the answer short: ask for them again.' } },
      required: ['tokens'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
];

/** Sections included when the caller does not say. `notes` is the decisions log — every gap the
 *  engine filled on the brand's behalf, including the ones a person should look at ("action: follows
 *  the primary palette (the default) — buttons and links take the brand hue; …").
 *
 *  It was opt-in until now, grouped with `tokens` and `aiMetadata` under "withheld by default".
 *  That grouping was by CATEGORY when the only thing justifying it is COST, and the measured costs
 *  are two-to-three orders of magnitude apart for a four-mode brand:
 *
 *      tokens      536,770 chars     aiMetadata  287,283 chars     notes  3,653 chars
 *
 *  (Measured when `notes` became a default. Re-measured 2026-09-24, #1623: tokens ~850,000 and
 *  aiMetadata ~500,000; re-measured 2026-09-26, #1670: ~890,000 and ~590,000, the aiMetadata figure having
 *  drifted to the edge of the test's 15% band; re-measured 2026-11-21, #3510 with #2857: ~900,000 and ~694,000, the
 *  aiMetadata figure past the band again. #4150: the text block went compact, so on that same tree (2026-11-22)
 *  the figures are ~440,000 and ~565,000: the same trees, unindented. The tool descriptions carry the current figures.)
 *
 *  Withholding the two huge payloads is right — no client can spend half a megabyte on one result.
 *  Withholding 3.6KB cost an agent the single most decision-relevant thing the engine produces, and
 *  did it silently: an agent that never passes `include` gets a themed brand with no indication that
 *  fifteen choices were made for it. Defaults decide what most callers actually see. */
export const DEFAULT_THEME_SECTIONS = ['notes'];
/** #4467: the size `list_components` states in its description, and the ceiling `get_component` states and keeps. Both
 *  are held in `mcp-test.ts`: the list within 15% of this figure, and every component's result, neutral and for a brand,
 *  at or under the ceiling. */
export const COMPONENT_LIST_CHARS = 13_000;
export const COMPONENT_RESULT_CEILING = 25_000;
/** #6007: the ceiling one `get_tokens` answer keeps: names past it are listed in `omitted`, never cut in half. */
export const TOKENS_RESULT_CEILING = 25_000;
/** #4200 D (DRAFT): the two large payloads' size for a four-mode brand, one figure each, stated once. The description and
 *  the withheld-section hint both read it, and test.ts holds it to ±15% of the measured size. */
export const PAYLOAD_CHARS = { tokens: 440_000, aiMetadata: 565_000 } as const;

/** Accept both `{ brand, include }` and a bare BrandInput (the pre-wrap calling convention). Detected
 *  by the presence of a `brand` key, which BrandInput itself has no property named. */
export const readThemeArgs = (args: any): { brand: any; include: string[] } =>
  (args && typeof args === 'object' && 'brand' in args)
    ? { brand: args.brand, include: Array.isArray(args.include) ? args.include : [...DEFAULT_THEME_SECTIONS] }
    : { brand: args, include: [...DEFAULT_THEME_SECTIONS] };

/** #4200 C (DRAFT): the two failure headers every brand-taking tool uses, one for the shape and one for a value the
 *  engine refuses, so an agent reads one phrase per kind across the surface. The shape header lives in `emit-dtcg.ts`
 *  beside the validator, because the CLI prints it too. */
export { FAILS_SCHEMA };
export const REFUSED_BY_ENGINE = 'the engine refused the brand input';
/** #4120: the brand a tool was given. `{ brand }` is the shape every brand-taking tool declares; a bare BrandInput
 *  (validate_brand's old shape, which theme_brand also read) is still accepted for one release where `bare` is set. */
const readBrandArg = (args: any, bare: boolean): unknown =>
  args && typeof args === 'object' && 'brand' in args ? args.brand : bare ? args : undefined;
/** #4120: a missing or non-object `brand`, named, instead of the validator's `(root): expected object`. DRAFT wording. */
const missingBrand = (tool: string, brand: unknown, reference = false): ToolResult | undefined =>
  brand && typeof brand === 'object' && !Array.isArray(brand) ? undefined
    : text({ error: `${tool} requires \`brand\`: a BrandInput object${reference ? ` or "${REFERENCE_BRAND}"` : ''}`, errors: [`brand is ${shapeOf(brand)}; it takes a BrandInput object, such as { "id": "acme", "primary": { "l": 0.55, "c": 0.18, "h": 265 }, "neutral": { "hue": "cool", "chroma": 0.01 } }${reference ? `, or the string "${REFERENCE_BRAND}" for the reference brand` : ''}`] }, true); // DRAFT (#4637): the reference clauses

/** #4637 (owner decision B, 2026-12-16): the reference brand, named by its id where a BrandInput goes. It has no brief and
 *  no BrandInput (`refLegacyThemeFrom` builds it from its committed measurement), so `score_consumption` and
 *  `get_component` score and resolve it from its committed tokens alone. Only these two tools take the string. */
export { REFERENCE_BRAND };

const text = (obj: unknown, isError = false): ToolResult =>
  ({ content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }], ...(isError ? { isError: true } : {}) });

/** A result carrying BOTH `structuredContent` (what a client validates against `outputSchema`) and the
 *  serialised JSON in a text block — the spec asks for the text copy for backwards compatibility with
 *  clients that do not read structured content.
 *
 *  #4150: the text copy is COMPACT. Indented, it was half again the size of the object: `theme_brand`
 *  with tokens and aiMetadata came to 2.7 MB, the text 1.58 MB of it beside a 1.06 MB structuredContent.
 *  A client that reads the text copy parses it, and a parser does not need the indentation. The result
 *  still carries the object twice, because the spec asks for both. */
const structured = (obj: unknown): ToolResult =>
  ({ content: [{ type: 'text', text: JSON.stringify(obj) }], structuredContent: obj });

/** #4147: the compact lever catalog `list_levers {summary: true}` returns. The full catalog was 43,000
 *  characters of text, and the tool descriptions tell an agent to call it first, so discovery cost about
 *  20,000 tokens before any work. This keeps what an agent needs to write a valid input (the key, the
 *  kind of control, its range or option values, the default, whether it is required, whether it is
 *  retired) and drops the labels and descriptions, which `describe` returns in full. Fields are only
 *  carried when the lever has them, so nothing here is a placeholder. */
export const leverSummary = (levers: Lever[]): Record<string, unknown>[] =>
  levers.map((l) => ({
    key: l.key, group: l.group, control: l.control,
    ...(l.required ? { required: true } : {}),
    ...(l.options ? { options: l.options.map((o) => o.value) } : {}),
    ...(l.min !== undefined ? { min: l.min } : {}),
    ...(l.max !== undefined ? { max: l.max } : {}),
    ...(l.stops ? { stops: Object.keys(l.stops) } : {}),
    ...(l.default !== undefined ? { default: l.default } : {}),
    ...(l.deprecated ? { deprecated: true } : {}),
  }));

/** Dispatch a tools/call. Pure — imports of the core are all pure functions. Tool-level
 *  failures (bad brand, generation throw) come back as `isError` results, not RPC errors,
 *  per the MCP convention (the call succeeded; the tool reported a problem). */
/** Build a schema-valid brand the way every generating tool does, `brandTheme` then `buildTree`, and turn a
 *  refusal from EITHER into an `isError` result carrying the engine's own sentence in `errors`, the shape the
 *  schema failure above already uses (#2162). Before, `buildTree` sat outside every `try`, so a refusal that
 *  fires only when the modes resolve (an override naming an unknown palette or step) escaped `tools/call` as a
 *  -32603 protocol error, which a client may not hand back to the model. Call it on schema-valid input only. */
/** #3698 R1: a tree this server hands out carries its build identity beside the engine version, when that says more. */
const stampBuild = (built: ReturnType<typeof buildTree>): ReturnType<typeof buildTree> => {
  if (BUILD_IDENTITY !== ENGINE_VERSION) built.tree.$extensions.generator.build = BUILD_IDENTITY;
  return built;
};
const buildBrand = (brand: unknown): { theme: Theme; built: ReturnType<typeof buildTree> } | ToolResult => {
  try { const theme = brandTheme(brand as BrandInput); return { theme, built: stampBuild(buildTree(theme)) }; }
  catch (e) { return text({ error: REFUSED_BY_ENGINE, errors: [(e as Error).message] }, true); }
};
const refused = (r: ReturnType<typeof buildBrand>): r is ToolResult => 'content' in r;
/** What adding one brand did (#4472): the file's colors a second add gave another value (#5976), the fields the file can't
 *  hold per brand, and the durations moved to its steps. */
type AddedBrand = Pick<BrandModes, 'recoloredPalettes' | 'kept' | 'notKept' | 'brought' | 'dropped' | 'snapped' | 'notes'>;
/** `brands` on theme_brand and export_theme (#4472, docs/47 §3 step 8): each a BrandInput, added to `brand` in order as
 *  a brand of its own, the way Add a brand does it (`addBrand`). A shape failure or a refusal names its entry. */
const withBrands = (brand: unknown, brands: readonly unknown[]): { input: unknown; added: Map<string, AddedBrand> } | ToolResult => {
  const errors = [...validateBrandInput(brand), ...brands.flatMap((b, i) => validateBrandInput(b).map((e) => `brands[${i}]: ${e}`))];
  if (errors.length) return text({ error: FAILS_SCHEMA, errors }, true);
  let input = brand as BrandInput;
  const added = new Map<string, AddedBrand>();
  for (const [i, b] of brands.entries()) {
    try {
      // The same id twice would read as a re-import and replace the first one, with nothing said. DRAFT wording.
      if (added.has(brandModeSlug((b as BrandInput).id))) throw new Error(`'${(b as BrandInput).id}' is already in brands; each brand needs an id of its own.`);
      const r = addBrand(input, b as BrandInputAuthored, (x) => { try { buildTree(brandTheme(x)); return true; } catch { return false; } });
      input = r.input;
      added.set(brandModeSlug((b as BrandInput).id), { recoloredPalettes: r.recoloredPalettes, kept: r.kept, notKept: r.notKept, brought: r.brought, dropped: droppedSet(r.dropped), snapped: r.snapped, notes: r.notes });
    } catch (e) { return text({ error: REFUSED_BY_ENGINE, errors: [`brands[${i}]: ${(e as Error).message}`] }, true); }
  }
  return { input, added };
};
/** The `brands` a result reports: every brand of a file with an added one, its modes, and what adding it did. */
const brandsReport = (tree: unknown, added: ReadonlyMap<string, AddedBrand>): Record<string, unknown> => {
  const brands = treeBrands(tree);
  return brands.length ? { brands: brands.map((b) => ({ ...b, ...added.get(b.name) })) } : {};
};
/** Whose a mode is, `{ brand, appearance }`, in a file with an added brand; nothing in a file with one, or for a mode no brand owns. */
const brandOfMode = (tree: unknown, mode: string): { brand?: string; appearance?: string } => {
  for (const b of treeBrands(tree)) for (const [appearance, m] of Object.entries(b.modes)) if (m === mode) return { brand: b.name, appearance };
  return {};
};
/** #4637: `brand` given as a string. The reference brand's id builds its theme and tree; any other string is refused as
 *  a missing brand is, naming both shapes `brand` takes. `undefined` when `brand` is not a string, so the caller reads it as a BrandInput. */
const referenceBrand = (tool: string, brand: unknown): ReturnType<typeof buildBrand> | undefined => {
  if (typeof brand !== 'string') return undefined;
  if (brand !== REFERENCE_BRAND) return missingBrand(tool, brand, true)!;
  try { const theme = refLegacyTheme(); return { theme, built: stampBuild(buildTree(theme)) }; }
  catch (e) { return text({ error: REFUSED_BY_ENGINE, errors: [(e as Error).message] }, true); }
};

/** #5993: a component's answer, kept under `COMPONENT_RESULT_CEILING` for any brand. A brand with many modes has long
 *  `values`, so what can be asked for another way is left out and named: the WCAG list first, then the motion (#6284), then the values. */
const withinCeiling = (view: Record<string, unknown>): Record<string, unknown> => {
  let out = view;
  const omitted: string[] = [];
  const over = (): boolean => JSON.stringify(out).length > COMPONENT_RESULT_CEILING - 60;
  if (over() && (out.accessibility as { wcag?: unknown } | undefined)?.wcag) {
    const { wcag: _, ...accessibility } = out.accessibility as Record<string, unknown>;
    omitted.push('accessibility.wcag');
    out = { ...out, accessibility, omitted };
  }
  if (over() && out.motion) { const { motion: _, ...rest } = out; omitted.push('motion'); out = { ...rest, omitted }; }
  if (over() && out.values) { const { values: _, ...rest } = out; omitted.push('values'); out = { ...rest, omitted }; }
  return out;
};

/** How a malformed value reads in a refusal: `missing`, `null`, `an array`, `an object`, or the value itself. */
const shapeOf = (v: unknown): string =>
  v === undefined ? 'missing' : v === null ? 'null' : Array.isArray(v) ? 'an array' : typeof v === 'object' ? 'an object' : typeof v === 'string' ? JSON.stringify(v) : String(v);

/** Each `refs` item and `pairs` entry `score_consumption` was given, checked against its inputSchema before
 *  anything reads it (#2209). Before, `pairs: [null]` reached `scoreContractCompliance`, whose `pair.fg` threw,
 *  and `refs: [null]` reached `normalizeRef`'s `.trim()`; either escaped `tools/call` as a -32603 protocol error,
 *  which #2162's `buildBrand` guard does not cover because neither runs inside it. A `kind` outside the enum
 *  threw nothing: it was scored silently at the 4.5:1 text floor. Names every bad entry by index, so the caller
 *  fixes all of them in one round. A `pairs` that is not an array is still ignored, as an absent one is. */
const scoreInputErrors = (refs: unknown[], pairs: unknown): string[] => {
  const errors: string[] = [];
  refs.forEach((r, i) => { if (typeof r !== 'string') errors.push(`refs[${i}] is ${shapeOf(r)}; each ref is a token path or a CSS custom property, such as "color.text.primary" or "--pds3-color-text-primary"`); });
  if (!Array.isArray(pairs)) return errors;
  pairs.forEach((p, i) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      errors.push(`pairs[${i}] is ${shapeOf(p)}; each pair is an object with \`fg\` and \`bg\` color roles, such as { "fg": "text.primary", "bg": "background.primary" }`);
      return;
    }
    const pair = p as Record<string, unknown>;
    for (const [k, eg] of [['fg', 'text.primary'], ['bg', 'background.primary']] as const) {
      if (typeof pair[k] !== 'string') errors.push(`pairs[${i}].${k} is ${shapeOf(pair[k])}; it takes a color role, such as "${eg}"`);
    }
    if (pair.kind !== undefined && !['text', 'large-text', 'ui'].includes(pair.kind as string)) {
      errors.push(`pairs[${i}].kind is ${shapeOf(pair.kind)}; it takes text, large-text or ui`);
    }
  });
  return errors;
};

/** The `brands` a call gave, or none. A bare BrandInput, the old shape, has no such key: `argumentErrors` reads the new one. */
const brandsArg = (args: any): unknown[] => (args && typeof args === 'object' && 'brand' in args && Array.isArray(args.brands) ? args.brands : []);

/** What `theme_brand`, `theme_from_brief` and `export_theme` say about contrast (#6100): every check the engine holds the
 *  brand to, from the list `tree.ts` counts and the CLI exits on (`contrastChecks`). They used to count a role's own pair
 *  alone, so a brand the CLI failed on a second surface or a second pair came back with every check passing.
 *  #4200 owner decision 4 (a), 2026-11-19: each failure is data, { role, mode, ratio, against, min }, the fields the CLI's
 *  failure line (#4271) prints. score_consumption's failures share mode, ratio and min, but key by `pair` and carry no
 *  `against`. The ratio is floored for display, never rounded up onto the floor (#3759). #4472: in a file with an added
 *  brand each also says whose it is, `brand` and `appearance`, since `mode` there is the engine's own name for the pair. */
const contractsOf = (theme: Theme, modes: ModeResult[], tree: unknown): { checks: number; pass: number; failures: { role: string; mode: string; brand?: string; appearance?: string; ratio: number; against: string; min: number }[] } => {
  const checks = modes.flatMap((m) => contrastChecks(m, theme.colorFormat).map((c) => ({ mode: m.mode, ...c })));
  const failed = checks.filter((c) => c.ratio < c.min);
  return { checks: checks.length, pass: checks.length - failed.length,
    failures: failed.map((c) => ({ role: c.role, mode: c.mode, ...brandOfMode(tree, c.mode), ratio: floorRatio(c.ratio), against: c.against, min: c.min })) };
};

/** Validate → generate → verification payload. Shared by `theme_brand` and `theme_from_brief` so the
 *  two can never report a brand differently depending on how it was supplied. */
const themePayload = (brand: unknown, include: string[], brands: readonly unknown[] = []): ToolResult => {
  const file = withBrands(brand, brands);
  if ('content' in file) return file;
  const b = buildBrand(file.input);
  if (refused(b)) return b;
  const { theme, built: { tree, modes, stats } } = b;
  // The VERIFICATION payload is the default, because that is what "generate and verify" is worth over
  // one call — and because the two omitted sections measure ~1,000,000 characters for a four-mode
  // brand, which no client can spend on a single tool result.
  const out: Record<string, unknown> = {
    id: theme.id,
    modes: modes.map((m) => m.mode),
    ...brandsReport(tree, file.added),
    contracts: contractsOf(theme, modes, tree),
    aliases: { total: stats.aliases, resolved: stats.resolved, broken: stats.broken },
    omitted: THEME_SECTIONS.filter((k) => !include.includes(k)),
  };
  if (include.includes('tokens')) out.tokens = tree;
  if (include.includes('aiMetadata')) out.aiMetadata = buildAiMetadata(theme, tree);
  if (include.includes('notes')) out.notes = theme.notes;
  // Say what was withheld and how to get it — a silently partial result is worse than a big one.
  // #4200 D (DRAFT): true whether the caller passed `include` or not, with the sizes from the one constant.
  if ((out.omitted as string[]).length) {
    const size = (k: string): string => (k in PAYLOAD_CHARS ? ` (~${PAYLOAD_CHARS[k as keyof typeof PAYLOAD_CHARS].toLocaleString('en-US')} characters for a four-mode brand)` : '');
    out.hint = `Not included: ${(out.omitted as string[]).map((k) => k + size(k)).join(', ')}. Add them with include: [...].`;
  }
  return structured(out);
};

/** The filesystem slice `export_theme` needs, injected rather than imported.
 *
 *  `callTool` is documented as pure, and that is worth keeping: every other tool is a function of its
 *  arguments, which is why the MCP suite can drive the whole surface without a sandbox. A tool that
 *  writes files cannot be pure — so the capability arrives as a PORT (the same shape the plugin uses
 *  for `figma.*`), and a host that does not pass one simply cannot export. Purity by default, I/O by
 *  explicit grant, and the tests drive a fake. */
export interface ExportIo {
  mkdir(dir: string): void;
  writeFile(path: string, content: string): void;
  /** The text of the plain file at `path`, or null where there is none. With `removeFile`, lets an export clear a
   *  phone-size file an earlier one left; a host without both removes nothing. */
  readFile?(path: string): string | null;
  removeFile?(path: string): void;
  /** #5117: the brand's full token CSS from the stock ship build (`brand-css.ts`), which runs a process, so it is a
   *  grant too. A host without it refuses `include: ["css"]` by name. */
  buildCss?(tree: unknown, id: string): string;
  /** #6007: `outDir` as an absolute path, so the answer says where the files went. Absent on a host with no real disk. */
  absolute?(dir: string): string;
}

/** Artifact families `export_theme` can write. Distinct from `THEME_SECTIONS` (what `theme_brand`
 *  can INLINE) because the sets genuinely differ: `figma` is a whole directory of collection files
 *  that has never been inlineable at any size, and would be meaningless as a single blob. */
export const EXPORT_SECTIONS = ['tokens', 'aiMetadata', 'figma', 'componentSpecs', 'shadcn', 'tailwind', 'css'] as const;
/** What `export_theme` writes when the caller does not say: the token families, as before #3425. `componentSpecs` (the
 *  brand's component-defs export and its Specs projection, about 3.7 MB) is opt-in, so an existing call writes what
 *  it always wrote. */
export const DEFAULT_EXPORT_SECTIONS = ['tokens', 'aiMetadata', 'figma'] as const;
/** #4144: `export_theme` also writes the unprefixed names it used before the CLI's names (`tokens.json`, `ai-metadata.json`,
 *  `component-contracts.json`, `component-defs.specs.json`), for one release. Delete with the
 *  sentence in the tool's description that promises them. */
export const LEGACY_EXPORT_NAMES = true;

/** #5790: the fingerprint an export records for each phone-size file it writes. */
const fingerprint = (content: string): string => createHash('sha256').update(content).digest('hex');
/** The record's name in the caller's folder. Hidden, and no `.tokens.json`, so no build reads it as a token file. */
const exportRecordName = (id: string): string => `.${id}.export-record.json`;
/** What earlier exports recorded, by file name. A missing or unreadable record proves nothing, so it reads as empty. */
const readRecord = (text: string | null): Record<string, string> => {
  try {
    const held: unknown = JSON.parse(text ?? '{}');
    return held && typeof held === 'object' && !Array.isArray(held) ? held as Record<string, string> : {};
  } catch { return {}; }
};

/**
 * Reject anything that escapes the caller's own directory.
 *
 * `outDir` is an arbitrary filesystem path chosen by a MODEL, which makes it the one argument on this
 * surface that can do damage rather than merely be wrong. Absolute paths and `..` segments are refused
 * outright rather than normalized: normalizing invites a "clever" caller to probe for the edge, while a
 * flat refusal has no edge to find. A relative path under the process cwd is the entire permitted
 * space, which is what an agent asking for `./tokens` actually wants.
 *
 * Deliberately NOT a `resolve()`-and-compare check — that answers "does this land inside?" *after*
 * constructing the path, and every historical escape in this class came from a normalizer disagreeing
 * with the filesystem about what it had constructed.
 */
export const unsafeOutDir = (dir: string): string | undefined => {
  if (typeof dir !== 'string' || !dir.trim()) return 'outDir must be a non-empty string';
  if (/^([a-zA-Z]:)?[\\/]/.test(dir)) return `outDir must be RELATIVE (got '${dir}') — absolute paths are refused`;
  if (dir.split(/[\\/]/).some((seg) => seg === '..')) return `outDir must not contain '..' (got '${dir}')`;
  return undefined;
};

/** #4122: one argument check for every tool. Each inputSchema says `additionalProperties: false`, and `include` is an
 *  enum, but only `export_theme` enforced either, so a typo such as `include: ["tokenz"]` quietly returned less. Read
 *  from the declared schemas, so a new argument needs no second list here. It refuses undeclared keys, a present
 *  array argument that is not an array, and a value outside an array argument's `items.enum` (no top-level scalar
 *  `enum` is declared today, so none is checked). The one named exception is a call with no `brand` key to a tool
 *  whose schema requires one (#4120): theme_brand and validate_brand read it as a bare BrandInput for one release,
 *  whose keys are the brand's and the schema validator's to judge, and export_theme and score_consumption name the
 *  missing `brand` (`missingBrand`) rather than the keys that were sent in its place.
 *  Wording is DRAFT; the include message is the one `export_theme` already used. */
let declaredInputs: Map<string, any> | undefined;
export const argumentErrors = (name: string, args: unknown): string[] => {
  declaredInputs ??= new Map(toolDefs({}).map((t) => [t.name, t.inputSchema as any]));
  const schema = declaredInputs.get(name);
  if (!schema || schema.additionalProperties !== false || !schema.properties || args == null) return [];
  if (typeof args !== 'object' || Array.isArray(args)) return [`${name} takes an object of arguments`];
  if (!('brand' in args) && schema.required?.includes('brand')) return [];
  const props = schema.properties as Record<string, any>;
  const errors: string[] = [];
  const unknown = Object.keys(args).filter((k) => !Object.hasOwn(props, k));
  if (unknown.length) errors.push(`unknown argument(s): ${unknown.join(', ')}. Valid: ${Object.keys(props).join(', ')}`);
  for (const [k, p] of Object.entries(props)) {
    const allowed = p?.items?.enum, given = (args as Record<string, unknown>)[k];
    // A present argument declared `type: 'array'` that is not one is refused too (#4277 review): `include: "tokens"`
    // or `include: null` otherwise fell through to the default sections with no error, the #4122 shape, and reached
    // export_theme's `want.filter` as a throw (#4281).
    if (p?.type === 'array' && Object.hasOwn(args, k) && !Array.isArray(given)) {
      errors.push(`${k} must be an array (got ${given === null ? 'null' : typeof given})`);
      continue;
    }
    // #2553: a present boolean argument that is not one is refused too, so `consumer: "false"` is not read as true.
    if (p?.type === 'boolean' && Object.hasOwn(args, k) && typeof given !== 'boolean') {
      errors.push(`${k} must be true or false (got ${given === null ? 'null' : typeof given})`);
      continue;
    }
    if (!Array.isArray(allowed) || !Array.isArray(given)) continue;
    const bad = given.filter((v) => !allowed.includes(v));
    if (bad.length) errors.push(`unknown ${k} section(s): ${bad.join(', ')}. Valid: ${allowed.join(', ')}`);
  }
  return errors;
};

export const callTool = (name: string, args: any, brandSchema?: unknown, io?: ExportIo): ToolResult => {
  const argErrors = argumentErrors(name, args);
  if (argErrors.length) return text({ error: argErrors.join(' '), errors: argErrors }, true);
  if (name === 'export_theme') {
    if (!io) return text({ error: 'export_theme is unavailable: this host did not grant filesystem access.' }, true);
    const { brand, outDir, include, consumer } = (args ?? {}) as { brand?: unknown; outDir?: string; include?: string[]; consumer?: boolean };
    const bad = unsafeOutDir(outDir as string);
    if (bad) return text({ error: bad }, true);
    const noBrand = missingBrand('export_theme', brand);
    if (noBrand) return noBrand;
    const file = withBrands(brand, brandsArg(args));
    if ('content' in file) return file;
    const want = include?.length ? include : [...DEFAULT_EXPORT_SECTIONS];
    const unknown = want.filter((s) => !EXPORT_SECTIONS.includes(s as never));
    if (unknown.length) return text({ error: `unknown include section(s): ${unknown.join(', ')}. Valid: ${EXPORT_SECTIONS.join(', ')}` }, true);

    const b = buildBrand(file.input);
    if (refused(b)) return b;
    const { theme, built: { tree, modes } } = b;
    const files: { path: string; content: string }[] = [];
    /** Phone-size files this export would not write, by name: each is removed if an earlier run wrote it. */
    const stale: string[] = [];
    /** Phone-size files this export writes, by name: each is recorded, so a later run can tell its own bytes. */
    const phone: string[] = [];
    let note: string | null = null;   // #5978: what a light-only brand's web theme leaves out
    const json = (o: unknown): string => JSON.stringify(o, null, 2) + '\n';
    // #4144 (owner decision A, 2026-11-19): the names the CLI writes (`emit-dtcg.ts` `emitTheme`), `<id>.tokens.json`,
    // `<id>.ai.json` and the base + overlay consumer set, so one folder holds either route's output and every doc
    // that says `<brand>.ai.json` is true of both. The unprefixed names this tool wrote before are kept for one
    // release (`LEGACY_EXPORT_NAMES`).
    const id = theme.id;
    // #2553 (Q256 A, Q-B A): `consumer: true` is the handoff set, base + overlays only. The single-file tree keeps every
    // non-default mode inside `$extensions` and ships build metadata, so neither it nor its unprefixed copy is written.
    if (want.includes('tokens')) {
      if (!consumer) files.push({ path: `${id}.tokens.json`, content: json(tree) });
      const projected = buildOverlaySet(tree);
      files.push({ path: `${id}.base.tokens.json`, content: json(projected.base) });
      for (const o of projected.overlays) files.push({ path: `${id}.${o.mode}.overlay.tokens.json`, content: json(o.tree) });
      // #4472: which overlay is whose, in a file with an added brand. The handoff files carry no `$extensions` to say it.
      const brands = treeBrands(tree);
      if (brands.length) files.push({ path: `${id}.brands.json`, content: json(brands) });
      // #5790: the overlays a media query applies, from the list the CLI writes.
      const media = mediaOverlayFiles(tree, projected.base, id);
      for (const f of media) files.push({ path: f.name, content: json(f.tree) });
      phone.push(...media.map((f) => f.name).filter((n) => n.startsWith(`${id}.mobile.`) || isScriptFile(n, id)));
      // A mode has its own phone-size file only while its phone values differ from the base's, as in `emitTheme`.
      for (const o of projected.overlays) {
        const name = `${id}.mobile.${o.mode}.media.tokens.json`;
        if (!media.some((f) => f.name === name)) stale.push(name);
      }
      if (LEGACY_EXPORT_NAMES && !consumer) files.push({ path: 'tokens.json', content: json(tree) });
    }
    if (want.includes('aiMetadata')) {
      files.push({ path: `${id}.ai.json`, content: json(buildAiMetadata(theme, tree, { tokensFile: consumer ? `${id}.base.tokens.json` : `${id}.tokens.json` })) });
      if (LEGACY_EXPORT_NAMES && !consumer) files.push({ path: 'ai-metadata.json', content: json(buildAiMetadata(theme, tree, { tokensFile: 'tokens.json' })) });
    }
    // The Figma collection set comes from the SAME function the committed `out/figma/**` artifacts are
    // written from, so an export and a regen cannot disagree about what a brand emits.
    if (want.includes('figma')) for (const a of figmaArtifacts(theme).artifacts) files.push({ path: `figma/${a.path}`, content: a.content });
    // #3425 — the component-defs export, from the same function `regen` writes the brand-neutral one with.
    if (want.includes('componentSpecs')) {
      const doc = exportComponentDefs(componentDefs, { brand: file.input as BrandInput, build: BUILD_IDENTITY });
      // Prefixed with the brand id as the CLI's names are (#4144), and unprefixed as before, for one release.
      const text = json(doc), specs = json(toSpecsComponents(doc));
      for (const names of [componentDefsFileNames(id), ...(LEGACY_EXPORT_NAMES ? [componentDefsFileNames(null)] : [])]) {
        files.push({ path: names.contracts, content: text });
        files.push({ path: names.specs, content: specs });
      }
    }

    // The web themes (the lane after #2997): `web-themes.ts`, the projector regen writes `out/shadcn/**` and
    // `out/tailwind/**` with, over the brand's consumer set, at the same relative paths.
    if (want.includes('shadcn') || want.includes('tailwind')) {
      const h = webThemeHandoff(tree, id);
      note = lightOnlyNote(h);
      for (const f of [...(want.includes('shadcn') ? shadcnFiles(h) : []), ...(want.includes('tailwind') ? tailwindFiles(h) : [])]) files.push({ path: f.path, content: f.text });
    }
    // #5117: the full token CSS, from the stock ship build through the host's port, at the path `cli.ts --css` writes.
    if (want.includes('css')) {
      if (!io.buildCss) return text({ error: 'export_theme cannot write "css" here: this host did not grant the CSS build. Nothing was written.' }, true);
      let css: string;
      try { css = io.buildCss(tree, id); }
      catch (e) { return text({ error: `could not build the token CSS: ${(e as Error).message}. Nothing was written.` }, true); }
      files.push({ path: brandCssPath(id), content: css });
    }

    // #4214 (owner decision, 2026-11-20): a brand id that names no file Windows can write is refused here, where the
    // files are written, with the reason; the input schema stays as it is. Checked over every name before the first write.
    const notWindows = files.map((f) => f.path.split('/').map(windowsInvalidName).find(Boolean)).find(Boolean);
    if (notWindows) return text({ error: `${notWindows}; nothing was written.` }, true);

    const written: { path: string; bytes: number }[] = [];
    const removed: string[] = [];
    const kept: string[] = [];
    try {
      const dirs = new Set(files.map((f) => (f.path.includes('/') ? `${outDir}/${f.path.slice(0, f.path.lastIndexOf('/'))}` : outDir!)));
      for (const d of dirs) io.mkdir(d);
      // #5790: a file is removed only when its bytes are the ones an export recorded writing there. The folder is the
      // caller's, so anything else at that name is theirs: it stays, and the result names it.
      const recordAt = `${outDir}/${exportRecordName(theme.id)}`;
      const record = readRecord(phone.length ? io.readFile?.(recordAt) ?? null : null);
      // #5510: and a script file an earlier export recorded, once the brand no longer sets that script.
      stale.push(...Object.keys(record).filter((n) => isScriptFile(n, theme.id) && !stale.includes(n) && !files.some((f) => f.path === n)));
      for (const name of stale) {
        const p = `${outDir}/${name}`, held = io.readFile?.(p) ?? null;
        if (held === null) continue;
        if (io.removeFile && record[name] === fingerprint(held)) { io.removeFile(p); removed.push(p); delete record[name]; }
        else kept.push(p);
      }
      for (const f of files) {
        const p = `${outDir}/${f.path}`;
        io.writeFile(p, f.content);
        written.push({ path: p, bytes: f.content.length });
        if (phone.includes(f.path)) record[f.path] = fingerprint(f.content);
      }
      if (phone.length) {
        const content = json(record);
        io.writeFile(recordAt, content);
        written.push({ path: recordAt, bytes: content.length });
      }
    } catch (e) { return text({ error: `write failed: ${writeFailure(e, outDir!, { flag: 'outDir', again: 'call export_theme again' })}`, written }, true); }   // #5322: the cause in words, never Node's errno line

    // The MANIFEST is the result — never the content. That is the entire point of this tool: the
    // payload it produces is over 1,000,000 characters for a four-mode brand, and returning any of it here
    // would reintroduce the cost the export exists to avoid.
    return structured({
      id: theme.id,
      outDir,
      ...(io.absolute ? { directory: io.absolute(outDir!) } : {}),
      total: written.length,
      totalBytes: written.reduce((n, w) => n + w.bytes, 0),
      written,
      ...(removed.length ? { removed } : {}),
      ...(kept.length ? { kept } : {}),
      sections: want,
      ...brandsReport(tree, file.added),
      contracts: contractsOf(theme, modes, tree),
      ...(note ? { note } : {}),
    });
  }

  if (name === 'list_components') {
    const components = listComponents(componentDefs);
    return structured({ total: components.length, components });
  }
  if (name === 'get_component') {
    const id = args?.id;
    if (typeof id !== 'string' || !id) return text({ error: 'get_component requires `id`: a component id from list_components', errors: [`id is ${shapeOf(id)}; it takes a component id, such as "button"`] }, true);
    // the id first: an unknown one is refused before any brand is built
    if (!componentDefs.some((d) => d.id === id)) {
      const nearest = nearestComponents(id, componentDefs);
      return text({ error: `get_component: no component has the id "${id}"`, errors: [`"${id}" is not a component id; list_components returns every id${nearest.length ? `. Nearest: ${nearest.join(', ')}` : ''}`], ...(nearest.length ? { nearest } : {}) }, true);
    }
    let brand: { input: BrandInput | null; theme: Theme; tree: unknown } | undefined;
    const ref = args && typeof args === 'object' && 'brand' in args ? referenceBrand('get_component', args.brand) : undefined;
    if (ref) {
      if (refused(ref)) return ref;
      brand = { input: null, theme: ref.theme, tree: ref.built.tree };
    } else if (args && typeof args === 'object' && 'brand' in args) {
      const noBrand = missingBrand('get_component', args.brand, true);
      if (noBrand) return noBrand;
      const errors = validateBrandInput(args.brand);
      if (errors.length) return text({ error: FAILS_SCHEMA, errors }, true);
      const b = buildBrand(args.brand);
      if (refused(b)) return b;
      brand = { input: args.brand as BrandInput, theme: b.theme, tree: b.built.tree };
    }
    if (args.variant !== undefined) {
      if (!args.variant || typeof args.variant !== 'object' || Array.isArray(args.variant)) return text({ error: 'get_component `variant` is an object of axis and value', errors: [`variant is ${shapeOf(args.variant)}; it takes an object, such as { "size": "large" }`] }, true);
      const spec = exportComponentDefs(componentDefs.filter((d) => d.id === id), {}).components[id]?.spec;
      const wrong = variantErrors(spec, args.variant), off = wrong.length ? wrong : combinationErrors(spec, args.variant);
      if (off.length) return text({ error: `get_component: ${id} has no such variant`, errors: off }, true);
      return structured(getComponent(componentDefs, id, brand, args.variant)!);
    }
    return structured(withinCeiling(getComponent(componentDefs, id, brand)!));
  }
  if (name === 'get_tokens') {
    const ref = referenceBrand('get_tokens', args?.brand);
    if (ref && refused(ref)) return ref;
    if (!ref) {
      const noBrand = missingBrand('get_tokens', args?.brand, true);
      if (noBrand) return noBrand;
      const errors = validateBrandInput(args?.brand);
      if (errors.length) return text({ error: FAILS_SCHEMA, errors }, true);
    }
    const names: unknown = args?.names;
    if (!Array.isArray(names) || !names.length || !names.every((n) => typeof n === 'string' && n.trim())) {
      return text({ error: 'get_tokens requires `names`: a list of token or group names', errors: [`names is ${shapeOf(names)}; it takes a list, such as ["radius", "color.text.secondary"]`] }, true);
    }
    const b = ref ?? buildBrand(args.brand);
    if (refused(b)) return b;
    const look = tokenLookup(b.theme, b.built.tree);
    const tokens: TokenAnswer[] = [], omitted: string[] = [];
    let size = 0;
    for (const n of new Set(names as string[])) {
      const answer = look(n), length = JSON.stringify(answer).length;
      if (tokens.length && size + length > TOKENS_RESULT_CEILING - 1_000) { omitted.push(n); continue; }
      tokens.push(answer); size += length + 1;
    }
    return structured({ tokens, ...(omitted.length ? { omitted } : {}) });
  }
  if (name === 'list_levers') {
    // `describe` returns the prose `tools/list` summarizes (#1760): the named fields exactly as the
    // schema file has them, so every field stays describable in full however the inline copy is cut.
    if (args?.describe !== undefined) {
      const props = ((brandSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
      const want = args.describe;
      if (!Array.isArray(want) || want.length === 0 || !want.every((k: unknown) => typeof k === 'string')) {
        return text({ error: 'list_levers `describe` must be a non-empty array of BrandInput field names' }, true);
      }
      const unknownKeys = (want as string[]).filter((k) => !Object.prototype.hasOwnProperty.call(props, k));
      if (unknownKeys.length) {
        return text({ error: `unknown BrandInput field(s): ${unknownKeys.join(', ')}`, fields: Object.keys(props) }, true);
      }
      const properties = Object.fromEntries((want as string[]).map((k) => [k, props[k]]));
      const defs = referencedDefs(properties, ((brandSchema as { $defs?: Record<string, unknown> }).$defs) ?? {});
      return structured({ described: { properties, ...(Object.keys(defs).length ? { $defs: defs } : {}) } });
    }
    const levers = buildLeverManifest();
    if (args?.summary !== undefined && args.summary !== false) {
      if (args.summary !== true) return text({ error: 'list_levers `summary` must be true or false' }, true);
      const nonLever = brandSchema ? nonLeverFields(brandSchema, manifestRootKeys(levers)) : [];
      return structured({
        summary: leverSummary(levers.levers),
        nonLeverFields: nonLever.map(({ key, required }) => ({ key, required })),
        required: ((brandSchema as { required?: string[] } | undefined)?.required) ?? [],
      });
    }
    // The manifest ALONE was the bug: it is the UI catalogue, not the input contract. Shipping the
    // non-lever fields beside it makes this tool's promise ("what theme_brand accepts") true.
    const nonLever = brandSchema ? nonLeverFields(brandSchema, manifestRootKeys(levers)) : [];
    return structured({
      levers,
      nonLeverFields: nonLever,
      required: ((brandSchema as { required?: string[] } | undefined)?.required) ?? [],
    });
  }

  if (name === 'validate_brand') {
    const brand = readBrandArg(args, true);
    const errors = validateBrandInput(brand);
    // #2146: the schema is not the whole contract. `brandTheme` refuses inputs the schema accepts (a first
    // breakpoint that isn't 0, a viewport range that is empty or reversed, #2132 and #2068), so a brand this
    // tool called valid could then fail `theme_brand`. Run only on a schema-valid input: a malformed one
    // would reach `brandTheme` in a shape it does not guard and fail with a TypeError instead of a reason.
    // Reported as the engine states it, so the agent reads the same sentence `theme_brand` would give.
    // #2159: the SAME build path `theme_brand` runs, `brandTheme` then `buildTree`. Some refusals only fire
    // in the second, when the modes resolve: an override naming an unknown palette or step throws there,
    // so `brandTheme` alone called that brand valid.
    if (errors.length === 0) {
      try { buildTree(brandTheme(brand as BrandInput)); }
      catch (e) { errors.push((e as Error).message); }
    }
    return structured({ valid: errors.length === 0, errors });
  }

  if (name === 'score_consumption') {
    const ref = referenceBrand('score_consumption', args?.brand);
    if (ref && refused(ref)) return ref;
    if (!ref) {
      const noBrand = missingBrand('score_consumption', args?.brand, true);
      if (noBrand) return noBrand;
      const errors = validateBrandInput(args?.brand);
      if (errors.length) return text({ error: FAILS_SCHEMA, errors }, true);
    }
    if (!Array.isArray(args?.refs)) return text({ error: 'score_consumption requires `refs`: an array of token refs' }, true);
    const bad = scoreInputErrors(args.refs, args.pairs);
    if (bad.length) return text({ error: 'score_consumption input failed validation', errors: bad }, true);
    const b = ref ?? buildBrand(args.brand);
    if (refused(b)) return b;
    const { theme, built: { tree } } = b;
    const out: Record<string, unknown> = { consumption: scoreConsumption(args.refs as string[], tree, theme.root) };
    // Pairs are optional: contract compliance is a different question from ref hygiene, and an agent
    // that only reports the tokens it named should still get the first two metrics.
    if (Array.isArray(args.pairs) && args.pairs.length) out.contracts = scoreContractCompliance(args.pairs as UsedPair[], theme, tree);
    return structured(out);
  }

  if (name === 'theme_from_brief') {
    if (typeof args?.brief !== 'string') return text({ error: 'theme_from_brief requires `brief`: a design.md string' }, true);
    // A malformed brief is a TOOL error, not an RPC one — the model wrote it and can fix it, which is
    // exactly the case the spec says to report with isError so the client can feed it back.
    // #4118: the SAME dialect detection `cli.ts` runs. A standard design.md (a flat `colors:` hex map, the shape
    // an extraction exports) goes through the standard converter; anything else is the engine-native dialect.
    // Before this the tool ran only `parseDesignMd`, so every standard brief was refused as a malformed BrandInput.
    let input: unknown;
    let report: Record<string, unknown>;
    try {
      const std = parseStandardDesignMd(args.brief);
      if (isStandardDesignMd(std)) {
        const { input: converted, classification, xApplied, xWarnings } = standardToBrandInput(std);
        input = converted;
        report = { dialect: 'standard', classification: classification.log, xApplied, xWarnings };
      } else {
        // No report keys here: an engine-native brief returns exactly theme_brand's sections plus
        // `derivedBrandInput` (#1868 holds the two key sets equal).
        const md = parseDesignMd(args.brief);
        input = md.input;
        // What was changed to read the brief (#7066, #6777); no key when nothing was, so the sections stay theme_brand's.
        report = md.notes ? { repaired: md.notes } : {};
      }
    }
    catch (e) { return text({ error: `could not parse the design.md brief: ${(e as Error).message}` }, true); }
    // Same default as theme_brand (#1868): the description promises the same payload, and an empty
    // default silently dropped the decisions log from every call that named no sections.
    const result = themePayload(input, Array.isArray(args.include) ? args.include : [...DEFAULT_THEME_SECTIONS]);
    if (result.isError) return result;
    // Report what the brief RESOLVED to. A brief is lossy by nature, and an agent cannot correct a
    // misreading it never sees — this is the field that makes the round trip debuggable.
    const payload = JSON.parse(result.content[0].text);
    payload.derivedBrandInput = input;
    Object.assign(payload, report);
    return structured(payload);
  }

  if (name === 'theme_brand') {
    const { brand, include } = readThemeArgs(args);
    return themePayload(brand, include, brandsArg(args));
  }

  return text({ error: `Unknown tool: ${name}` }, true);   // #4200 C: one casing, the protocol error's
};

/** Handle one JSON-RPC message. Returns the response, or `null` for a notification
 *  (which gets no reply). Pure: `brandSchema` and the served `skills` are injected so there is no file I/O here. */
export const handleRpc = (req: RpcRequest, brandSchema: unknown, io?: ExportIo, skills: readonly ServedSkill[] = []): RpcResponse | null => {
  const id = req.id ?? null;
  /** Every result carries `resultType: 'complete'` and identifies the server in `_meta`, both required
   *  of a 2026-07-28 server. Added unconditionally: an older client ignores fields it does not know,
   *  and the spec tells newer clients to treat a MISSING `resultType` as `complete` anyway — so the
   *  only shape that is wrong for somebody is a version-branched one. */
  const ok = (result: Record<string, unknown>): RpcResponse =>
    ({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result, _meta: { [META.serverInfo]: SERVER_INFO } } });
  const err = (code: number, message: string, data?: unknown): RpcResponse =>
    ({ jsonrpc: '2.0', id, error: { code, message, ...(data !== undefined ? { data } : {}) } });

  // Statelessness means the version arrives on the REQUEST, not from a remembered handshake. An
  // absent version is treated as "whatever this server speaks" rather than rejected: older clients
  // never send it, and refusing them would defeat the dual support this is here to provide.
  const asked = (req.params?._meta as Record<string, unknown> | undefined)?.[META.protocolVersion];
  if (typeof asked === 'string' && !(PROTOCOL_VERSIONS as readonly string[]).includes(asked)) {
    return err(ERR.unsupportedProtocolVersion, `unsupported protocol version: ${asked}`, { supported: PROTOCOL_VERSIONS });
  }

  switch (req.method) {
    // 2026-07-28 — MUST implement. The up-front version/capability probe that replaces the handshake.
    case 'server/discover':
      return ok({ protocolVersions: [...PROTOCOL_VERSIONS], capabilities: CAPABILITIES, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });

    // 2024-11-05 — removed by the newer revision, kept answering so pinned clients still work.
    // Echoes the client's version when it is a handshake revision we speak. Otherwise it answers
    // HANDSHAKE_PROTOCOL_VERSION, never `2026-07-28` (#1867). The spec's MUST is "another version it
    // supports"; its SHOULD says the latest, which we read as the latest a handshake client can use,
    // because `2026-07-28` has no `initialize` and a client that sent one cannot use that answer.
    case 'initialize': {
      return ok({ protocolVersion: negotiateHandshakeVersion(req.params?.protocolVersion), capabilities: CAPABILITIES, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
    }
    case 'notifications/initialized':
    case 'initialized':
      return null; // notification — no response
    case 'ping':      // also removed by 2026-07-28; harmless to keep answering
      return ok({});

    case 'tools/list':
      // `ttlMs` + `cacheScope` are required of a 2026-07-28 list result. This catalogue is a static
      // array — it cannot vary per caller and never changes at runtime — so it is `public` and the
      // TTL is generous. Order is the array's order, which satisfies the deterministic-ordering SHOULD.
      return ok({ tools: toolDefs(brandSchema), ttlMs: 3_600_000, cacheScope: 'public' });

    case 'tools/call': {
      const name = req.params?.name;
      if (!name) return err(-32602, 'tools/call requires params.name');
      // An unknown TOOL is a protocol error (the request names something that does not exist); a tool
      // that ran and failed is an `isError` result. -32602 per the spec's own example.
      if (!toolDefs(brandSchema).some((t) => t.name === name)) return err(-32602, `Unknown tool: ${name}`);
      return ok(callTool(name, req.params?.arguments ?? {}, brandSchema, io) as unknown as Record<string, unknown>);
    }

    // #5293: Skills over MCP. Every result carries the cache hint a 2026-07-28 list result needs; the skills are read
    // once when the server starts, so they cannot change under a client and are the same for every caller.
    case 'skills/list':
      return ok({ skills: skills.map((s) => s.entry), ...SKILLS_CACHE });
    case 'skills/get': {
      const uri = req.params?.uri;
      const hit = skills.find((s) => s.entry.uri === uri);
      if (!hit) return err(-32602, `No skill is served at ${String(uri)}. skills/list names each skill's uri.`, { uri });
      return ok({ skill: hit.entry, ...SKILLS_CACHE });
    }
    // #5170: the one start-here prompt. Same cache hint as the other list results; it is a constant.
    case 'prompts/list':
      return ok({ prompts: [START_PROMPT], ...SKILLS_CACHE });
    case 'prompts/get': {
      const pname = req.params?.name;
      if (pname !== START_PROMPT.name) return err(-32602, `No prompt is named ${String(pname)}. prompts/list names each prompt; this server has ${START_PROMPT.name}.`, { name: pname });
      return ok({ description: START_PROMPT.description, messages: [{ role: 'user', content: { type: 'text', text: INSTRUCTIONS } }] });
    }
    case 'resources/list':
      // The skill files are not listed: a client finds them through `skills/list` (as the SDK's extension serves them).
      return ok({ resources: [], ttlMs: SKILLS_CACHE.ttlMs, cacheScope: SKILLS_CACHE.cacheScope });
    case 'resources/templates/list':
      return ok({ resourceTemplates: [{ uriTemplate: `${SKILL_BASE}{+path}`, name: 'io.modelcontextprotocol/skills' }], ttlMs: SKILLS_CACHE.ttlMs, cacheScope: SKILLS_CACHE.cacheScope });
    case 'resources/read': {
      const uri = req.params?.uri;
      if (typeof uri !== 'string' || !uri.startsWith(SKILL_BASE)) return err(-32602, `Resource not found: ${String(uri)}. This server serves skill files only, at ${SKILL_BASE}<skill>/<path>.`, { uri });
      const [name, ...rest] = uri.slice(SKILL_BASE.length).split('/');
      const path = rest.join('/');
      const files = skills.find((s) => s.entry.uri === `${SKILL_BASE}${name}/SKILL.md`)?.files;
      // Own keys only: `constructor`, `toString` or `__proto__` must not read as a file (#5503 review).
      const text = files && Object.hasOwn(files, path) ? files[path] : undefined;
      if (text === undefined) return err(-32602, `Resource not found: ${uri}. skills/list names each skill file's uri.`, { uri });
      return ok({ contents: [{ uri, mimeType: skillMimeType(path), text }] });
    }
    default:
      return err(-32601, `method not found: ${req.method}`);
  }
};

/** Reads each of `ENGINE_SKILLS` from `<root>/skills/<name>/` (every file in the folder). A skill that cannot be read
 *  or does not parse is left out and named in `problems`, and the server still starts: the tools do not need it. */
export const loadEngineSkills = (root: string): { skills: ServedSkill[]; problems: string[] } => {
  const skills: ServedSkill[] = [];
  const problems: string[] = [];
  const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
  for (const name of ENGINE_SKILLS) {
    const dir = join(root, 'skills', name);
    try {
      const files: Record<string, string> = {};
      for (const rel of (readdirSync(dir, { recursive: true }) as string[]).map((r) => r.split('\\').join('/')).sort()) {
        // A dotfile (`.DS_Store`, an editor's swap file) is local noise, never part of a skill.
        if (rel.split('/').some((seg) => seg.startsWith('.'))) continue;
        if (statSync(join(dir, rel)).isFile()) files[rel] = readFileSync(join(dir, rel), 'utf8');
      }
      skills.push({ entry: skillEntry(name, files, sha256), files });
    } catch (e) { problems.push(`${name}: not served — ${(e as Error).message}`); }
  }
  return { skills, problems };
};

// --------------------------------------------------------------------------- I/O shell
// stdio transport: newline-delimited JSON-RPC (MCP messages carry no embedded newlines).
// Read stdin, dispatch each line, write single-line responses to stdout; stderr is the log.
const isMain = isEntry(import.meta.url);
if (isMain) {
  const here = dirname(fileURLToPath(import.meta.url));
  const brandSchema = JSON.parse(readFileSync(resolve(here, './schema/theme-schema.json'), 'utf8'));
  const send = (msg: RpcResponse) => process.stdout.write(JSON.stringify(msg) + '\n');
  // The one place real filesystem access is granted. `callTool` stays pure and takes this as a port,
  // so the test suite drives the same code path with an in-memory fake and never touches a disk.
  const fsIo: ExportIo = {
    mkdir: (dir) => { mkdirSync(dir, { recursive: true }); },
    writeFile: (path, content) => { writeFileSync(path, content); },
    readFile: (path) => (lstatSync(path, { throwIfNoEntry: false })?.isFile() ? readFileSync(path, 'utf8') : null),
    removeFile: (path) => { rmSync(path, { force: true }); },
    buildCss: buildBrandCss,
    absolute: (dir) => resolve(dir),
  };
  // #5293: the shipped skills, from the checkout this file sits in (never the working directory).
  const { skills, problems } = loadEngineSkills(resolve(here, '../..'));
  for (const p of problems) process.stderr.write(`[prism3 MCP] skill ${p}\n`);
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    buf += chunk;
    let nl: number;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let parsed: unknown;
      try { parsed = JSON.parse(line); }
      // #4200 A (DRAFT): the next action, not only the code.
      catch { send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error: a line on stdin is not JSON; send one JSON-RPC object per line' } }); continue; }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'invalid request: a line on stdin is JSON but not an object; send one JSON-RPC object per line' } });
        continue;
      }
      const req = parsed as RpcRequest;
      let res: RpcResponse | null;
      try { res = handleRpc(req, brandSchema, fsIo, skills); }
      // #4200 B (DRAFT): the backstop says the failure is the server's, so the caller does not rewrite a valid input.
      catch (e) { res = { jsonrpc: '2.0', id: req.id ?? null, error: { code: -32603, message: `${req.method ?? 'the request'} failed inside the server: ${(e as Error).message}. The input may be valid; report it with the request that caused it.` } }; }
      if (res) send(res);
    }
  });
  process.stderr.write(`prism3 MCP server ready (stdio) — protocols ${PROTOCOL_VERSIONS.join(', ')} — tools: ${toolDefs(brandSchema).map((t) => t.name).join(', ')} — skills: ${skills.map((s) => s.entry.frontmatter.name).join(', ')}\n`);
}
