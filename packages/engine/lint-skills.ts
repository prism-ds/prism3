/**
 * Prism3 engine — SKILLS GATE (#492).
 *
 *   npx tsx packages/engine/lint-skills.ts
 *
 * A `SKILL.md` is a **shipped artifact that makes factual claims about the engine**, and until now it
 * was the only shipped surface with no gate — `out/**`, the emitted schema contracts and `apps/studio/dist`
 * are all scanned, `skills/**` was not. That is #281's shape on a surface we had not covered:
 * committed, consumed, and unread by any check.
 *
 * The live proof this exists for: `prism3-theme` still teaches "map adjectives → levers, this is the
 * judgment the brief pays for" — a workflow #471 replaced with a controlled vocabulary the engine
 * resolves *and logs*. An agent following it hand-picks numbers and loses the audit trail the issue
 * existed to create. **A skill describing a stale API is worse than no skill, because an agent trusts
 * it.**
 *
 * WHAT THIS CATCHES, and the design note that matters: the obvious check — "every name a skill
 * quotes must resolve" — would NOT have caught that defect. `radiusScale` resolves fine; what rotted
 * was the prose around it, plus the total absence of `personality`. Measured before building, which
 * is the only reason the coverage check below exists at all. So there are two different scans:
 *
 *   1-3. REFERENCE checks — a name the skill quotes must still exist (dead references).
 *   4.   COVERAGE check   — a surface the engine grew must appear in the skill that documents it, NAMED as a
 *        property (a code span or a fenced example's top-level key, never an English word), and one level down
 *        for `NESTED_COVERAGE`'s parents (#4173).
 *   5.   IDENTIFIER check — an all-caps name a skill quotes (`MUST_COVER`, `ENGINE_VERSION`) is declared
 *        in the source file the skill places it in, or in some source file when it names none (#1725).
 *   6.   DISCOVERY check  — every skill under `skills/` has a `.claude/skills/<name>` symlink to it, so a
 *        Claude Code session in this repo loads it without being told to (#2677, Q320.2).
 *   9.   RETIRED NAME check — a renamed skill's old name appears nowhere in the repo outside the dated
 *        history, except on a line that also names the new one (a redirect), and no file is named after it (#3412).
 *   10.  STATED DEFAULT check — each default a lever-table row states is the one `levers.ts` (or, for a non-lever
 *        row, `theme-schema.json`) declares (#3385).
 *   8d.  RULE PHRASE check — each hard-won rule `RULE_PHRASES` registers keeps its key phrase in its skill's section,
 *        or fails by the rule's id (#5226).
 *   11.  ROUTING check — each prompt in `skill-routing.json` names words that the right skill's front matter says and
 *        the wrong skills' do not (#5226).
 *   12.  PACK check — a skill split into an entry and pack files beside it has every pack scanned, and every pack
 *        linked from the entry; an unlinked pack, or a link to a pack that is not there, fails by the pack's name (#4442).
 *   13.  ENTRY CAP check — a `SKILL.md` over `ENTRY_CAP` lines or bytes fails by its name; a skill not split yet is
 *        admitted by name in `NOT_SPLIT`, and fails there once it fits (#5164).
 *   14.  SETTLED RULE check — each entry in the build-component skill's `rules-*.md` files states an obligation, the
 *        mistake it forbids and the decision that settled it; every decision cited is in the decisions index, and every
 *        component authoring decision in that index is cited by a rule (#4443).
 *   15.  FIGMA NAME check — a variable or style name written the way Figma shows it (`prism/space/200`, `shadow-dark/*`)
 *        is one the engine writes to a file (#2677).
 *   16.  SIDECAR KEY check — a field of the emitted `<brand>.ai.json` that a skill names is one the engine writes, whether
 *        as a path from the file's root (`icons.map`), as a field with its value (`consume: "…"`), or as a bare word in
 *        the paragraph or list item that names the file (#5573), which `prism3-build-ui` also writes as plain `.ai.json`
 *        (#6170). Expected: the keys walked off `buildAiMetadata`.
 *   17.  AGENT COMMAND check — a command in a skill's `Command` table is one the plugin answers, and no hyphenated name in a
 *        skill is a near miss of one (#5972). Expected: `AGENT_COMMANDS`, read as text from the plugin's protocol.
 *
 * Check 4 is the one that fires on the real defect, and it is deliberately opt-in per skill
 * (`documents: brandInput` in the frontmatter) rather than inferred — the same "declare it, don't
 * parse prose for it" rule `figmaProperties` follows.
 *
 * WHAT IT CANNOT SEE, stated because a gate that hides its ceiling gets trusted past it: prose that
 * is merely out of date while every name in it still resolves and every surface is mentioned. No
 * mechanical check reads advice for correctness. This gate keeps the *names* honest; a human or a
 * review keeps the *judgment* honest.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme } from './theme';
import { buildTree } from './tree';
import { buildAiMetadata } from './ai-metadata';
import { toolDefs } from './mcp';
import { leverManifest } from './levers';
import { figmaArtifacts } from './emit-figma';
import { componentDefs } from './components/index';
import { ICON_NAMES } from './icon-glyphs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const skillsDir = resolve(repo, 'skills');

// ---- the reference sets, derived from the ENGINE rather than restated ---------------------------
const probe = brandTheme({ id: 'lint', primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 } } as never);
const { tree } = buildTree(probe);
const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;

/** Every root-relative token path AND every proper suffix of one.
 *
 *  Suffixes matter because skills speak in ROLE terms — a skill writes `border.primary`, the tree
 *  holds `color.border.primary`. Requiring the full path would fail every skill for being readable. */
const tokenPathSet = (): Set<string> => {
  const out = new Set<string>();
  const walk = (node: unknown, prefix: string): void => {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k.startsWith('$')) continue;
      const path = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && '$value' in (v as object)) {
        const segs = path.split('.');
        for (let i = 0; i < segs.length; i++) out.add(segs.slice(i).join('.'));
      } else if (v && typeof v === 'object') {
        const segs = path.split('.');
        for (let i = 0; i < segs.length; i++) out.add(segs.slice(i).join('.')); // families too, for `type.*`
        walk(v, path);
      }
    }
  };
  walk((tree as Record<string, unknown>)[root], '');
  return out;
};
const TOKEN_PATHS = tokenPathSet();

/** The same paths, except a `core.*` path counts only WHOLE (and its families from `core` down), never by a
 *  suffix (#2677). The primitives live under `core` (`core.palette.primary.600`, `core.dimension.16`,
 *  `core.font.weight-role.emphasis`), and a skill that writes `palette.primary.600` hands an agent a name
 *  that resolves to nothing at the tree root. The suffix rule above exists so a skill can say `border.primary`
 *  for `color.border.primary`; `color.` is a role namespace a reader expects to drop, and the `.ai.json`
 *  drops it too. `core.` is not: it is what marks a token as a private primitive. The consume skill named
 *  three primitives without it for as long as the tree has had a `core` level, and every scan passed. */
const QUALIFIED_PATHS = ((): Set<string> => {
  const out = new Set<string>();
  const walk = (node: unknown, prefix: string): void => {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k.startsWith('$')) continue;
      const path = prefix ? `${prefix}.${k}` : k;
      const segs = path.split('.');
      if (segs[0] === 'core') out.add(path);
      else for (let i = 0; i < segs.length; i++) out.add(segs.slice(i).join('.'));
      if (v && typeof v === 'object' && !('$value' in (v as object))) walk(v, path);
    }
  };
  walk((tree as Record<string, unknown>)[root], '');
  return out;
})();
/** Does a quoted dotted name resolve in `set`? Shared by the dead-path scan and the core-prefix scan. */
const resolvesIn = (raw: string, set: Set<string>): boolean =>
  raw.endsWith('.*')
    ? [...set].some((p) => p.startsWith(raw.slice(0, -1)))
    : raw.includes('*')
      ? [...set].some((p) => new RegExp(`^${raw.replace(/[.]/g, '\\.').replace(/\*/g, '[a-z0-9-]+')}$`).test(p))
      : set.has(raw);

/**
 * 15. FIGMA NAMES (#2677). An agent that writes to a file sends a variable's exact Figma name (`set-layout` takes nothing
 * else), and no scan read a name with slashes: the rebind skill gave `space/16`, a variable no file holds, and the write it
 * taught is refused. The set is every variable and style name the engine writes, without the brand's root, for a brand with
 * Arabic type, a gradient and a second brand, so the optional collections are in it too. A quoted name is read as a claim
 * only when its first segment is one a real name starts with, so a path or a layer name (`docs/public`, `rtl/text-field`)
 * is not. A name may carry the default root, `prism/`.
 *
 * MUTATION VERIFIED: `prism/space/200` back to `space/16` in the rebind skill fails as `dead Figma name`, by that name.
 * WHAT IT CANNOT SEE: a pixel value given beside a real name, and a name whose first segment is itself misspelled.
 */
const FIGMA_NAMES = ((): Set<string> => {
  const theme = brandTheme({
    id: 'lint', root: 'prism', primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 }, gradients: true,
    typography: { scripts: { arabic: { font: 'Noto Sans Arabic' } } }, customModes: [{ name: 'second', base: 'light' }],
  } as never);
  const files = figmaArtifacts(theme).artifacts.map((a) => JSON.parse(a.content) as { variables?: { name: string }[]; styles?: { name: string }[] });
  return new Set(files.flatMap((f) => [...(f.variables ?? []), ...(f.styles ?? [])].map((v) => v.name.replace(/^prism\//, ''))));
})();
const FIGMA_HEADS = new Set([...FIGMA_NAMES].map((n) => n.split('/')[0]));
const SLASHED = /^[a-z][a-z0-9-]*(?:\/[a-z0-9*-]+)+$/;
const resolvesInFigma = (raw: string): boolean =>
  raw.endsWith('/*') ? [...FIGMA_NAMES].some((n) => n.startsWith(raw.slice(0, -1))) : FIGMA_NAMES.has(raw);

/** Lever KEYS are dotted too (`neutral.hue`, `typography.typeScale`) and are a legitimate thing for
 *  an authoring skill to quote — they are just not token paths. Accepted alongside them, because the
 *  first run flagged `neutral.hue` as dead when it is a required input field. A dotted name is a
 *  claim about *some* engine surface; the gate's job is that it resolves against one of them. */
const LEVER_KEYS = new Set(leverManifest.map((l) => l.key));
/** Retired levers (#2677): `deprecated` in the manifest, still accepted so old brand files load, and changing
 *  nothing. A skill that quotes one must say so on the same line, or it teaches an author a no-op as a live
 *  setting. Read from the manifest, never listed here, so the next retirement is covered the day it lands. */
const RETIRED_LEVERS = new Set(leverManifest.filter((l) => (l as { deprecated?: unknown }).deprecated).map((l) => l.key));

const TOOL_NAMES = new Set(toolDefs({}).map((d) => d.name));
/** `.ai.json` field names — the metadata vocabulary a consume-side skill legitimately quotes. */
const AI_FIELDS = (() => {
  const ai = buildAiMetadata(probe, tree) as Record<string, unknown>;
  const out = new Set(Object.keys(ai));
  for (const key of Object.keys(ai).filter((k) => k.endsWith('_fields'))) {
    const v = ai[key];
    if (Array.isArray(v)) v.forEach((n) => out.add(String(n)));
    else if (v && typeof v === 'object') Object.keys(v).forEach((n) => out.add(n));
  }
  // Sub-fields (`contrast_with[].requirement`, `usage_limit.body_text_alternative`) are fields too. Keyed
  // maps whose keys are data — modes, CSS properties — are not vocabulary, so they are not descended.
  const sub = (v: unknown): void => {
    if (Array.isArray(v)) { v.forEach(sub); return; }
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { out.add(k); if (k !== 'mode_overrides' && k !== 'resolves_to') sub(x); }
  };
  for (const tier of ['color', 'typography', 'layout', 'motion', 'gradient', 'primitives']) {
    const t = ai[tier];
    if (t && typeof t === 'object') for (const e of Object.values(t)) if (e && typeof e === 'object') for (const [k, x] of Object.entries(e)) if (k !== 'mode_overrides' && k !== 'resolves_to') sub(x);
  }
  // A motion preset's fields (#2857): `motion_presets` is keyed by preset name, which is data, so its entries' own keys
  // (`duration`, `easing`, `reduced_duration`) are the vocabulary, as a tier's entries' keys are above.
  const presets = ai.motion_presets;
  if (presets && typeof presets === 'object') for (const e of Object.values(presets)) if (e && typeof e === 'object') Object.keys(e).forEach((n) => out.add(n));
  // Frontmatter keys a skill file declares about itself.
  ['when_to_use', 'disable_model_invocation'].forEach((n) => out.add(n));
  return out;
})();

/**
 * 16. THE SIDECAR'S OWN KEYS (#5573), as dotted paths from the file's root. A skill tells an agent to read `icons.map`, and
 * until this check no gate read that name: a dotted one failed as a dead token path even when it was real, so the skill
 * wrote its keys bare, and a bare word was read by nothing.
 *
 * EXPECTED is walked off an EMISSION (docs/34), a probe brand with an `icons` block, never a list copied from a skill.
 * The published JSON Schema is read for one thing: which objects are keyed by DATA (a token path, a preset name, an icon
 * name). Those keys are not vocabulary, so their entries' fields attach to the block itself (`motion_patterns.tracks`). A
 * key the emission stops writing leaves this set even while the schema still lists it.
 *
 * A segment that also starts a token path or a lever key (`motion`, `color`, `typography`) keeps meaning the token: those
 * names resolve through scans 1 and 1b first, and fail there.
 *
 * WHAT IT CANNOT SEE: a bare key in a paragraph that does not name the file. A bare word is English there.
 */
const SIDECAR = ((): { paths: Set<string>; keys: Set<string>; roots: Set<string>; prose: [string, string][] } => {
  const t = brandTheme({ id: 'lint-icons', primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 }, icons: { map: { plus: 'add' }, glyphs: { add: { path: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z' } } } } as never);
  const built = buildTree(t).tree as Record<string, unknown>;
  const ai = buildAiMetadata(t, built);
  type Schema = { $ref?: string; properties?: Record<string, Schema>; patternProperties?: Record<string, Schema>; additionalProperties?: boolean | Schema; items?: Schema };
  const doc = JSON.parse(readFileSync(resolve(here, 'schema/ai-metadata.schema.json'), 'utf8')) as Schema & { $defs: Record<string, Schema> };
  const follow = (s: Schema | undefined): Schema => (s?.$ref ? follow(doc.$defs[s.$ref.replace('#/$defs/', '')]) : s ?? {});
  const paths = new Set<string>(), keys = new Set<string>(), prose = new Map<string, [string, string]>();
  const walk = (v: unknown, s: Schema, at: string): void => {
    if (Array.isArray(v)) { v.forEach((x) => walk(x, follow(s.items), at)); return; }
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      const data = s.properties?.[k] ? undefined : typeof s.additionalProperties === 'object' ? s.additionalProperties
        : Object.entries(s.patternProperties ?? {}).find(([re]) => new RegExp(re).test(k))?.[1];
      if (data) { walk(x, follow(data), at); continue; }
      const path = at ? `${at}.${k}` : k;
      paths.add(path); keys.add(k);
      if (typeof x === 'string') prose.set(`${k} ${x}`, [k, x.replace(/`/g, '')]);
      walk(x, follow(s.properties?.[k]), path);
    }
  };
  walk(ai, doc, '');
  const taken = new Set([...Object.keys(built[Object.keys(built).find((k) => !k.startsWith('$'))!] as object), ...[...LEVER_KEYS].map((k) => k.split('.')[0])]);
  return { paths, keys, roots: new Set(Object.keys(ai).filter((k) => !taken.has(k))), prose: [...prose.values()] };
})();
/** A path from the sidecar's root. Its own shape, wider than `DOTTED`: the file's keys carry underscores and capitals. */
const SIDECAR_PATH = /^[a-z][a-z_]*(?:\.[A-Za-z][A-Za-z0-9_-]*)+$/;
/** The bare words a paragraph about the sidecar may also quote: an icon's name, an MCP tool or one of its inputs, and the
 *  guidance fields of a component entry (`whenToUse`). */
const BESIDE_SIDECAR = new Set<string>([...ICON_NAMES, ...toolDefs({}).flatMap((d) => [d.name, ...Object.keys((d.inputSchema as { properties?: object }).properties ?? {})]), ...componentDefs.flatMap((d) => Object.keys(d.ai))]);

/**
 * 5. WHERE EVERY ALL-CAPS IDENTIFIER IS DECLARED (#1725). `prism3-build-component` teaches an author which
 * hand-kept lists to join, by the lists' names (`INTERACTIVE`, `NO_SIZE_AXIS`, `COMPOSED_GLYPH`, …). A gate
 * that renames one leaves the skill pointing at nothing, and scans 1-3 never read the name: it is not dotted,
 * not snake_case, not a path. Measured before this check existed: renaming `COMPOSED_GLYPH` in the skill
 * exited 0.
 *
 * THE INDEX is read from the SOURCE, never from the skills: name → every `.ts` file that declares it with
 * `const`/`let`/`var`/`function`/`class`/`enum`/`type`/`interface`. Scope: every `.ts` file under
 * `packages/`, `apps/` and `tools/`, and at the repo root (`verify.ts`), skipping `node_modules`, `dist` and
 * `out`. A name bound only by destructuring or re-export is not in it; a skill quoting one fails, and the
 * fix is to widen `DECL` here with a self-check sample, not to drop the quote.
 *
 * A DECLARATION STARTS A LINE (#1725 review). The first cut matched the keyword anywhere, so prose and
 * payload strings declared names: "the type SET" in a comment, "a var Ref Legacy really exports", `const PLAN=` inside
 * an emitted script's template. That is the dangerous direction, since a word a skill invents passes because
 * a comment happens to say it. So `DECL` requires the keyword to open a line, after indentation and an
 * optional `export`/`declare`/`async`/`abstract`. A comment line opens with `*` or `//`, and a declaration
 * inside a one-line payload string does not open its line, so neither reaches the index. Stripping comments
 * first was tried and measured worse: a `/*` inside a glob string (`components/*.ts`) opened a "comment" that
 * ate real code up to the next `*\/`, and the index lost 166 names, `CONTROL_DEFS` among them. What anchoring
 * still admits, stated as its ceiling: a line inside a MULTI-line template literal or block comment that
 * itself opens with a declaration keyword and no `*`. The corpus had none of those among the names the skills
 * quote when this was written.
 */
const DECL = /^[ \t]*(?:export[ \t]+)?(?:declare[ \t]+)?(?:const|let|var|enum|type|interface|(?:async[ \t]+)?function\*?|(?:abstract[ \t]+)?class)[ \t]+([A-Z][A-Z0-9_]*)\b/gm;
/** One file's declared all-caps names. Exported for the self-check, which drives it with a fixture. */
export const declaredNames = (source: string): Set<string> => new Set([...source.matchAll(DECL)].map((m) => m[1]));
const SOURCE_SKIP = new Set(['node_modules', 'dist', 'out', '.git']);
const sourceFiles = (): string[] => {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (SOURCE_SKIP.has(e.name)) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.ts')) out.push(relative(repo, p));
    }
  };
  for (const d of ['packages', 'apps', 'tools']) if (existsSync(join(repo, d))) walk(join(repo, d));
  for (const e of readdirSync(repo)) if (e.endsWith('.ts')) out.push(e);
  return out;
};
const SOURCES = sourceFiles();
/** name → the files declaring it, over `[file, source]` pairs. The live index and the self-check's fixture
 *  index are both built here, so the fixture tests the code that builds the real one. */
const indexOf = (files: [string, string][]): Map<string, Set<string>> => {
  const out = new Map<string, Set<string>>();
  for (const [f, src] of files)
    for (const n of declaredNames(src)) {
      if (!out.has(n)) out.set(n, new Set());
      out.get(n)!.add(f);
    }
  return out;
};
const DECLARED = indexOf(SOURCES.map((f) => [f, readFileSync(join(repo, f), 'utf8')]));

/**
 * THE RULE FOR WHICH WORDS ARE CLAIMS, stated because all-caps is not only code. Every backticked word that
 * is entirely `[A-Z0-9_]` (two characters or more, a letter first) is read as a claim that an identifier by
 * that name is declared. That includes single words with no underscore: `TAXONOMY`, `STATES`, `INTERACTIVE`
 * and `EXCLUDED` are four real list constants the build-component skill quotes today, so requiring an
 * underscore would silently drop them. An all-caps word that is NOT an identifier (an acronym a skill sets in
 * code font, or a name the skill says is not built yet) is admitted HERE, by name, with the reason. It is
 * never handled by narrowing `UPPER`. Same rule as `NOT_EN_GB` in `lint-us-english.ts`: a false positive is
 * fixed by an admission, never by a narrower scan. The counter-example exemption (`not `X``) applies too,
 * as it does to every name.
 *
 * Both directions, so the list cannot rot: an admitted word that becomes a declared identifier fails as
 * stale (drop the admission and let its location be checked), and so does one no skill quotes any more.
 */
const UPPER = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;
const NOT_DECLARED: Record<string, string> = {};
/** Admitted words a real skill quoted this run, for the stale-admission check. Cleared after the self-check. */
const admittedSeen = new Set<string>();

/**
 * WHERE A SKILL PLACES A NAME. Two forms, both read from the skill's own text, and checked in this order:
 *   - PROSE: the name followed by ` in ` and a backticked `*.ts` path or `lint-*` gate, across a line break
 *     too ("`VARIANT_AXES` in\n`packages/engine/component-schema.ts`").
 *   - TABLE ROW: a markdown row whose FIRST cell names a `*.ts` path or a `lint-*` gate. Every name in that
 *     row belongs to that file. This is the build-component gate table, and it is the reason a location is
 *     needed at all: `MUST_COVER` is declared in six gates, so "declared somewhere" would pass a rename of the
 *     one the row means.
 * Neither form → the name must be declared in EXACTLY ONE source file (#1725 review). Declared in more than
 * one, an unplaced name is AMBIGUOUS and fails by name: "somewhere" would pass a rename of the one the skill
 * means while another file keeps the name alive. `STATES` was the live case, declared in `component-schema.ts`,
 * `test.ts` and two studio files; renaming the schema's passed. The fix is a placement in the skill. A `*.ts` path resolves from the repo root,
 * as scan 3 reads it. A `lint-*` gate resolves to the one source file named `<gate>.ts`; none, or more than
 * one, is a finding, because falling back to "anywhere" would hide exactly the rename this exists to see.
 */
const SITE = /^(lint-[a-z0-9-]+|[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.ts)$/;
const siteFile = (site: string): { file?: string; why?: string } => {
  if (site.endsWith('.ts')) return existsSync(resolve(repo, site)) ? { file: relative(repo, resolve(repo, site)) } : { why: `${site} does not exist` };
  const hits = SOURCES.filter((f) => f === `${site}.ts` || f.endsWith(`/${site}.ts`));
  return hits.length === 1 ? { file: hits[0] } : { why: `gate \`${site}\` resolves to ${hits.length ? hits.join(', ') : 'no source file'}` };
};
const placedIn = (text: string, at: number, len: number): string | undefined => {
  const prose = /^\s+in\s+`([^`\n]+)`/.exec(text.slice(at + len));
  if (prose && SITE.test(prose[1])) return prose[1];
  const start = text.lastIndexOf('\n', at) + 1;
  const line = text.slice(start, text.indexOf('\n', at) === -1 ? undefined : text.indexOf('\n', at));
  if (!line.startsWith('|')) return undefined;
  const first = line.split('|')[1] ?? '';
  if (at - start <= line.indexOf('|', 1)) return undefined; // the name IS in the first cell
  for (const c of first.matchAll(/`([^`\n]+)`/g)) if (SITE.test(c[1])) return c[1];
  return undefined;
};

// ---- the scans ---------------------------------------------------------------------------------
/** A dotted, lowercase identifier that is unambiguously a token-path claim. Excludes filenames
 *  (`design.md`), leading-dot names (`.ai.json`), paths, and anything carrying punctuation. */
const DOTTED = /^[a-z][a-z0-9-]*(?:\.[a-z0-9*-]+)+$/;
const FILE_EXT = /\.(md|json|ts|js|html|css|png|svg)$/;
/** snake_case identifiers are either an MCP tool or an `.ai.json` field — nothing else in this repo
 *  uses that casing, which is what makes it a safe shape to require resolution for. */
const SNAKE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;

type Finding = { file: string; kind: string; detail: string };
/** The words before a name that is quoted as a counter-example ("not `x`"). */
const COUNTER = /\b(?:not|never|rather than|instead of)\s+$/i;

/** How many times each scan actually RAN. See the wiring floor at the bottom of this file — the
 *  self-check can prove a scan works without proving anything still calls it. */
const ran = { text: 0, coverage: 0, placed: 0, discovery: 0, leverKind: 0, leverDefault: 0, ownerRule: 0, retiredName: 0, routing: 0, packs: 0, cap: 0, rules: 0, sidecar: 0, command: 0 };

/**
 * Scan one skill's TEXT. Split out from `scanSkill` so the self-check can drive **this** function
 * rather than a copy of it.
 *
 * That split is the fix for a real defect, and the defect is worth stating: the first cut's
 * self-check called a private `fakeScan` — a reimplementation of this loop, 40 lines below it. The
 * shared regexes and sets were real, so it verified that *those* were intact, and could not verify
 * that anything still CALLED them. Neutering the `findings.push` here left `fakeScan` untouched, all
 * assertions passed, and the gate reported clean while the exact `action.*` regression this file was
 * written to catch walked straight through.
 *
 * **A self-check written against a reimplementation validates the copy, not the shipping code.** It
 * is #281 one layer along — there, no gate read the committed artifact; here, the self-check did not
 * read the live code path.
 *
 * Worth recording alongside it, because it is why the original mutation test missed this: the
 * mutation targeted `DOTTED`, a constant BOTH paths share, so both broke together and the pass read
 * as proof. **A mutation on a shared dependency cannot distinguish two code paths that depend on it.**
 * Mutate the call site, not the constant.
 */
/** What check 5 resolves against. The live run uses the real index and admissions; the self-check passes
 *  fixtures of its own, so a sample never depends on what the live lists happen to hold today. */
/** 17. The names an agent can send: the plugin's own list, plus the bridge's `scan-facts`, which reads through `run-code`'s
 *  channel and is not in it. Read as text, since the engine doesn't import the plugin. */
const COMMAND_LIST = /export const AGENT_COMMANDS = \[([^\]]*)\]/.exec(readFileSync(resolve(repo, 'apps/plugin/src/agent-protocol.ts'), 'utf8'))?.[1] ?? '';
const AGENT_NAMES = new Set(['scan-facts', ...[...COMMAND_LIST.matchAll(/'([a-z-]+)'/g)].map((m) => m[1])]);
/** Whether one edit turns `a` into `b`: a letter dropped, added or changed. `component-key` is a near miss of `component-keys`. */
const oneEdit = (a: string, b: string): boolean => {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < s.length && s[i] === l[i]) i++;
  return s.slice(s.length === l.length ? i + 1 : i) === l.slice(i + 1);
};
export const commandFindings = (text: string, rel: string): Finding[] => {
  const out: Finding[] = [];
  let column = -1;
  for (const line of text.split('\n')) {
    const cells = line.startsWith('|') ? line.split('|').slice(1, -1).map((c) => c.trim()) : [];
    if (!cells.length) { column = -1; continue; }
    if (cells.includes('Command')) { column = cells.indexOf('Command'); continue; }
    const name = column < 0 ? undefined : /^`([^`]+)`/.exec(cells[column] ?? '')?.[1];
    if (name === undefined) continue;
    ran.command++; // read, right or wrong: a wrong one is named below, not reported as a count short of the floor
    if (!AGENT_NAMES.has(name)) out.push({ file: rel, kind: 'unknown command', detail: `\`${name}\` is in a \`Command\` table, and the plugin answers no such command` });
  }
  for (const m of text.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) {
    const near = AGENT_NAMES.has(m[1]) ? undefined : [...AGENT_NAMES].find((c) => c.includes('-') && oneEdit(m[1], c));
    if (near && !out.some((f) => f.detail.startsWith(`\`${m[1]}\``))) out.push({ file: rel, kind: 'unknown command', detail: `\`${m[1]}\` is one letter from the command \`${near}\`, and the plugin doesn't answer it` });
  }
  return out;
};
type IdentCtx = { declared: Map<string, Set<string>>; notDeclared: Record<string, string> };
const LIVE: IdentCtx = { declared: DECLARED, notDeclared: NOT_DECLARED };

export const scanText = (text: string, rel: string, findings: Finding[], ctx: IdentCtx = LIVE): void => {
  ran.text++;
  findings.push(...commandFindings(text, rel));
  // 16, the two spellings that need their surroundings: a field with its value, and a bare word beside the file's name.
  for (const block of text.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+\.)\s)|\n(?=\|)/)) {
    // Plain `.ai.json` counts in `prism3-build-ui` alone (#6170): elsewhere it stands beside real settings of other files.
    if (!block.includes('`<brand>.ai.json`') && !(rel.startsWith('skills/prism3-build-ui/') && block.includes('`.ai.json`'))) continue;
    for (const m of block.matchAll(/`([^`\n]+)`/g)) {
      if (!/^[a-z][A-Za-z_]*$/.test(m[1]) || COUNTER.test(block.slice(Math.max(0, m.index - 16), m.index))) continue;
      if (SIDECAR.keys.has(m[1])) ran.sidecar++;
      else if (!BESIDE_SIDECAR.has(m[1])) { ran.sidecar++; findings.push({ file: rel, kind: 'dead sidecar key', detail: `\`${m[1]}\` stands beside \`<brand>.ai.json\`, and the engine writes no such key there` }); }
    }
  }
  // A field quoted with its sentence: the words say it is the sidecar's (some entry's text opens with them), so the field has
  // to be the one that holds them. Sentences only (a capital first): `kind: "text"` is another file's.
  for (const m of text.matchAll(/`([a-z][a-z_]*): "([A-Z][^`"]*?)\s*…?"`/g)) {
    const at = SIDECAR.prose.filter(([, t]) => t.startsWith(m[2])).map(([k]) => k);
    if (at.length) ran.sidecar++;
    if (at.length && !at.includes(m[1])) findings.push({ file: rel, kind: 'dead sidecar key', detail: `\`${m[1]}: "${m[2]}…"\` quotes a sentence the engine writes in \`${at[0]}\`` });
  }
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const raw = m[1].trim();
    if (!raw || FILE_EXT.test(raw) || raw.startsWith('.') || /[\s/:<>{}|[\]()]/.test(raw)) continue;
    // A COUNTER-EXAMPLE is exempt, and this class was not anticipated: a skill teaching "do not guess
    // this name" has to QUOTE a name that by definition does not resolve. `prism3-build-ui` says
    // "it's `color.foreground.success-subtle` …, not `color.feedback.success.surface`" — flagging
    // that would punish the file for doing the most useful thing in it. Found on the first run
    // against real skills, which is the argument for running a new gate before trusting its design.
    if (COUNTER.test(text.slice(Math.max(0, m.index - 16), m.index))) continue;

    // 6. a retired lever is named as retired (#2677), on the line that names it
    if (RETIRED_LEVERS.has(raw)) {
      const lineStart = text.lastIndexOf('\n', m.index) + 1, lineEnd = text.indexOf('\n', m.index);
      const line = text.slice(lineStart, lineEnd < 0 ? undefined : lineEnd);
      if (!/\b(?:retired|deprecated)\b/i.test(line)) findings.push({ file: rel, kind: 'retired lever', detail: `\`${raw}\` is retired (deprecated in levers.ts: it changes nothing), and this line names it as a live setting. Say it is retired, or name the lever that replaced it` });
    }

    // 16. a path from the sidecar's root must be one the engine writes (#5573)
    if (SIDECAR_PATH.test(raw) && SIDECAR.roots.has(raw.split('.')[0])) {
      ran.sidecar++;
      if (!SIDECAR.paths.has(raw)) findings.push({ file: rel, kind: 'dead sidecar path', detail: `\`${raw}\` is not a key the engine writes in \`<brand>.ai.json\`` });
      continue;
    }

    // 1. token-path claims must still resolve (wildcards resolve as a family prefix)
    if (DOTTED.test(raw)) {
      const hit = resolvesIn(raw, TOKEN_PATHS) || LEVER_KEYS.has(raw);
      if (!hit) findings.push({ file: rel, kind: 'dead token path', detail: `\`${raw}\` does not resolve in the generated tree` });
      // 1b. a primitive is named with its `core.` prefix (#2677)
      else if (!LEVER_KEYS.has(raw) && !resolvesIn(raw, QUALIFIED_PATHS)) findings.push({ file: rel, kind: 'primitive without core', detail: `\`${raw}\` resolves only as the tail of a \`core.*\` primitive. Write the full path, \`core.${raw}\`: without the prefix it names nothing at the tree root` });
      continue;
    }

    // 2. snake_case must be a real MCP tool or a real .ai.json field
    if (SNAKE.test(raw) && !TOOL_NAMES.has(raw) && !AI_FIELDS.has(raw)) {
      findings.push({ file: rel, kind: 'unknown identifier', detail: `\`${raw}\` is neither an MCP tool (${[...TOOL_NAMES].join(', ')}) nor an .ai.json field` });
    }

    // 5. an all-caps name is declared where the skill places it, or somewhere when it places it nowhere
    if (raw.length >= 2 && UPPER.test(raw)) {
      if (raw in ctx.notDeclared) { admittedSeen.add(raw); continue; }
      const where = ctx.declared.get(raw);
      const site = placedIn(text, m.index, m[0].length);
      if (site) {
        ran.placed++;
        const { file, why } = siteFile(site);
        if (!file) findings.push({ file: rel, kind: 'unplaceable identifier', detail: `\`${raw}\` is placed in \`${site}\`, but ${why}` });
        else if (!where?.has(file)) findings.push({ file: rel, kind: 'misplaced identifier', detail: `\`${raw}\` is not declared in ${file}, where this skill places it (declared in: ${where ? [...where].join(', ') : 'no source file'})` });
      } else if (!where) {
        findings.push({ file: rel, kind: 'undeclared identifier', detail: `\`${raw}\` is not declared in any source file. If it is not a code name, admit it in NOT_DECLARED with the reason` });
      } else if (where.size > 1) {
        findings.push({ file: rel, kind: 'ambiguous identifier', detail: `\`${raw}\` is declared in ${where.size} files (${[...where].join(', ')}) and this skill does not say which. Place it: write it as \`${raw}\` in \`<path>.ts\`, or in a table row whose first cell names the file` });
      }
    }
  }

  // 3. every engine file a skill points at must exist — catches a renamed entry point
  //
  // ANY `*.ts` path, not an allow-list of prefixes (#650 PR 3). PR 1 widened this to
  // `packages/engine|Prism3` because `Prism3/` was still real; PR 3 deleted that directory, so the
  // obvious move was to narrow back to `packages/engine` alone. **Measured instead of assumed, and
  // the measurement said no:** `prism3-theme` cited `engine/lint-skills.ts` — a pre-#650 path,
  // resolving to nothing — and BOTH the two-prefix pattern and the narrowed one miss it, because it
  // carries neither prefix. A prefix allow-list can only catch a stale path that happens to be
  // stale in a way the list anticipated, which is the one property a stale path never has.
  //
  // So the pattern is now the shape of the *claim* ("this file exists") rather than a list of places
  // the engine has lived. That is strictly wider than either predecessor, needs no edit the next time
  // the engine moves, and is why the self-check below asserts the CLASS (an unprefixed stale path is
  // read) instead of naming a retired directory.
  for (const m of text.matchAll(/\b[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.(?:ts|mjs|mts)\b/g)) {
    if (!existsSync(resolve(repo, m[0]))) findings.push({ file: rel, kind: 'missing file', detail: `${m[0]} does not exist` });
  }
  // 15. A name as Figma shows it. A loop of its own, because the backtick loop above skips every quote with a slash.
  for (const m of text.matchAll(/`([^`\n]+)`/g)) {
    const name = m[1].replace(/^prism\//, '');
    if (!SLASHED.test(m[1]) || !(m[1] !== name || FIGMA_HEADS.has(name.split('/')[0]))) continue;
    if (!resolvesInFigma(name)) findings.push({ file: rel, kind: 'dead Figma name', detail: `\`${m[1]}\` is no variable or style the engine writes to a Figma file, so a command that takes the name refuses it` });
  }

};

/**
 * 4. COVERAGE — the check that fires on the real class, opt-in per skill so a skill declares what it
 * documents rather than the gate guessing from prose.
 *
 * A SEPARATE exported function for the same reason `scanText` is one, and it took a second review to
 * finish the job: the first fix routed the self-check through three of the four scans and left this
 * one inside `scanSkill`, unreachable from any assertion. Silencing its `findings.push` and stripping
 * `personality` from the skill whose job is teaching it still reported clean, exit 0 — the very
 * defect the previous round fixed, surviving in the one scan the extraction did not reach.
 *
 * **A self-check that covers three of four scans reports the same confident silence for the fourth.**
 * Partial coverage of a self-check is the same failure as no self-check, restricted to a smaller
 * surface — and the untested scan is disproportionately likely to be the interesting one, because the
 * interesting one is usually the one shaped differently enough to sit outside the common path.
 */
/** The BrandInput properties whose OWN keys the coverage scan asks for, one level down (#4173). */
export const NESTED_COVERAGE = ['typography', 'layout', 'motionPersonality'] as const;
/** Enum rows the coverage scan read from REAL skills (the self-check's samples are not counted). */
let enumRowsRead = 0;
export const scanCoverage = (text: string, rel: string, findings: Finding[]): void => {
  if (/^documents:\s*brandInput\s*$/m.test(text)) {
    ran.coverage++;
    const schema = JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8'));
    const declaredOmit = new Set(
      // `/gm`, not `/m` — `matchAll` THROWS on a non-global regex. It did, and the crash was hidden
      // because the run was piped through `grep -c`, which reported `0` and read as "clean".
      //
      // The `(?:\r?\n[ \t]+.*)*` tail reads YAML's line continuation: a long `omits:` list wraps onto
      // indented following lines, and `(.+)$` under `/m` stops at the first newline — so 7 of
      // `prism3-theme`'s 14 declared omissions were silently never parsed. Nothing surfaced it,
      // because those 7 were then "covered" by the prose scan reading the frontmatter that declared
      // them. **Two bugs that cancel read as one working feature**; fixing the scope of the prose
      // test is what made this one visible at all.
      [...text.matchAll(/^omits:[ \t]*(.*(?:\r?\n[ \t]+.*)*)/gm)].flatMap((m) =>
        m[1].split(',').map((s) => s.trim()).filter(Boolean),
      ),
    );
    // The prose test reads the BODY only, and that boundary is the whole mechanism — not tidiness.
    // Scanning the full text let `omits: personality` count as prose about `personality`, so every
    // declared omission was suppressed twice and `declaredOmit` was never the reason. Dead code that
    // looks live: replacing the `continue` below with `if (false)` still exited 0, because the prose
    // path caught everything the omit path was supposed to. **A declaration that also satisfies the
    // check it exempts you from makes the exemption unfalsifiable.** Keep the two inputs disjoint —
    // frontmatter DECLARES, body DOCUMENTS — and each one is testable on its own.
    const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    // An `omits:` entry must be a property (#2677). An entry naming nothing exempts nothing, and reads as a
    // decision about a surface that does not exist: `prism3-theme` carried `inverse` for months.
    // A dotted entry (`typography.faces`) omits one nested input of a NESTED_COVERAGE parent (#4173), resolved one
    // `properties` level per segment, like the enum rows below.
    const schemaAt = (path: string): unknown => path.split('.').reduce<{ properties?: Record<string, unknown> } | undefined>(
      (node, key) => node?.properties?.[key] as { properties?: Record<string, unknown> } | undefined, schema);
    for (const o of declaredOmit) {
      if (!schemaAt(o)) findings.push({ file: rel, kind: 'dead omission', detail: `\`omits:\` names \`${o}\`, which is not a BrandInput property. Remove it` });
      // A dotted entry outside NESTED_COVERAGE's parents (or deeper than one level) resolves, but the scan never reads
      // that input, so it exempts nothing (#4273 review: `omits: surfaces.light` went unflagged).
      else if (o.includes('.') && (o.split('.').length !== 2 || !(NESTED_COVERAGE as readonly string[]).includes(o.split('.')[0])))
        findings.push({ file: rel, kind: 'dead omission', detail: `\`omits:\` names \`${o}\`, a nested input the coverage scan never reads (only one level under ${NESTED_COVERAGE.join(', ')}), so it exempts nothing. Remove it` });
    }
    // A table row documenting an ENUM property lists every value (#2677). A row whose first cell is the
    // backticked property is the skill's statement of what the property takes; a value the schema gained
    // later and the row never learned is a choice the skill hides. `controlShape` gained `boxed` and
    // `hairline` (#1371) while the theme skill's row kept saying `rounded | pill`.
    // A dotted first cell (`typography.captionFloor`) is a nested property, resolved one `properties` level per
    // segment: the plain-word pattern skipped those rows, so their enums were never checked (review on #2681).
    // The values are read from the row's SECOND cell only (escaped `\|` stays inside it): a description cell
    // that quotes a value (`captionFloor`'s "`10` adds caption.sm") kept a row whose values cell had lost
    // that value reading as complete (review on #2681, mutation M-A).
    for (const row of body.matchAll(/^\|\s*`([A-Za-z]+(?:\.[A-Za-z]+)*)`\s*\|((?:\\\||[^|\n])*)\|.*$/gm)) {
      const def = row[1].split('.').reduce<{ properties?: Record<string, unknown> } | undefined>(
        (node, key) => node?.properties?.[key] as { properties?: Record<string, unknown> } | undefined, schema,
      ) as { enum?: unknown[] } | undefined;
      if (rel !== 'self-check') enumRowsRead++;
      for (const v of def?.enum ?? []) if (!row[2].includes(`\`${String(v)}\``)) findings.push({ file: rel, kind: 'incomplete enum', detail: `the \`${row[1]}\` row does not list \`${String(v)}\`, one of the values the schema accepts (${(def!.enum ?? []).join(', ')})` });
    }
    // WHAT COUNTS AS DOCUMENTING A PROPERTY (#4173). A word in prose did, and an English word is not a lever:
    // "four modes" covered `modes` and "`[{ name, oklch … }]`" covered `name`, while the skill never documented
    // either, so the scan could not fire on short, common property names (`docs/34`: the oracle was shared with
    // unrelated text). A property is documented only where the skill NAMES it as one:
    //   - an inline code span that IS its path, or its path then a dotted child (`modes`, `typography.lineHeights`;
    //     `typography.captionFloor` names `typography` too). A span with the name inside it (`[{ name, … }]`) or
    //     a value after it (`name: accent`, a brand color's name) does not count;
    //   - a key line of a fenced example at the block's own base indentation (`id: <brand-slug>`), never a key
    //     nested deeper in it (a gradient's `name:` is not the brand's `name`);
    //   - for a NESTED key, also a code span on a table row whose first cell is its parent: that row's shape
    //     cell is the skill's statement of the parent's keys (`{ families, weightRoles, … }`).
    // Fenced blocks are cut out before code spans are read, so a fence's backticks cannot pair with prose.
    const fences = [...body.matchAll(/^([ \t]*)```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)];
    const prose = body.replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```.*$/gm, '');
    const spans = [...prose.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
    const fenceKeys = new Set(fences.flatMap((f) => {
      const lines = f[2].split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
      const base = Math.min(...lines.map((l) => l.match(/^[ \t]*/)![0].length));
      return lines.filter((l) => l.match(/^[ \t]*/)![0].length === base).map((l) => l.trim().match(/^([A-Za-z]+):/)?.[1]).filter(Boolean) as string[];
    }));
    const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const named = (path: string): boolean => spans.some((c) => c === path || c.startsWith(`${path}.`));
    const rowSpans = (parent: string): string[] =>
      [...prose.matchAll(/^\|\s*`([A-Za-z.]+)`\s*\|(.*)$/gm)].filter((r) => r[1] === parent).flatMap((r) => [...r[2].matchAll(/`([^`\n]+)`/g)].map((m) => m[1]));
    const uncovered = (path: string) => findings.push({ file: rel, kind: 'uncovered input surface', detail: `\`${path}\` is a BrandInput property this skill never names (in a code span, a table row's first cell or a fenced example's top-level key) — document it, or add it to the frontmatter \`omits:\` list` });
    for (const prop of Object.keys(schema.properties)) {
      if (declaredOmit.has(prop)) continue;
      if (!named(prop) && !fenceKeys.has(prop)) uncovered(prop);
    }
    // ONE LEVEL DOWN (#4173), for the parents whose keys are separate authoring choices. Before this only
    // `schema.properties` was read, so twelve nested inputs (`typography.lineHeights`, `layout.columns`,
    // `motionPersonality.easingRoles`, …) were never asked for. The parents are listed, not inferred: a nested
    // object like `primary: {l,c,h}` is one value, not three levers.
    for (const parent of NESTED_COVERAGE) {
      if (declaredOmit.has(parent)) continue;
      const row = rowSpans(parent);
      for (const key of Object.keys((schema.properties[parent] as { properties?: object })?.properties ?? {})) {
        const path = `${parent}.${key}`;
        if (declaredOmit.has(path)) continue;
        if (!named(path) && !row.some((c) => new RegExp(`(?<![A-Za-z0-9_.-])${esc(key)}(?![A-Za-z0-9_-])`).test(c))) uncovered(path);
      }
    }
  }
};

/**
 * 8. LEVER KIND (#2959, owner Q599 A). Opt-in like check 4: a skill whose frontmatter says `classifies: levers`
 * must state the rule (both kinds named, the owner's code test that tells them apart (Q610 A), the owner's OK in
 * the wireframe for a structural one, and brand-wide over per-instance) and hold one table row per non-deprecated lever, `| \`key\` | value |`. The rows are a
 * second, hand-written statement of what `kind` on each lever in `levers.ts` says, so the two are compared:
 * a lever added without a row, a row for a lever that is gone or retired, and a row that disagrees all fail
 * by name. What it cannot see: whether a classification is RIGHT. That is the owner's call, pinned in test.ts.
 */
type KindLever = { key: string; kind?: unknown; deprecated?: unknown };
export const leverKindFindings = (text: string, rel: string, levers: readonly KindLever[]): Finding[] => {
  ran.leverKind++;
  const out: Finding[] = [];
  const RULE: [RegExp, string][] = [
    [/\*\*VALUE\*\*/, 'the VALUE kind, in bold'],
    [/\*\*STRUCTURAL\*\*/, 'the STRUCTURAL kind, in bold'],
    [/structural setting needs the\s+owner's explicit OK in its wireframe/i, "a structural setting needs the owner's explicit OK in its wireframe"],
    [/brand-wide setting over a per-instance prop/i, 'prefer a brand-wide setting over a per-instance prop'],
    [/\*\*STRUCTURAL\*\* = the coded component needs different markup, logic or states per option/, 'the STRUCTURAL test (different markup, logic or states per option)'],
    [/\*\*VALUE\*\* = only token values differ/, 'the VALUE test (only token values differ)'],
  ];
  for (const [re, what] of RULE) if (!re.test(text)) out.push({ file: rel, kind: 'lever-kind rule missing', detail: `the skill declares \`classifies: levers\` but no longer states ${what}` });
  const rows = new Map<string, string>();
  for (const m of text.matchAll(/^\|\s*`([^`]+)`\s*\|\s*(value|structural)\s*\|/gm)) rows.set(m[1], m[2]);
  const live = levers.filter((l) => !l.deprecated);
  for (const l of live) {
    const row = rows.get(l.key);
    if (!row) out.push({ file: rel, kind: 'unclassified lever', detail: `\`${l.key}\` has no row in the lever-kind table (its manifest kind is ${String(l.kind)})` });
    else if (row !== l.kind) out.push({ file: rel, kind: 'lever kind drift', detail: `\`${l.key}\` is ${row} in the table but ${String(l.kind)} in levers.ts` });
  }
  for (const k of rows.keys()) {
    if (!live.some((l) => l.key === k)) out.push({ file: rel, kind: 'stale lever row', detail: `\`${k}\` has a lever-kind row but is not a live lever in levers.ts` });
  }
  return out;
};
const CLASSIFIES = /^classifies:\s*levers\s*$/m;

/**
 * 10. STATED DEFAULTS (#3385). Opt-in with check 4 (`documents: brandInput`): every table row whose first cell
 * is a backticked setting and that STATES a default must state the one the engine uses. #3380 changed
 * `currentIndicator`'s default to `partial` while the theme skill's row still said "`full` (default)", and
 * checks 1-4 passed: they read the row's names and its values, never which value it calls the default.
 *
 * The row's own text is one side; the other is `default` on that lever in `levers.ts`, or, for a row that is
 * not a lever (`root` is an identity field, `secondaryTextGround` is deliberately not a lever), the `default`
 * on that property in the hand-authored `theme-schema.json`. Neither is derived from the skill, and the skill is
 * derived from neither (docs/34). A row that states a default where neither source has one fails too: a claim
 * with nothing to hold it to is the silence this arm exists to end.
 *
 * Three ways a row says it, read from the row's text after its first cell:
 *   - "`x` (default)", and a parenthetical that ENDS in the word: "`match` (Medium, default)",
 *     "`text` (Text & icon only, the default)". Lowercase only: "`default` (Default)" is the option's UI label.
 *   - "(default `x`)", as on `root` and `buttonMinWidthMultiplier`.
 *   - "default(s) to `x`", as on `typography.underline`; an object default must hold `x` in every field.
 *
 * WHAT IT CANNOT SEE: a default stated any other way ("off by default" on the caption and size floors names no
 * value; "Defaults to following the action color" on `linkPalette` names no backticked one), a default stated
 * outside a table row, and a row whose default is right while its prose about that default is not. The floor
 * at the bottom of the file holds the count of statements read, so a rephrased mark fails there by name.
 */
type DefaultLever = { key: string; default?: unknown };
const DEFAULT_MARKS: RegExp[] = [
  /`([^`\n]+)`\s*\((?:[^()\n]*[\s,])?default\)/g,
  /\(default `([^`\n]+)`\)/g,
  /\bdefaults? to `([^`\n]+)`/g,
];
/** Default statements the arm read from REAL skills (the self-check's samples are not counted). */
let defaultsRead = 0;
export const leverDefaultFindings = (text: string, rel: string, levers: readonly DefaultLever[], schema: { properties?: Record<string, unknown> }): Finding[] => {
  ran.leverDefault++;
  const out: Finding[] = [];
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  for (const row of body.matchAll(/^\|\s*`([A-Za-z]+(?:\.[A-Za-z]+)*)`\s*\|(.*)$/gm)) {
    const key = row[1];
    const stated = DEFAULT_MARKS.flatMap((re) => [...row[2].matchAll(re)].map((m) => m[1].trim()));
    if (!stated.length) continue;
    if (rel !== 'self-check') defaultsRead += stated.length;
    const lever = levers.find((l) => l.key === key);
    const prop = key.split('.').reduce<{ properties?: Record<string, unknown>; default?: unknown } | undefined>(
      (node, k) => node?.properties?.[k] as { properties?: Record<string, unknown> } | undefined, schema,
    );
    const truth = lever ? lever.default : prop?.default;
    const source = lever ? 'levers.ts' : 'theme-schema.json';
    if (truth === undefined) {
      out.push({ file: rel, kind: 'unheld default', detail: `the \`${key}\` row states a default (\`${stated.join('`, `')}\`), but ${lever ? 'its lever in levers.ts declares none' : 'it is not a lever and theme-schema.json declares no default for it'}. Declare the default there, or stop stating one` });
      continue;
    }
    const leaves = truth !== null && typeof truth === 'object' ? Object.values(truth).map(String) : [String(truth)];
    for (const v of stated) {
      if (!leaves.every((l) => l === v)) out.push({ file: rel, kind: 'default drift', detail: `the \`${key}\` row says its default is \`${v}\`, but ${source} says ${JSON.stringify(truth)}` });
    }
  }
  return out;
};

/**
 * 12. PACKS (#4442). A skill may keep `SKILL.md` as a short entry and move its sections into pack files beside it
 * (`skills/<name>/<pack>.md`), each read at the step that needs it. Every pack is a shipped file like the entry, so
 * every check here reads it: the reference scan runs over each file under its own name, and the opt-in checks and
 * the owner rules read the entry and its packs as one text, because the front matter that opts a skill in is the
 * entry's while the table or the rule it holds may now sit in a pack.
 *
 * A pack is reached only through the entry, so a pack the entry does not link is a file no agent opens, and a
 * link to a pack that is not there sends the agent nowhere. Both fail by the pack's name. A link here is a Markdown
 * link to a file inside the skill's folder, as a bare name or a relative path (`[...](styling.md)`, `[...](./styling.md)`,
 * `[...](refs/notes.md)`); a link that climbs out with `..` is not one, and neither is a backticked name alone.
 * MCP `skills/get` serves the folder recursively, so a pack in a subfolder is shipped and is listed and scanned like
 * a top-level one, under its path relative to the folder. The two sides are
 * independent (docs/34): the packs come from listing the folder, the links from the entry's text.
 *
 * WHAT IT CANNOT SEE: whether the entry sends the reader to each pack at the right step. That is prose.
 */
export const packFindings = (entry: string, packs: readonly string[], dir: string): Finding[] => {
  ran.packs++;
  const rel = `skills/${dir}/SKILL.md`;
  const body = entry.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const linked = new Set(
    [...body.matchAll(/\]\(((?:[^()\s#/]+\/)*[^()\s#/]+\.md)(?:#[^()\s]*)?\)/g)]
      .map((m) => m[1].replace(/^(\.\/)+/, ''))
      .filter((l) => !l.split('/').includes('..')),
  );
  const out: Finding[] = [];
  for (const p of packs) if (!linked.has(p)) out.push({ file: `skills/${dir}/${p}`, kind: 'unlinked pack', detail: `the pack \`${p}\` is not linked from ${rel}, so an agent reading the entry never reaches it. Link it from the entry at the step that reads it` });
  for (const l of linked) if (l !== 'SKILL.md' && !packs.includes(l)) out.push({ file: rel, kind: 'missing pack', detail: `the entry links \`${l}\`, which is not a file in skills/${dir}/` });
  return out;
};
/** A skill's packs: every `.md` file under its folder, subfolders included (MCP serves it recursively), but the
 *  entry, as a `/`-separated path relative to the folder. Read from disk, never from the entry's links. */
const packsOf = (dir: string): string[] =>
  (readdirSync(join(skillsDir, dir), { recursive: true }) as string[])
    .map((f) => f.split(sep).join('/'))
    .filter((f) => f.endsWith('.md') && f !== 'SKILL.md')
    .sort();
/** The entry and its packs as one text, entry first: what the opt-in checks and the owner rules read. */
const wholeSkill = (dir: string): string => ['SKILL.md', ...packsOf(dir)].map((f) => readFileSync(join(skillsDir, dir, f), 'utf8')).join('\n');

/**
 * 13. ENTRY CAP (#5164). An agent reads a skill's `SKILL.md` whole every time the skill starts, so its size is a cost on
 * every task, and a split skill's entry grows back one paragraph at a time. Over the cap in lines or in bytes, it fails
 * by name, and the fix is to move text to the reference file for its task. Both are held because either alone has a way
 * round it: long lines pass a line cap, and the byte cap says nothing a reader can count.
 *
 * The cap is a literal, never derived from the files it holds (docs/34). When it was set the two split entries were 96
 * lines (6,958 bytes) and 104 lines (7,424 bytes). Don't raise it to pass: move text out.
 *
 * `NOT_SPLIT` admits a skill still in one file, by name. It is empty since the last of them was split (#5164). An admission
 * fails once its entry fits, so a skill that is split cannot stay exempt, and a new skill starts under the cap.
 *
 * WHAT IT CANNOT SEE: how much an agent reads after the entry. An entry that sends every task to every file passes.
 */
const ENTRY_CAP = { lines: 120, bytes: 10_000 } as const;
const NOT_SPLIT: readonly string[] = [];
export const entryCapFindings = (entry: string, dir: string, notSplit: readonly string[]): Finding[] => {
  ran.cap++;
  const lines = entry.replace(/\n$/, '').split('\n').length, bytes = Buffer.byteLength(entry, 'utf8');
  const over = lines > ENTRY_CAP.lines || bytes > ENTRY_CAP.bytes;
  const size = `${lines} lines and ${bytes} bytes`, cap = `${ENTRY_CAP.lines} lines or ${ENTRY_CAP.bytes} bytes`;
  if (over && !notSplit.includes(dir)) return [{ file: `skills/${dir}/SKILL.md`, kind: 'entry over cap', detail: `the entry is ${size}, over the cap of ${cap}. An agent reads it whole on every task: move text to the reference file for its task, and don't raise the cap` }];
  if (!over && notSplit.includes(dir)) return [{ file: 'packages/engine/lint-skills.ts', kind: 'stale admission', detail: `NOT_SPLIT admits \`${dir}\`, but its entry is ${size}, inside the cap of ${cap}. Remove it, so the cap holds it` }];
  return [];
};

/**
 * 14. SETTLED RULES (#4443). The build-component skill keeps its settled rules as entries, one `rules-<concern>.md` per
 * concern, so a ruling is one block an agent or a script can read and not a clause in a paragraph. An entry is a `### id`
 * heading and exactly three field lines:
 *
 *   - **Must:** | **Should:** | **Never:** | **Declined:**   the obligation, or the proposal that was turned down
 *   - **Mistake:**                                          what the rule forbids, spelled out
 *   - **Settled by:**                                       `Q345 on #2706`, `#1443` or `docs/28 §5.4`, `;` between several
 *
 * Detail may follow the fields. The forms are strict because a citation that can be written loosely can't be looked up: a
 * question id alone is ambiguous (there are many a `Q1`), so it is always given with its issue. A bare issue is refused
 * where the index holds more than one decision on it: it would count as citing them all, and then one rule covers for
 * another that was deleted. That rule cites its question, or its decision's section.
 *
 * Independence (docs/34). The rules files are the subject. The oracle is `schema/decisions-index.json` and `schema/decisions/`, an authored
 * baseline that `lint-decisions-index.ts` holds to the `Decided` headings in `docs/`, so neither side here is read off the
 * other. Both directions are checked: a rule citing a decision the index lacks fails, and so does an indexed decision in
 * docs/28 §5.7 (component authoring decisions) that no rule cites, so a rule can't be deleted quietly. The six concerns
 * are a literal, so a rules file that is renamed or emptied fails by name.
 *
 * MUTATIONS VERIFIED (each fails by name): drop a rule's `Settled by` line · cite a question the index doesn't have ·
 * delete a whole rule, `selection-axis-words` included, whose issue holds a second decision · cite a bare `#2706`.
 *
 * WHAT IT CANNOT SEE: whether the rule says what the decision said, and a ruling written as prose in another pack.
 */
const RULES_SKILL = 'prism3-build-component';
const RULE_CONCERNS: readonly string[] = ['anatomy', 'naming', 'nesting', 'paint', 'props', 'slots'];
type IndexedDecision = { issue?: number | null; issues?: number[]; title: string; doc: string; section: string | null };
const AUTHORING = { doc: 'docs/28-component-anatomy-schema.md', section: /^5\.7\.\d+$/ };
const decisionIssues = (d: IndexedDecision): number[] => d.issues ?? (d.issue ? [d.issue] : []);
/** The question ids an indexed title records: the last parenthesis, `(Q1 B, Q2 A)` → Q1, Q2. */
const decisionIds = (d: IndexedDecision): string[] => [...(/\(([^()]*)\)$/.exec(d.title)?.[1] ?? '').matchAll(/(?<![\w-])(?:Q[\w-]*\d+|[A-Z]\d+)(?![\w-])/g)].map((m) => m[0]);
/** The decisions one citation names, or undefined where it isn't in one of the three forms. */
const citedDecisions = (cite: string, index: readonly IndexedDecision[]): IndexedDecision[] | undefined => {
  const issue = /^(?:([A-Z][\w-]*\d+) on )?#(\d+)$/.exec(cite);
  if (issue) return index.filter((d) => decisionIssues(d).includes(Number(issue[2])) && (!issue[1] || decisionIds(d).includes(issue[1])));
  const doc = /^docs\/(\d+) §([\d.]+\d)$/.exec(cite);
  return doc ? index.filter((d) => d.doc.startsWith(`docs/${doc[1]}-`) && d.section === doc[2]) : undefined;
};
export const settledRuleFindings = (files: Record<string, string>, index: readonly IndexedDecision[], dir: string = RULES_SKILL): Finding[] => {
  ran.rules++;
  const out: Finding[] = [];
  const cited = new Set<IndexedDecision>();
  const seen = new Map<string, string>();
  const found = Object.keys(files).map((f) => /^rules-(.+)\.md$/.exec(f)?.[1]).filter((c): c is string => c !== undefined);
  for (const c of found) if (!RULE_CONCERNS.includes(c)) out.push({ file: `skills/${dir}/rules-${c}.md`, kind: 'rules file', detail: `\`${c}\` is not one of the rule concerns (${RULE_CONCERNS.join(', ')}), so nothing says what belongs in it` });
  for (const c of RULE_CONCERNS) {
    const rel = `skills/${dir}/rules-${c}.md`;
    const entries = (files[`rules-${c}.md`] ?? '').split(/^### /m).slice(1);
    if (!entries.length) { out.push({ file: rel, kind: 'rules file', detail: `holds no \`### rule-id\` entry; the ${c} rules are gone` }); continue; }
    for (const e of entries) {
      const id = e.split('\n', 1)[0].trim();
      const bad = (detail: string): void => { out.push({ file: rel, kind: 'settled rule', detail: `rule \`${id}\` ${detail}` }); };
      if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id)) bad('has an id that is not kebab-case');
      if (seen.has(id)) bad(`is also in ${seen.get(id)}; one ruling is one entry`);
      seen.set(id, rel);
      const field = (names: string): string[] => [...e.matchAll(new RegExp(`^- \\*\\*(?:${names}):\\*\\*[ \\t]*(.*)$`, 'gm'))].map((m) => m[1].trim());
      for (const [label, names] of [['obligation (Must, Should, Never or Declined)', 'Must|Should|Never|Declined'], ['Mistake', 'Mistake'], ['Settled by', 'Settled by']] as const) {
        const got = field(names);
        if (got.length !== 1 || !got[0]) bad(got.length > 1 ? `has ${got.length} ${label} lines, expected 1` : names === 'Settled by' ? 'names no decision: it has no `- **Settled by:**` line' : `has no ${label} line`);
      }
      for (const cite of (field('Settled by')[0] ?? '').split(';').map((x) => x.trim()).filter(Boolean)) {
        const hits = citedDecisions(cite, index);
        if (!hits) bad(`cites "${cite}", which is not \`Q345 on #2706\`, \`#1443\` or \`docs/28 §5.4\``);
        else if (!hits.length) bad(`cites "${cite}", which is not in the decisions index (docs/42-current-decisions.md). Add its \`Decided\` heading and index row, or fix the citation`);
        else if (/^#\d+$/.test(cite) && hits.length > 1) bad(`cites "${cite}", which holds ${hits.length} decisions (${hits.map((h) => `§${h.section}`).join(', ')}). Cite the one that settled it, as \`Q345 on #2706\` or \`docs/28 §5.4\``);
        else hits.forEach((h) => cited.add(h));
      }
    }
  }
  for (const d of index) if (d.doc === AUTHORING.doc && AUTHORING.section.test(d.section ?? '') && !cited.has(d))
    out.push({ file: `skills/${dir}/`, kind: 'settled rule', detail: `no rule cites docs/28 §${d.section}, "${d.title}". A component authoring decision lands as an entry in a \`rules-*.md\` file` });
  return out;
};

/** Read one skill and run every check over it. Thin on purpose: both scans are exported functions so
 *  the self-check exercises exactly what CI does. */
const scanSkill = (dir: string, findings: Finding[]): void => {
  const path = join(skillsDir, dir, 'SKILL.md');
  if (!existsSync(path)) return;
  const text = readFileSync(path, 'utf8');
  const rel = relative(repo, path);
  const packs = packsOf(dir);
  scanText(text, rel, findings);
  for (const p of packs) scanText(readFileSync(join(skillsDir, dir, p), 'utf8'), `skills/${dir}/${p}`, findings);
  findings.push(...packFindings(text, packs, dir));
  findings.push(...entryCapFindings(text, dir, NOT_SPLIT));
  if (dir === RULES_SKILL) findings.push(...settledRuleFindings(
    Object.fromEntries(packs.map((p) => [p, readFileSync(join(skillsDir, dir, p), 'utf8')])),
    [...JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/decisions-index.json'), 'utf8')).decisions,
      ...readdirSync(resolve(repo, 'packages/engine/schema/decisions')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/decisions', f), 'utf8')))],
  ));
  const whole = wholeSkill(dir);
  const wholeRel = packs.length ? `skills/${dir}/ (SKILL.md and its packs ${packs.join(', ')})` : rel;
  scanCoverage(whole, wholeRel, findings);
  if (/^documents:\s*brandInput\s*$/m.test(text)) findings.push(...leverDefaultFindings(whole, wholeRel, leverManifest, JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8'))));
  if (CLASSIFIES.test(text.split(/^---\s*$/m)[1] ?? '')) findings.push(...leverKindFindings(whole, wholeRel, leverManifest));
};

// ---- SELF-CHECK: can the gate still see what it claims to? ---------------------------------------
// Drives `scanText` — the SHIPPING function — not a copy of it. The first cut called a private
// reimplementation, so neutering the real scan left every assertion passing and the gate reported
// clean with the `action.*` regression it exists to catch walking straight through. A self-check
// written against a reimplementation validates the copy, not the shipping code.
//
// Samples are phrased deliberately unlike the scans' own vocabulary, and each scan is exercised in
// BOTH directions — a true positive and a false positive — so neither widening nor narrowing can
// pass unnoticed.
const sampleScan = (body: string): Finding[] => { const f: Finding[] = []; scanText(body, 'self-check', f); return f; };

/**
 * 6. DISCOVERY (#2677, Q320.2). Claude Code loads a project skill from `.claude/skills/<name>/SKILL.md`, and
 * nowhere else at the root: `skills/` is invisible to it. So each skill here gets a `.claude/skills/<name>`
 * entry, and that entry is a SYMLINK to `skills/<name>`, never a copy. Claude Code's docs say a skill entry
 * may be a symlink to a directory elsewhere and that it reads `SKILL.md` from the target; measured on
 * Claude Code 2.1.300 with a probe skill linked this way, which a fresh `claude -p` session listed. A copy
 * would load too, and would drift from `skills/` the first time someone edited one side, which is why the
 * gate refuses one rather than diffing it: `skills/` stays the only source, and this gate keeps reading it.
 *
 * Both directions, by name:
 *   - every `skills/<name>` has a `.claude/skills/<name>` that is a symlink resolving to `skills/<name>`;
 *   - every `.claude/skills/` entry that is a dangling link, or resolves into `skills/` under another name,
 *     fails. An entry that resolves somewhere else entirely (a repo-local skill with its own home) is not
 *     this gate's business and passes.
 * The two sides are independent (docs/34): the expected names come from listing `skills/`, the actual ones
 * from `lstat` and `realpath` on `.claude/skills/`. Neither is derived from the other.
 *
 * WHAT IT CANNOT SEE: whether Claude Code still follows a linked skill directory. That is the host's
 * behavior, measured once above, and a release that stopped following links would leave this gate green.
 * On a Windows checkout without `core.symlinks` git writes each link as a small text file; the gate reads
 * that as "not a symlink" and fails, which is the honest answer there.
 */
type DiscoveryEntry = { name: string; symlink: boolean; target: string | null };
export const discoveryFindings = (skills: string[], entries: DiscoveryEntry[], skillsRoot: string): Finding[] => {
  const out: Finding[] = [];
  const at = (n: string) => `.claude/skills/${n}`;
  for (const name of skills) {
    ran.discovery++;
    const e = entries.find((x) => x.name === name);
    const want = join(skillsRoot, name);
    if (!e) out.push({ file: at(name), kind: 'not discoverable', detail: `\`skills/${name}\` has no \`.claude/skills/${name}\` entry, so a Claude Code session in this repo does not load it. Add it: \`ln -s ../../skills/${name} .claude/skills/${name}\`` });
    else if (!e.symlink) out.push({ file: at(name), kind: 'copy, not a link', detail: `\`.claude/skills/${name}\` is not a symlink. A copy drifts from \`skills/${name}\`, the single source. Replace it with \`ln -s ../../skills/${name} .claude/skills/${name}\`` });
    else if (e.target !== want) out.push({ file: at(name), kind: 'wrong target', detail: `\`.claude/skills/${name}\` resolves to ${e.target ?? 'nothing (a dangling link)'}, not \`skills/${name}\`` });
  }
  for (const e of entries) {
    if (skills.includes(e.name)) continue;
    if (e.symlink && e.target === null) out.push({ file: at(e.name), kind: 'dangling link', detail: `\`.claude/skills/${e.name}\` points at nothing. A skill was renamed or removed under \`skills/\`; remove or re-point the link` });
    else if (e.target !== null && (e.target + '/').startsWith(skillsRoot + '/')) out.push({ file: at(e.name), kind: 'wrong name', detail: `\`.claude/skills/${e.name}\` resolves into \`skills/\` (${relative(repo, e.target)}) under another name. The entry's name is the skill's name to Claude Code, so it must match` });
  }
  return out;
};
const readDiscovery = (dir: string): DiscoveryEntry[] => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).map((name) => {
    const p = join(dir, name);
    let target: string | null = null;
    try { target = realpathSync(p); } catch { target = null; }
    return { name, symlink: lstatSync(p).isSymbolicLink(), target };
  });
};

const selfCheck = (): string[] => {
  const bad: string[] = [];
  if (!sampleScan('use `color.text.nonexistent` here').length) bad.push('a dead token path is no longer detected');
  if (sampleScan('use `color.text.primary` here').length) bad.push('a VALID token path is now falsely flagged');
  if (sampleScan('set `neutral.hue` in the brief').length) bad.push('a VALID LEVER KEY is now falsely flagged (dotted, but an input field not a token)');
  if (!sampleScan('call `theme_bland` first').length) bad.push('an unknown snake_case identifier is no longer detected');
  if (sampleScan('call `theme_brand` first').length) bad.push('a VALID MCP tool name is now falsely flagged');
  if (sampleScan('see `design.md` and `.ai.json`').length) bad.push('a filename is now falsely flagged');
  // The counter-example exemption must NOT become a blanket amnesty: a dead name still fails when it
  // is presented positively, and passes only when the prose explicitly warns against it. Both
  // directions asserted through the real scan, so the exemption cannot quietly widen.
  if (sampleScan('reach for that, not `color.feedback.success.surface`').length) bad.push('a counter-example is no longer exempted');
  if (!sampleScan('reach for `color.feedback.success.surface`').length) bad.push('the counter-example exemption became a blanket amnesty (a dead name passes when stated POSITIVELY)');
  // Check 5 (#1725), both directions on every arm, through the shipping scan. Names are literals, never read
  // back out of NOT_DECLARED or the index: the fixture tests the function, the real run tests the lists.
  if (sampleScan('add it to `MUST_PROJECT` first').length) bad.push('a DECLARED all-caps identifier is now falsely flagged');
  if (!sampleScan('add it to `COMPOSED_GLYPHS` first').length) bad.push('an UNDECLARED all-caps identifier is no longer detected (#1725: a renamed list constant)');
  if (!sampleScan('add it to `TAXONOMIES` first').length) bad.push('an undeclared all-caps word with NO underscore is no longer detected — the scan was narrowed to underscore names');
  if (sampleScan('reach for that, not `COMPOSED_GLYPHS`').length) bad.push('an all-caps counter-example is no longer exempted');
  // Fixture context (#1725 review): its own index and its own admission, built through the same `indexOf` /
  // `declaredNames` the live index uses, so no sample leans on what the live lists hold today.
  const fx: IdentCtx = {
    declared: indexOf([
      ['a.ts', '// const ONLY_IN_COMMENT = 1;\n/**\n * type ALSO_IN_COMMENT = 2\n */\nconst s = `const IN_A_STRING=3`;\nconst ONE_FILE = 4;\nconst TWO_FILES = 5;\n'],
      ['b.ts', 'export const TWO_FILES = 6;\n'],
    ]),
    notDeclared: { PLANNED_FIXTURE: 'the fixture admission' },
  };
  const fxScan = (body: string): Finding[] => { const f: Finding[] = []; scanText(body, 'self-check', f, fx); return f; };
  if (fxScan('the planned `PLANNED_FIXTURE` is not built').length) bad.push('an admitted NOT_DECLARED word is now flagged — the admission list is not consulted');
  if (!fxScan('the `ONLY_IN_COMMENT` list').some((f) => f.kind === 'undeclared identifier')) bad.push('a name that appears only in a // COMMENT now counts as declared — the index reads comments');
  if (!fxScan('the `ALSO_IN_COMMENT` list').some((f) => f.kind === 'undeclared identifier')) bad.push('a name that appears only in a /** */ COMMENT now counts as declared — the index reads comments');
  if (!fxScan('the `IN_A_STRING` list').some((f) => f.kind === 'undeclared identifier')) bad.push('a name declared only inside a STRING now counts as declared — the index reads payload strings');
  if (fxScan('the `ONE_FILE` list').length) bad.push('an unplaced name declared in exactly one file is now falsely flagged');
  if (!fxScan('the `TWO_FILES` list').some((f) => f.kind === 'ambiguous identifier')) bad.push('an unplaced name declared in TWO files passes — it resolved to "anywhere" instead of failing as ambiguous');
  if (sampleScan('| `lint-rung-names` | a def in `NO_SIZE_AXIS` |').length) bad.push('a table-row identifier declared in the row\'s own gate is now falsely flagged');
  if (!sampleScan('| `lint-rung-names` | a def in `MUST_PROJECT` |').length) bad.push('a table-row identifier declared only in ANOTHER gate passes — the row\'s gate is not being read as its location');
  if (!sampleScan('| `lint-no-such-gate` | a def in `MUST_PROJECT` |').length) bad.push('a table row naming a gate with no source file passes — an unresolvable location fell back to "anywhere"');
  if (sampleScan('`VARIANT_AXES` in\n`packages/engine/component-schema.ts` closes them').length) bad.push('a prose "`X` in `file.ts`" placement that is correct is now falsely flagged');
  if (!sampleScan('`VARIANT_AXES` in `packages/engine/version.ts` closes them').length) bad.push('a prose "`X` in `file.ts`" placement naming the WRONG file passes — the placement is not being read');
  // Check 16 (#5573), both ways on each spelling. The names are literals, so a key the engine renames fails here too.
  const sidecar = (body: string): string[] => sampleScan(body).map((f) => f.kind);
  for (const p of ['icons.map', 'icons.names', 'icons.coverage.optionalEmpty', 'motion_presets.exit', 'motion_patterns.tracks'])
    if (sidecar(`read \`${p}\` first`).length) bad.push(`a REAL sidecar path (${p}) is now falsely flagged (#5573)`);
  for (const p of ['icons.mapping', 'icons.coverage.optional', 'icons.map.plus', 'motion_patterns.trackz'])
    if (!sidecar(`read \`${p}\` first`).includes('dead sidecar path')) bad.push(`a sidecar path the engine never writes (${p}) passes (#5573)`);
  if (sidecar('use `motion.duration.fast` here').length) bad.push('a token path under `motion` is now read as a sidecar path (#5573)');
  if (sidecar('In `<brand>.ai.json`, `tracks` names companions, and `clear` is an icon').length) bad.push('a real bare sidecar key, or an icon name beside it, is now falsely flagged (#5573)');
  if (!sidecar('In `<brand>.ai.json`, `companions` names companions').includes('dead sidecar key')) bad.push('a bare key beside `<brand>.ai.json` that the engine never writes passes (#5573)');
  if (sidecar('the `companions` list').length) bad.push('a bare word away from `<brand>.ai.json` is now read as a sidecar key (#5573)');
  if (sidecar('marks them `consume: "Consumable …"`').length) bad.push('a real field quoted with its value is now falsely flagged (#5573)');
  if (!sidecar('marks them `consumes: "Consumable …"`').includes('dead sidecar key')) bad.push('a field quoted with its value that the engine never writes passes (#5573)');
  // #6170: plain `.ai.json`, in the one skill that writes it so.
  const plain = (rel: string): boolean => { const f: Finding[] = []; scanText('The `.ai.json` lists `consumption` for each', rel, f); return f.some((x) => x.kind === 'dead sidecar key'); };
  if (!plain('skills/prism3-build-ui/rules.md')) bad.push('a bare key beside plain `.ai.json` in prism3-build-ui that the engine never writes passes (#6170)');
  if (plain('skills/prism3-theme/SKILL.md')) bad.push('a word beside plain `.ai.json` outside prism3-build-ui is read as a sidecar key (#6170)');
  // Check 17 (#5972): in the table, and in prose one letter out.
  const command = (body: string): number => commandFindings(body, 'self-check').length;
  const row = (name: string): string => `| To learn | Command |\n|---|---|\n| Keys | \`${name}\`, run in the file |\n`;
  if (AGENT_NAMES.size < 30) bad.push(`read ${AGENT_NAMES.size} commands from apps/plugin/src/agent-protocol.ts, so the command check compares with almost nothing (#5972)`);
  if (command(row('component-keys')) || command('run `component-keys`, then `icon-button`')) bad.push('a real agent command, or another hyphenated name, is now falsely flagged (#5972)');
  if (command(row('list-everything')) !== 1) bad.push('a command table naming a command the plugin lacks passes (#5972)');
  if (command('run `component-key` there') !== 1) bad.push('a command one letter out in prose passes (#5972)');
  if (command('| Part | Holds |\n|---|---|\n| Box | `list-everything` |\n')) bad.push('a table with no Command column is now read as commands (#5972)');
  // A missing engine file is check 3, and it runs over the same text — sampled so deleting that loop
  // is not silent either.
  if (!sampleScan('run packages/engine/does-not-exist.ts now').length) bad.push('a missing engine-file reference is no longer detected');
  if (sampleScan('run packages/engine/cli.ts now').length) bad.push('a REAL engine file is now falsely flagged');
  // A stale path has to fail NO MATTER WHICH directory it names, which is what replaced #650 PR 1's
  // two-prefix fixture when PR 3 deleted `Prism3/`. Both spellings are asserted on purpose:
  //   - `Prism3/engine/cli.ts` — the retired location. Still read, still resolves to nothing. Kept
  //     because a skill written before #650 is exactly the input this check exists for; the directory
  //     being gone is the reason the reference is stale, not a reason to stop looking for it.
  //   - `engine/cli.ts` — UNPREFIXED, and the one that matters: it is the form a real skill actually
  //     had (`engine/lint-skills.ts`, found by PR 3), and the form BOTH prefix allow-lists missed.
  // Together they assert the pattern tracks the claim rather than a list of past homes. `cli.ts` in
  // both, deliberately: the file DOES exist at `packages/engine/cli.ts`, so a pass here can only mean
  // the wrong-directory prefix was read and rejected — not that the filename was unrecognized.
  if (!sampleScan('run Prism3/engine/cli.ts now').length) bad.push('a stale reference to the retired Prism3/engine location is no longer detected');
  if (!sampleScan('run apps/studio/does-not-exist.mjs now').length) bad.push('a missing `.mjs` file is no longer detected (#1070 M20): the scan reads `.ts` names only');
  if (!sampleScan('run engine/cli.ts now').length) bad.push('a stale UNPREFIXED engine path is no longer detected — the detector is matching a list of directories instead of the claim that a file exists, which is the blind spot #650 PR 3 found in a shipped skill');

  // Scan 4, driven through the shipping `scanCoverage`. Left out of the first fix, which is exactly
  // why it is here: the scan the self-check does not reach is the one that goes quiet.
  const sampleCoverage = (body: string): Finding[] => { const f: Finding[] = []; scanCoverage(body, 'self-check', f); return f; };
  // #2677 checks, each both ways, through the shipping functions.
  {
    const kinds = (body: string) => sampleScan(body).map((f) => f.kind);
    const prim = [...TOKEN_PATHS].find((p) => p.includes(".") && DOTTED.test(p) && !QUALIFIED_PATHS.has(p) && TOKEN_PATHS.has(`core.${p}`))!;
    // 15. Figma names, each way: real ones (with and without the root, a style folder), a dead step, and two that aren't names.
    for (const n of ['prism/space/200', 'space/200', 'core/dimension/16', 'shadow-dark/*']) if (kinds(`use \`${n}\` here`).length) bad.push(`a real Figma name (${n}) is flagged`);
    for (const n of ['space/16', 'prism/space/16', 'shadow-dark/huge', 'prism/spacing/*']) if (!kinds(`use \`${n}\` here`).includes('dead Figma name')) bad.push(`a Figma name no file holds (${n}) passes`);
    for (const n of ['rtl/text-field', 'docs/public']) if (kinds(`use \`${n}\` here`).length) bad.push(`\`${n}\`, which is not a variable or style name, is read as one`);
    if (!prim) bad.push('no core primitive suffix found to drive the core-prefix check — the tree lost its `core` level or the set is empty');
    else {
      if (!kinds(`use \`${prim}\` here`).includes('primitive without core')) bad.push(`a primitive quoted without \`core.\` (${prim}) passes`);
      if (kinds(`use \`core.${prim}\` here`).includes('primitive without core')) bad.push(`a fully qualified primitive (core.${prim}) is flagged`);
    }
    if (kinds('use `border.primary` here').includes('primitive without core')) bad.push('a role named without `color.` is flagged as a primitive — the `color.` suffix rule broke');
    const retired = [...RETIRED_LEVERS][0];
    if (retired) {
      if (!kinds(`set \`${retired}\` for this`).includes('retired lever')) bad.push(`a retired lever (${retired}) named as a live setting passes`);
      if (kinds(`\`${retired}\` is retired`).includes('retired lever')) bad.push(`a retired lever named as retired (${retired}) is flagged`);
    }
    const cov = (b: string) => sampleCoverage(`---\ndocuments: brandInput\n${b}`).map((f) => f.kind);
    if (!cov('omits: notAProperty\n---\n').includes('dead omission')) bad.push('an `omits:` entry that is not a BrandInput property passes');
    if (cov('omits: density\n---\n').includes('dead omission')) bad.push('a real property in `omits:` is flagged as dead');
    if (!cov('---\n| `density` | `comfortable` \\| `compact` | x |\n').includes('incomplete enum')) bad.push('an enum row missing a value (`spacious`) passes');
    if (cov('---\n| `density` | `comfortable` \\| `compact` \\| `spacious` | x |\n').includes('incomplete enum')) bad.push('a complete enum row is flagged');
    if (!cov('---\n| `typography.captionFloor` | `11` | x |\n').includes('incomplete enum')) bad.push('a nested enum row missing a value (`typography.captionFloor` without `10`) passes');
    if (cov('---\n| `typography.captionFloor` | `11` \\| `10` | x |\n').includes('incomplete enum')) bad.push('a complete nested enum row is flagged');
    if (!cov('---\n| `density` | `comfortable` \\| `compact` | `spacious` is for reading |\n').includes('incomplete enum')) bad.push('a value quoted only in the description cell (`spacious`) counts as listed');
    // #4173: an English word, a name inside a span, or a nested key in an example is not documenting a property.
    const flagged = (b: string, path: string) => sampleCoverage(`---\ndocuments: brandInput\n${b}`).some((f) => f.kind === 'uncovered input surface' && f.detail.startsWith(`\`${path}\` `));
    if (!flagged('---\nfour modes in plain prose\n', 'modes')) bad.push('#4173: "four modes" in plain prose counts as documenting `modes`');
    if (flagged('---\n| `modes` | `light` | which modes ship |\n', 'modes')) bad.push('#4173: a table row whose first cell is `modes` does not count as documenting it');
    if (!flagged('---\n| `brandColors` | `[{ name, oklch: {l,c,h} }]` | accents |\nas `name: accent`\n', 'name')) bad.push('#4173: a span with `name` inside it, or `name: accent`, counts as documenting the brand\'s `name`');
    if (!flagged('---\n```yaml\ngradients:\n  - name: x\n```\n', 'name')) bad.push('#4173: a key nested in a fenced example (`  - name:`) counts as documenting `name`');
    if (flagged('---\n```yaml\nid: x\nname: X\n```\n', 'name')) bad.push('#4173: a fenced example\'s top-level key (`name: X`) does not count as documenting `name`');
    if (!flagged('---\n| `typography` | `{ families }` | x |\n', 'typography.lineHeights')) bad.push('#4173: a nested input (`typography.lineHeights`) the skill never names passes — the scan stopped at the top level');
    if (flagged('---\n| `typography` | `{ families, lineHeights }` | x |\n', 'typography.lineHeights')) bad.push('#4173: a nested key on its parent\'s table row does not count');
    if (flagged('---\nset `typography.lineHeights` here\n', 'typography.lineHeights')) bad.push('#4173: a dotted code span (`typography.lineHeights`) does not count');
    if (!flagged('---\n| `layout` | `{ lineHeights }` | x |\n', 'typography.lineHeights')) bad.push('#4173: a nested key on ANOTHER parent\'s row counts for this one');
    if (flagged('omits: typography.lineHeights\n---\n', 'typography.lineHeights')) bad.push('#4173: a dotted `omits:` entry does not exempt its nested input');
    if (!cov('omits: typography.notAKey\n---\n').includes('dead omission')) bad.push('#4173: a dotted `omits:` entry naming no nested input passes');
    if (!cov('omits: surfaces.light\n---\n').includes('dead omission')) bad.push('#4173: a dotted `omits:` entry under a parent the scan never reads (`surfaces.light`) passes, though it exempts nothing');
    if (cov('omits: typography.faces\n---\n').includes('dead omission')) bad.push('#4173: a dotted `omits:` entry under a NESTED_COVERAGE parent is flagged as dead');
  }
  const everyProp = Object.keys(
    JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8')).properties,
  ).join(', ');
  if (!sampleCoverage('---\ndocuments: brandInput\n---\n\nthis skill documents nothing at all').length) {
    bad.push('an uncovered input surface is no longer detected (the scan that catches the class this gate exists for)');
  }
  if (sampleCoverage(`---\ndocuments: brandInput\nomits: ${everyProp}\n---\n\nall declared`).length) {
    bad.push('a fully declared `omits:` list is now falsely flagged');
  }
  // `omits:` asserted on ONE property, in both directions, against a body that mentions nothing. The
  // all-props sample above cannot tell "the omit list works" from "the omit list is ignored and the
  // body happened to cover everything" — with the frontmatter in scope it could not tell them apart
  // at all, since the list WAS the body. Here the omitted prop must vanish and its neighbours must
  // remain, so neither dropping the exemption nor widening it into an amnesty can pass.
  const someProp = Object.keys(
    JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8')).properties,
  )[0];
  const oneOmitted = sampleCoverage(`---\ndocuments: brandInput\nomits: ${someProp}\n---\n\nnothing documented`);
  if (oneOmitted.some((f) => f.detail.includes(`\`${someProp}\``))) {
    bad.push(`a property declared in \`omits:\` (${someProp}) is still flagged — the omit list is not being consulted`);
  }
  if (!oneOmitted.length) {
    bad.push('declaring ONE property in `omits:` now exempts the whole skill — the omit list became a blanket amnesty');
  }
  // SCOPE, asserted directly: a property named only in the FRONTMATTER — and not declared in
  // `omits:` — is not documented, and must still be flagged. This is the assertion that fails if the
  // prose test is ever widened back to the whole file, and it needs to exist separately because
  // widening it is silent from every other direction: the two `omits:` assertions above still pass
  // under that change, since their props are exempt by declaration either way. Widening the scope is
  // precisely what made the omit list unfalsifiable, so the scope gets its own tripwire.
  if (
    !sampleCoverage(`---\ndocuments: brandInput\nsummary: this skill is all about ${someProp}\n---\n\nnothing documented`)
      .some((f) => f.detail.includes(`\`${someProp}\``))
  ) {
    bad.push(`a property mentioned ONLY in frontmatter (${someProp}) now counts as documented — the prose scan is reading the frontmatter again, which is what made \`omits:\` unfalsifiable`);
  }
  // The word boundary the scan's own comment claims, asserted rather than trusted. One sample covers
  // both edges: with either `\b` dropped, one of the two glued forms below starts matching and the
  // prop reads as documented. Cheap, and the failure it prevents is the quiet kind — a prop counted
  // as covered because some unrelated longer word happens to contain it.
  if (
    !sampleCoverage(`---\ndocuments: brandInput\n---\n\n\`zzz${someProp}\` and \`${someProp}zzz\`\n`)
      .some((f) => f.detail.includes(`\`${someProp}\``))
  ) {
    bad.push(`\`${someProp}\` glued inside a longer word now counts as documenting it — the coverage match lost a word boundary`);
  }
  // The frontmatter strip must be LAZY — stop at the closing `---`, not at the last one in the file.
  // Neither shipped skill uses a `---` rule in its body today, so greedy and lazy agree on every real
  // input and nothing would surface the difference until a skill grew one and quietly lost every
  // paragraph above it. A gate whose correctness depends on no skill using a horizontal rule is one
  // markdown convention away from going silent, so the sample below documents a prop ABOVE a body
  // rule: lazy keeps it, greedy eats it.
  const allButSome = Object.keys(
    JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8')).properties,
  ).filter((p) => p !== someProp).join(', ');
  if (
    sampleCoverage(`---\ndocuments: brandInput\nomits: ${allButSome}\n---\n\ncovers \`${someProp}\` in full\n\n---\n\nclosing\n`).length
  ) {
    bad.push('a property documented ABOVE a body `---` rule is flagged as uncovered — the frontmatter strip went greedy and ate the body');
  }
  // A WRAPPED `omits:` list, because the real skill's is wrapped and half of it was being dropped.
  // The prop under test sits on the continuation line, where `(.+)$` cannot reach it.
  const lastProp = Object.keys(
    JSON.parse(readFileSync(resolve(repo, 'packages/engine/schema/theme-schema.json'), 'utf8')).properties,
  ).at(-1)!;
  if (
    sampleCoverage(`---\ndocuments: brandInput\nomits: ${someProp},\n  ${lastProp}\n---\n\nnothing documented`)
      .some((f) => f.detail.includes(`\`${lastProp}\``))
  ) {
    bad.push(`a property on a WRAPPED \`omits:\` continuation line (${lastProp}) is still flagged — the parser stops at the first line`);
  }
  // The opt-in must stay opt-in: a skill that does NOT declare `documents:` is not held to coverage.
  if (sampleCoverage('---\nname: something\n---\n\nno documents declaration here').length) {
    bad.push('coverage now fires on a skill that never opted in');
  }
  // DISCOVERY (#2677). Each shape the check claims to see, driven through the real function with fixtures.
  {
    const R = '/fx/skills';
    const link = (name: string, to: string | null): DiscoveryEntry => ({ name, symlink: true, target: to });
    const kinds = (sk: string[], es: DiscoveryEntry[]) => discoveryFindings(sk, es, R).map((f) => f.kind);
    if (kinds(['a', 'b'], [link('a', `${R}/a`), link('b', `${R}/b`), { name: 'own', symlink: false, target: '/fx/.claude/skills/own' }]).length)
      bad.push('discovery flags a clean layout (every skill linked, plus an unrelated repo-local skill)');
    if (!kinds(['a', 'b'], [link('a', `${R}/a`)]).includes('not discoverable')) bad.push('discovery misses a skill with no `.claude/skills` entry');
    if (!kinds(['a'], [{ name: 'a', symlink: false, target: '/fx/.claude/skills/a' }]).includes('copy, not a link')) bad.push('discovery accepts a COPY of a skill, which drifts from `skills/`');
    if (!kinds(['a', 'b'], [link('a', `${R}/b`), link('b', `${R}/b`)]).includes('wrong target')) bad.push('discovery accepts a link to the wrong skill');
    if (!kinds(['a'], [link('a', `${R}/a`), link('gone', null)]).includes('dangling link')) bad.push('discovery accepts a dangling link');
    if (!kinds(['a'], [link('a', `${R}/a`), link('alias', `${R}/a`)]).includes('wrong name')) bad.push('discovery accepts a second name for a skill');
    if (kinds(['a'], [link('a', `${R}/a`), link('ab', '/fx/skills-other/ab')]).length) bad.push('discovery reads a sibling directory sharing the `skills` prefix as inside `skills/`');
  }
  // LEVER KIND (#2959). Each shape, both ways, through the shipping function with fixture levers.
  {
    const fx: KindLever[] = [{ key: 'a', kind: 'value' }, { key: 'b', kind: 'structural' }, { key: 'old', kind: 'value', deprecated: 'x' }];
    const rule = "**STRUCTURAL** = the coded component needs different markup, logic or states per option. **VALUE** = only token values differ. A structural setting needs the owner's explicit OK in its wireframe; prefer a brand-wide setting over a per-instance prop.\n";
    const lk = (body: string) => leverKindFindings(rule + body, 'fx', fx).map((f) => f.kind);
    if (lk('| `a` | value | |\n| `b` | structural | |\n').length) bad.push('lever kind flags a complete, agreeing table');
    if (!lk('| `a` | value | |\n').includes('unclassified lever')) bad.push('lever kind misses a live lever with no row');
    if (!lk('| `a` | structural | |\n| `b` | structural | |\n').includes('lever kind drift')) bad.push('lever kind accepts a row that disagrees with the manifest');
    if (!lk('| `a` | value | |\n| `b` | structural | |\n| `old` | value | |\n').includes('stale lever row')) bad.push('lever kind accepts a row for a retired lever');
    if (!leverKindFindings('| `a` | value | |\n| `b` | structural | |\n', 'fx', fx).some((f) => f.kind === 'lever-kind rule missing')) bad.push('lever kind accepts a table with the rule removed');
  }
  // STATED DEFAULTS (#3385). Each mark, both ways, through the shipping function with fixture levers and schema.
  {
    const fx: DefaultLever[] = [{ key: 'shape', default: 'round' }, { key: 'mult', default: 2.25 }, { key: 'line', default: { a: 'auto', b: 'auto' } }, { key: 'free' }];
    const sc = { properties: { ident: { default: 'brand' }, nested: { properties: { leaf: { default: 'x' } } } } };
    const dk = (row: string) => leverDefaultFindings(row, 'self-check', fx, sc).map((f) => f.kind);
    if (dk('| `shape` | `round` \\| `square` | `round` (default) follows the scale |\n| `mult` | number (default `2.25`) | x |\n| `line` | object | both default to `auto` |\n| `ident` | string (default `brand`) | x |\n| `nested.leaf` | `x` (Leaf, the default) | x |\n').length)
      bad.push('stated defaults flags rows whose defaults all agree');
    if (!dk('| `shape` | x | `square` (default) cuts the corner |\n').includes('default drift')) bad.push('stated defaults accepts "`x` (default)" naming the wrong value');
    if (!dk('| `shape` | x | `square` (Square, default) cuts it |\n').includes('default drift')) bad.push('stated defaults accepts a labelled "(…, default)" naming the wrong value');
    if (!dk('| `mult` | number (default `2.5`) | x |\n').includes('default drift')) bad.push('stated defaults accepts "(default `x`)" naming the wrong value');
    if (!dk('| `line` | object | both default to `0.1` |\n').includes('default drift')) bad.push('stated defaults accepts "default to `x`" naming the wrong value');
    if (!dk('| `ident` | string (default `other`) | x |\n').includes('default drift')) bad.push('stated defaults does not hold a non-lever row to the schema default');
    if (!dk('| `free` | x | `any` (default) |\n').includes('unheld default')) bad.push('stated defaults accepts a default no source declares');
    if (dk('| `shape` | x | `square` (Square) cuts; the floor (3–4.5, default 3) |\n').length) bad.push('stated defaults reads a UI label or an unbackticked default as a default mark');
  }
  // PACKS (#4442). Both directions through the shipping function: a linked pack passes, an unlinked one and a link
  // to a missing one fail by name; a backticked name, a link in the front matter and a link into another folder
  // are not links to a pack.
  // 14 (#4443), through the shipping function over a hand-written index and six one-rule files: the good set passes, and
  // each way a rule can lose its decision fails, by the rule's id or the decision's title.
  {
    const ix: IndexedDecision[] = [
      { issue: 7, title: 'names are lowercase (Q345)', doc: AUTHORING.doc, section: '5.7.1' },
      { issue: 7, title: 'edges take an edge role (Q346)', doc: AUTHORING.doc, section: '5.7.2' },
      { issue: null, title: 'size is for size', doc: AUTHORING.doc, section: '5.4' },
      { issue: 9, title: 'one decision on its issue', doc: AUTHORING.doc, section: '5.1' },
    ];
    const rule = (id: string, by: string | undefined, first = '- **Must:** do it.') => [`### ${id}`, '', first, '- **Mistake:** not doing it.', ...(by ? [`- **Settled by:** ${by}`] : []), '', 'Detail.', ''].join('\n');
    const good: Record<string, string> = {
      'rules-anatomy.md': rule('a', '#9'), 'rules-naming.md': rule('n', 'Q345 on #7'), 'rules-nesting.md': rule('ne', 'docs/28 §5.4'),
      'rules-paint.md': rule('p', 'Q346 on #7; Q345 on #7'), 'rules-props.md': rule('pr', '#9', '- **Declined:** a second way.'), 'rules-slots.md': rule('s', '#9'),
    };
    const only: Record<string, string> = Object.fromEntries(Object.keys(good).map((k) => [k, rule(k.slice(6, -3), 'Q345 on #7')]));
    const sr = (over: Record<string, string>, base = good) => settledRuleFindings({ ...base, ...over }, ix, 'fx').map((f) => f.detail);
    const probes: [string, string[], string][] = [
      ['the good set', sr({}), ''],
      ['a dropped citation', sr({ 'rules-naming.md': rule('n', undefined) }), 'rule `n` names no decision'],
      ['a question the index lacks', sr({ 'rules-naming.md': rule('n', 'Q999 on #7') }), 'cites "Q999 on #7", which is not in the decisions index'],
      ['an issue the index lacks', sr({ 'rules-naming.md': rule('n', '#8') }), 'cites "#8", which is not in the decisions index'],
      ['a bare issue that holds two decisions', sr({ 'rules-slots.md': rule('s', '#7') }), 'rule `s` cites "#7", which holds 2 decisions (§5.7.1, §5.7.2)'],
      ['a question with no issue', sr({ 'rules-naming.md': rule('n', 'Q345') }), 'cites "Q345", which is not `Q345 on'],
      ['no obligation', sr({ 'rules-naming.md': rule('n', 'Q345 on #7', '- **Maybe:** do it.') }), 'rule `n` has no obligation'],
      ['an emptied file', sr({ 'rules-slots.md': '## Slot rules\n' }), 'the slots rules are gone'],
      ['an unknown concern', sr({ 'rules-misc.md': rule('m', '#9') }), '`misc` is not one of the rule concerns'],
      ['an id used twice', sr({ 'rules-slots.md': rule('n', '#9') }), 'one ruling is one entry'],
      ['a decision no rule cites', sr({}, only), 'no rule cites docs/28 §5.7.2'],
    ];
    for (const [what, got, want] of probes)
      if (want ? !(got.length === 1 && got[0].includes(want)) : got.length) bad.push(`the settled-rule check: ${what} gave ${JSON.stringify(got)}, expected ${want ? `one finding with "${want}"` : 'none'}`);
  }
  {
    const pk = (entry: string, packs: string[]) => packFindings(entry, packs, 'fx').map((f) => `${f.kind}:${f.file}`);
    if (pk('---\nname: fx\n---\nRead [`a.md`](a.md), then [b](b.md#top).\n', ['a.md', 'b.md']).length) bad.push('packs flags an entry that links every pack');
    if (!pk('---\nname: fx\n---\nRead [a](a.md).\n', ['a.md', 'b.md']).includes('unlinked pack:skills/fx/b.md')) bad.push('packs misses a pack the entry does not link');
    if (!pk('---\nname: fx\n---\nRead [a](a.md) and [c](c.md).\n', ['a.md']).includes('missing pack:skills/fx/SKILL.md')) bad.push('packs accepts a link to a pack that is not there');
    if (!pk('---\nname: fx\nsee: "[a](a.md)"\n---\nRead `a.md`, and [the doc](../../docs/a.md).\n', ['a.md']).includes('unlinked pack:skills/fx/a.md')) bad.push('packs reads a backticked name, a front-matter link or a link into another folder as a link to the pack');
    // Subfolder packs and the `./` form: a linked subfolder pack passes, an unlinked one fails by its path, and a
    // link that climbs out with `..` does not count as a link to it.
    if (pk('---\nname: fx\n---\nRead [a](./a.md) and [n](refs/notes.md) and [m](./refs/m.md#x).\n', ['a.md', 'refs/notes.md', 'refs/m.md']).length) bad.push('packs flags a subfolder pack or a ./ link the entry does link');
    if (!pk('---\nname: fx\n---\nRead [a](a.md).\n', ['a.md', 'refs/notes.md']).includes('unlinked pack:skills/fx/refs/notes.md')) bad.push('packs misses an unlinked pack in a subfolder');
    if (!pk('---\nname: fx\n---\nRead [n](refs/../notes.md).\n', ['refs/notes.md']).includes('unlinked pack:skills/fx/refs/notes.md')) bad.push('packs reads a link that climbs out with .. as a link to a subfolder pack');
  }
  // ENTRY CAP (#5164). Both measures at and one past the cap, and the admission both ways, through the shipping function.
  {
    const ec = (entry: string, notSplit: string[] = []) => entryCapFindings(entry, 'fx', notSplit).map((f) => f.kind);
    const lines = (n: number) => 'x\n'.repeat(n);
    if (ec(lines(120)).length || ec('x'.repeat(10_000)).length) bad.push('the entry cap flags an entry exactly at the cap');
    if (!ec(lines(121)).includes('entry over cap')) bad.push('the entry cap passes an entry one line over');
    if (!ec('x'.repeat(10_001)).includes('entry over cap')) bad.push('the entry cap passes an entry one byte over');
    if (ec(lines(121), ['fx']).length) bad.push('the entry cap flags a skill NOT_SPLIT admits');
    if (!ec(lines(5), ['fx']).includes('stale admission')) bad.push('the entry cap keeps an admission for a skill that now fits');
  }
  return bad;
};

const selfFails = selfCheck();
if (selfFails.length) {
  console.error("\n❌ the skills gate's own detection is broken — it cannot see what it claims to:\n");
  for (const f of selfFails) console.error(`    ${f}`);
  process.exit(1);
}

const dirs = existsSync(skillsDir) ? readdirSync(skillsDir).filter((d) => existsSync(join(skillsDir, d, 'SKILL.md'))) : [];
const findings: Finding[] = [];
// Snapshot AFTER the self-check, which drives both scans with samples — the floor below asks what the
// real skills exercised, not what the samples did.
const before = { ...ran };
admittedSeen.clear();
for (const d of dirs) scanSkill(d, findings);
findings.push(...discoveryFindings(dirs, readDiscovery(resolve(repo, '.claude/skills')), realpathSync(skillsDir)));
// NOT_DECLARED, the other direction (#1725): an admission that no longer applies is a memory of something
// no longer true. Checked after the real skills, never the self-check's samples.
for (const [w, why] of Object.entries(NOT_DECLARED)) {
  if (DECLARED.has(w)) findings.push({ file: 'packages/engine/lint-skills.ts', kind: 'stale admission', detail: `NOT_DECLARED admits \`${w}\` (${why}), but it is now declared in ${[...DECLARED.get(w)!].join(', ')}. Remove the admission so its location is checked` });
  else if (!admittedSeen.has(w)) findings.push({ file: 'packages/engine/lint-skills.ts', kind: 'stale admission', detail: `NOT_DECLARED admits \`${w}\`, which no skill quotes any more. Remove it` });
}

// ---- 7. THE REVIEW COMMAND'S FILE NAMES (#2677) --------------------------------------------------
// `.claude/commands/review-pr.md` is not a skill, but review lanes follow it (owner decision Q320), and it
// had sent reviewers to `docs/01-architecture` and `docs/06-surface-model`, two names that never existed
// as files, with nothing reading it. This check holds it to the floor every skill gets from scan 3: each
// backticked file name resolves. A name with a `/` resolves from the repo root; a bare one (`verify.ts`,
// `lint-skills.ts`) must exist in one of the places the command's readers look. Its advice is out of reach
// here, as the skills' is.
//
// Two more shapes since #2794, each found by a mutation that left the scan clean:
//   - a SCRIPT RUN BY A BACKTICKED COMMAND: in `npx tsx fold.ts`, `tsx x.ts`, `node x.mjs`, `bash x.sh` or
//     `sh x.sh`, the runner's first operand that is not a flag is a file name, and resolves by the rule above.
//     `npx tsx folds.ts` failed nothing before. Only the runner's operand: other words in a command
//     (`npm install <pkg> --prefix <worktree>`, a `git` ref) name nothing that has to exist.
//   - a BACKTICKED DIRECTORY, a path ending in `/`: with an inner `/` (`docs/public/releases/`) it resolves
//     from the repo root to a directory git tracks; a bare one (`changes/`, `figma/`) must be the last segment
//     of SOME tracked directory. The bare rule is looser than the bare-file rule, because the command names
//     directories by their own name inside a sentence that already gave the parent
//     ("under `packages/engine/out/` ... `figma/` and `components/`"). It still catches a misspelled one.
// The directory set is read from `git ls-files`, independent of the command's text (docs/34).
let commandNamesRead = 0;
let commandOperandsRead = 0;
let commandDirsRead = 0;
const RUNNER = /^(?:npx\s+)?(?:tsx|node|bash|sh)\s+(.*)$/;
const FILE_NAME = /^[A-Za-z0-9_./-]+\.(?:ts|md|mjs|js|json|sh)$/;
const DIR_PATH = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:\/[A-Za-z0-9_.-]+)*\/$/;
export const commandFileFindings = (text: string, rel: string, exists: (p: string) => boolean, trackedDirs: ReadonlySet<string>): Finding[] => {
  const out: Finding[] = [];
  const BARE_HOMES = ['', 'docs/', 'packages/engine/', 'apps/plugin/', 'apps/plugin/src/', 'apps/studio/', '.claude/commands/', 'docs/progress/pending/'];
  const fileFinding = (name: string, how: string): void => {
    const ok = name.includes('/') ? exists(name) : BARE_HOMES.some((h) => exists(h + name));
    if (!ok) out.push({ file: rel, kind: 'missing file', detail: `\`${name}\`${how} does not exist${name.includes('/') ? '' : ` in any of: ${BARE_HOMES.map((h) => h || '(repo root)').join(', ')}`}` });
  };
  // A code span may wrap onto the next line, as Markdown allows (`npm install --no-save` and its flags do): a
  // span read only within one line pairs the backticks after it the wrong way round and skips a name.
  for (const m of text.matchAll(/`((?:[^`\n]|\n(?![ \t]*\n))+)`/g)) {
    const span = m[1].trim().replace(/\s+/g, ' ');
    if (/^[A-Za-z0-9_./-]+\.(?:ts|md|mjs|json)$/.test(span)) {
      if (span.startsWith('.')) continue; // an extension named as a kind (`.ai.json`), not a file
      commandNamesRead++;
      fileFinding(span, '');
      continue;
    }
    const run = RUNNER.exec(span);
    if (run) {
      const operand = run[1].split(/\s+/).find((w) => !w.startsWith('-'));
      if (operand && FILE_NAME.test(operand) && !operand.startsWith('.')) {
        commandOperandsRead++;
        fileFinding(operand, `, the script \`${span}\` runs,`);
      }
      continue;
    }
    if (DIR_PATH.test(span)) {
      commandDirsRead++;
      const dir = span.slice(0, -1);
      const ok = dir.includes('/') ? trackedDirs.has(dir) : [...trackedDirs].some((d) => d === dir || d.endsWith('/' + dir));
      if (!ok) out.push({ file: rel, kind: 'missing directory', detail: `\`${span}\` is not a directory git tracks${dir.includes('/') ? ' (resolved from the repo root)' : ', under any parent'}` });
    }
  }
  return out;
};
const COMMAND = '.claude/commands/review-pr.md';
{
  const real = (p: string) => existsSync(resolve(repo, p));
  const trackedDirs = new Set<string>();
  for (const f of execFileSync('git', ['ls-files'], { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n')) {
    for (let i = f.indexOf('/'); i > 0; i = f.indexOf('/', i + 1)) trackedDirs.add(f.slice(0, i));
  }
  const sample = '`docs/no-such-doc.md` and `no-such-gate.ts` and `verify.ts` and `.ai.json`; run `npx tsx no-such-script.ts --flag`, '
    + '`npx tsx verify.ts --list`, `node -e`, `npx tsx`; look under `docs/no-such-dir/`, `docs/progress/`, `nosuchdir/` and `pending/`';
  const self = commandFileFindings(sample, 'self-check', real, trackedDirs);
  const before7 = { names: commandNamesRead, operands: commandOperandsRead, dirs: commandDirsRead };
  const want = ['docs/no-such-doc.md', 'no-such-gate.ts', 'no-such-script.ts', 'docs/no-such-dir/', 'nosuchdir/'];
  if (self.length !== want.length || !want.every((w) => self.some((f) => f.detail.startsWith(`\`${w}\``)))) {
    console.error(`\n❌ the review-command file check is broken: expected exactly the ${want.length} dead names (${want.join(', ')}), got ${self.length}: ${self.map((f) => f.detail).join(' | ')}`);
    process.exit(1);
  }
  const text = existsSync(resolve(repo, COMMAND)) ? readFileSync(resolve(repo, COMMAND), 'utf8') : '';
  if (!text) findings.push({ file: COMMAND, kind: 'missing file', detail: 'the review command is gone; this check reads nothing' });
  findings.push(...commandFileFindings(text, COMMAND, real, trackedDirs));
  // Floors, not counts: the command names a dozen-plus files, eight scripts run by a command and a dozen
  // directories today. Fewer than five of any means that shape's pattern stopped matching, and every one
  // would then pass by never being looked at.
  const read = { names: commandNamesRead - before7.names, operands: commandOperandsRead - before7.operands, dirs: commandDirsRead - before7.dirs };
  for (const [shape, n] of [['backticked file name', read.names], ['script run by a backticked command', read.operands], ['backticked directory', read.dirs]] as const) {
    if (text && n < 5) findings.push({ file: COMMAND, kind: 'scan went dark', detail: `only ${n} ${shape}(s) read from the review command, below the floor of 5` });
  }
}

// ---- 8. OWNER RULES (#2986) -----------------------------------------------------------------------
// An owner decision that ships as prose, not as a token, has nothing to fail when it is edited away: the
// names it quotes still resolve, so scans 1-3 pass over a skill that no longer says it. This check holds each
// declared rule in the places the decision put it: a bullet (or paragraph) in each named skill, and the
// `avoid_when` of each named role in the `.ai.json` the engine emits. Every pattern must match the same
// block, so a rule split across unrelated paragraphs does not count.
//
// Independence (docs/34): the patterns are literals here, the subject is the skill text and the shipping
// `buildAiMetadata` output, and the roles the rule names are checked against the token tree. The role set
// is read from the emitted metadata, so a link state added later is held to the rule the day it lands, and
// metadata with no matching role fails rather than passing over nothing.
//
// WHAT IT CANNOT SEE: whether the advice is right. It checks the rule is stated, not that it is true.
let ownerSelfRuns = 0;
/** `section`, when set, is the heading the rule must sit under (`## 7.`): its patterns are matched only between that
 *  heading and the next `## `, so a rule moved to another section fails by its id (#4603 review, M5). */
type OwnerRule = { id: string; skills: string[]; roles: RegExp[]; must: RegExp[]; resolve: string[]; section?: string };
const OWNER_RULES: OwnerRule[] = [
  {
    // Q690 A: no on-media link role. Over a photograph a link is `inverse.text.primary`, underlined, on
    // the media veil when the photo is busy.
    id: '#2986 link over photography',
    skills: ['prism3-build-ui', 'prism3-rebind'],
    // Both grounds, each matched on its own, so the inverse twins cannot drop out of scope unnoticed.
    roles: [/^text\.link\./, /^inverse\.text\.link\./],
    // The ink and the underline in one sentence: an inverse twin already names `inverse.text.primary` in
    // "(use `inverse.text.primary`)", so the name alone would match there without the rule.
    must: [/photo/i, /`inverse\.text\.primary`[^.]*underline/i, /`veil\.\*`/],
    resolve: ['inverse.text.primary', 'veil.dark.medium'],
  },
  // #4604 decision A (owner, 2026-11-26): on a screen that also has a destructive action, the routine action uses the
  // neutral button, not primary, in every brand. Held to the Rules section, beside the `avoid_when` it overrides.
  {
    id: '#4604 neutral beside destructive (Rules)',
    skills: ['prism3-build-ui'],
    section: '## Rules',
    roles: [],
    must: [/beside a destructive action/i, /routine action uses `button-neutral`,\s+not `button`/i, /every brand/i, /wins over the `avoid_when` of `button` and `button-neutral`/i],
    resolve: [],
  },
  // #3768: in a file that holds Prism3 locally, never import its published twin by key, because local
  // always wins. A rebind rule with no emitted role, so `roles` and `resolve` are empty and only the skill
  // is held. Three placements, one rule each, so dropping any one of them fails by its own id.
  {
    // Section 8 opens with the local check, ahead of every import-by-key step.
    id: '#3768 local Prism3 first (section 8)',
    skills: ['prism3-rebind'],
    roles: [],
    must: [/`figma\.variables\.getLocalVariableCollectionsAsync\(\)`/, /never import[^.]*by key/i, /local always wins/i],
    resolve: [],
  },
  {
    // The trap-table row. One pattern, held to one table row (a table is one block), so a `remote` in one
    // row and a local twin in another cannot add up to the rule.
    id: '#3768 reject a remote twin reached through an instance (section 4)',
    skills: ['prism3-rebind'],
    roles: [],
    must: [/^\|[^\n]*`remote`[^\n]*local twin[^\n]*reject[^\n]*local always wins[^\n]*\|[ \t]*$/m],
    resolve: [],
  },
  {
    // The rogue-binding audit line.
    id: '#3768 a remote Prism3 key beside a local Prism3 is a finding (section 7)',
    skills: ['prism3-rebind'],
    roles: [],
    must: [/remote Prism3 key in a file that holds Prism3 locally is a finding/i],
    resolve: [],
  },
  // #6784 Q-R1 (A): the five corrections of 2026-10-31 in `docs/corrections.md`, one rule each, held to the section
  // a rebind reads them in, so dropping any one fails by its own id.
  {
    id: '#6784 no spec overrides on a library instance (section 1)',
    skills: ['prism3-rebind'],
    section: '## 1.',
    roles: [],
    must: [/No spec overrides on a library instance/, /padding, height, radius and spacing stay as the component\s+defines them/i],
    resolve: [],
  },
  {
    // The section's own opening, so it can't allow the padding override the rule above forbids.
    id: '#6784 section 1 opens on sizing overrides',
    skills: ['prism3-rebind'],
    section: '## 1.',
    roles: [],
    must: [/slot content and \*sizing\* overrides allow/],
    resolve: [],
  },
  {
    id: '#6784 spacing goes on the layout (section 3)',
    skills: ['prism3-rebind'],
    section: '## 3.',
    roles: [],
    must: [/Spacing goes on the layout, never on a library instance/, /parent\s+frame's auto layout/, /`space\.\*`/],
    resolve: [],
  },
  {
    id: '#6784 layer names and the role exception (section 1)',
    skills: ['prism3-rebind'],
    section: '## 1.',
    roles: [],
    must: [/A library instance keeps its component's name/, /Never rename one to describe its role/, /two or more \*\*exposed\*\* nested instances share a component/, /`<component> \/ <role>`/, /on screens always keep the plain name/],
    resolve: [],
  },
  {
    id: '#6784 the library gets a component only when a screen needs it (section 1)',
    skills: ['prism3-rebind'],
    section: '## 1.',
    roles: [],
    must: [/library gets a component only when a screen needs it/, /name the screen in this rebind that needs it/, /is not a reason to build it/],
    resolve: [],
  },
  {
    id: '#6784 a flow section is not a source (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/A flow section is not a source/, /Don't clone or rebuild from the flow section/, /design screens win/, /only in the\s+flow, not rebuilt/],
    resolve: [],
  },
  // #4614 (owner direction, 2026-11-26): after the token check, a companion pass against a public, brand-neutral
  // web-interface rule set, linked rather than copied, and which one wins where they disagree: Prism3 on values, the
  // companion on general web behavior. Held to the self-check section, so it stays a step of the check.
  {
    id: '#4614 a companion pass for general web quality',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/companion pass/i, /https:\/\/github\.com\/vercel-labs\/web-interface-guidelines/, /Prism3's tokens win\s+on every value/i, /motion and reduced motion follow `prism3-motion`/i, /companion\s+wins on other web behavior/i],
    resolve: [],
  },
  // #4468 (owner decision A): every build ends with a ledger under four headings, in this order of the
  // decision. The rule's sentence names all four in one paragraph, and the worked example writes each as a
  // heading of its own, so dropping a heading from either fails by its own id.
  {
    id: '#4468 end every build with a ledger',
    skills: ['prism3-build-ui'],
    roles: [],
    must: [/end every build with a[^.]*ledger/i, /\*\*Used\*\*/, /\*\*Composed\*\*/, /\*\*Invented\*\*/, /\*\*Unsure\*\*/],
    resolve: [],
  },
  {
    // Owner decision 7175625635 (A): Composed is built only from Prism3's own parts, never a substitute. The worked
    // example's brief asks for a card, which Prism3 only plans, so the example leaves it out and names it.
    id: '#4468 the worked ledger leaves out what Prism3 lacks',
    skills: ['prism3-build-ui'],
    roles: [],
    must: [/"Not built: the card/, /no card component yet \(it is planned\)/, /rather than build a substitute\b/],
    resolve: [],
  },
  {
    id: '#4468 the worked ledger',
    skills: ['prism3-build-ui'],
    roles: [],
    // The brief's link is Prism3's `link` component, placed, not a hand-styled link (#4603 review).
    must: [/^> \*\*Used:\*\*/m, /^> \*\*Composed:\*\*/m, /^> \*\*Invented:\*\*/m, /^> \*\*Unsure:\*\*/m, /^> \*\*Used:\*\*[^\n]*`link`/m],
    resolve: [],
  },
  // #4613 (owner direction, 2026-11-26): render the build and look at it, in light and dark and at a phone and a
  // desktop width, before the ledger, and put each view that couldn't be rendered under Unsure. Held to the
  // self-check section, the last step before the ledger's own section, so moving it elsewhere fails by this id.
  {
    id: '#4613 render it and look before the ledger',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/render the build/i, /light and dark/i, /phone width/i, /desktop width/i, /then write the ledger/i, /\*\*Unsure\*\*/],
    resolve: [],
  },
  // #4635 (follow-ups from the #4632 build-screens test, wording owner-approved 2026-12-07 on #5105): the pieces that belong
  // in `prism3-build-ui`, each held to its section. Item 4 (neutral beside destructive) is #4604's rule, above.
  {
    // 1. "Say what you can't build" doesn't forbid coded components: in code, a catalog component is built as the
    // stack's equivalent restyled to its spec, recorded as a stand-in; a planned name still gets no stand-in.
    id: '#4635 in code, a catalog component is built from its spec',
    skills: ['prism3-build-ui'],
    section: "## Say what you can't build",
    roles: [],
    must: [/No Prism3 component ships as\s+code yet/, /restyled to that component's spec/, /`planned` list has none/, /`prism3-build-screens`/, /\*\*Stand-ins\*\*/],
    resolve: [],
  },
  {
    // 2. The shadcn/ui and Tailwind exports, and where their install steps live.
    id: '#4635 the shadcn/ui and Tailwind themes',
    skills: ['prism3-build-ui'],
    section: '## Rule 3 in code',
    roles: [],
    must: [/shadcn\/ui or Tailwind/, /--shadcn --tailwind/, /`export_theme`/, /`apps\/studio\/README\.md`/],
    resolve: [],
  },
  {
    // 3. The rendered check at fixed widths, with overlays open and closed.
    id: '#4635 rendered check: fixed widths, overlays open and closed',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/phone width \(390px\)/, /desktop width \(1280px\)/, /open and closed/, /scroll sideways/],
    resolve: [],
  },
  // 3, continued: one rule per pass, since each pass is its own bullet (a block), so dropping one fails by name.
  {
    id: '#4635 rendered check: the keyboard path',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/keyboard path/i, /Escape closes/, /focus returns/],
    resolve: [],
  },
  {
    id: '#4635 rendered check: reduced motion',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/`prefers-reduced-motion`/, /becomes a fade/, /`prism3-motion`/],
    resolve: [],
  },
  {
    id: '#4635 rendered check: hover',
    skills: ['prism3-build-ui'],
    section: '## The self-check',
    roles: [],
    must: [/\*\*Hover\.\*\*/, /hover state is the spec's/],
    resolve: [],
  },
  // #5117 (owner decision A on #4180, 2026-12-07; replaces #5105's stopgap C): rule 3 points at the brand's full token
  // CSS, from both routes, at the path they write, with the naming and the mode selectors the build gives it, and says it
  // is the stock build, so there is no config to write.
  {
    id: '#5117 plain CSS: the brand\'s token CSS from --css and export_theme',
    skills: ['prism3-build-ui'],
    section: '## Rule 3 in code',
    roles: [],
    must: [/--out <dir> --css`/, /`export_theme` with `css`/, /`css\/<id>\.css`/, /`--<root>-color-text-primary`/,
      /`\[data-theme="light"\]`/, /`\[data-theme="<mode>"\]`/, /stock Style Dictionary build/, /no config to write/],
    resolve: [],
  },
  // #2874 (owner decision B, (c), 2026-12-07, on #5105): the owner's sentence, word for word, held to the rules. It
  // can't conflict with Nav item: a page-to-page row is one real link, never a Tab.
  {
    id: '#2874 a navigation row is a Nav item, never a Tab',
    skills: ['prism3-build-ui'],
    section: '## Rules',
    roles: [],
    must: [/\bA\s+navigation\s+row\s+that\s+goes\s+to\s+another\s+page\s+is\s+a\s+Nav\s+item\s+\(one\s+real\s+link\),\s+never\s+a\s+Tab\./],
    resolve: [],
  },
  // #4469 part 1 (owner decision A): a layer built by hand because no component fits is named `GAP / …`, the
  // audit counts those layers by name, Outline view is the check by eye, and the end-of-job note lists them.
  // Four placements, one rule each.
  {
    id: '#4469 name a hand-built layer GAP / (section 1)',
    skills: ['prism3-rebind'],
    section: '## 1.',
    roles: [],
    must: [/by hand because no component fits/i, /`GAP \/ `/, /"GAP \/ [A-Z]/],
    resolve: [],
  },
  {
    id: '#4469 the audit counts GAP layers by name (section 7)',
    skills: ['prism3-rebind'],
    section: '## 7.',
    roles: [],
    must: [/count the `GAP \/ ` layers by name/i],
    resolve: [],
  },
  {
    id: '#4469 the Outline view check (section 7)',
    skills: ['prism3-rebind'],
    section: '## 7.',
    roles: [],
    must: [/Cmd\/Ctrl\+Y/, /library instances in purple/i],
    resolve: [],
  },
  // #4469 part 2 (owner decision A): the plugin keeps the component manifest in the file's shared plugin data. The skill
  // names the call that reads it, in section 2 (`apps/plugin/test-component-manifest.ts` holds the call to the key the
  // module writes), says a variant's default is the set's `defaultVariant`, and keeps keys and file names out of the
  // shared repository. One rule each, so dropping either fails by its own id.
  {
    id: '#4469 read the component manifest (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/`figma\.root\.getSharedPluginData\('prism3', 'componentManifest'\)`/, /before you search the file's whole library/i],
    resolve: [],
  },
  {
    id: '#4469 the manifest\'s shape (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/`\{ v: 1, engine, sets: \[\{ def, name, id, key, properties \}\] \}`/, /`key` is the published component set's key[^.]*`null` while the set is not published/, /`"VARIANT"`[^.]*`values`[^.]*`default`/, /`defaultVariant`/],
    resolve: [],
  },
  {
    id: '#4469 manifest keys and file names stay private (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/never copy it, its ids, a\s+component key, a file key or a file's name into the shared repository/i, /Export manifest stays in the brand's private material/i],
    resolve: [],
  },
  {
    id: '#4469 the end-of-job note (section 9)',
    skills: ['prism3-rebind'],
    section: '## 9.',
    roles: [],
    must: [/end-of-job note/i, /instances you placed/i, /`GAP \/ ` layers/, /worth suggesting/i],
    resolve: [],
  },
  // #2874 (owner decision, 2026-12-07): a px value between two tokens. Ask the person once, at the start of a rebind,
  // whether to snap or keep; with no answer, a delta of 4px or less snaps and is listed as a shift, a larger one stays
  // raw, flagged and proposed as a token; every shift is reported with its before and after values; and a raw value is
  // never left bound to another library's variable or style, which the rogue-binding audit counts. It replaces "apply the
  // raw value, never snap it". One rule per bullet, held to its section, so dropping any one fails by its own id.
  // The 4px pattern is bounded to its sentence ([^.]*?), so it cannot borrow "list it as a shift" from the next bullet.
  {
    id: '#2874 ask once, at the start of a rebind (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/ask once, at the start of a rebind/i, /snap to the nearest token, or stay exactly as designed/i, /sets the default for the whole run/i],
    resolve: [],
  },
  {
    id: '#2874 with no answer, 4px decides (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/decide by the delta/i, /threshold is 4px, the starting\s+default/i, /\*\*4px or less:\*\* snap to the nearest token[^.]*?list it as a\s+shift/, /\*\*More than 4px:\*\* keep the raw value, flag it, and propose it as a token/],
    resolve: [],
  },
  {
    id: '#2874 report every shift, before and after (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/report every shift with its before and after values/i],
    resolve: [],
  },
  {
    id: '#2874 raw means raw (section 2)',
    skills: ['prism3-rebind'],
    section: '## 2.',
    roles: [],
    must: [/\*\*Raw means raw\.\*\*/, /never left bound to another\s+library's variable or style/i, /rogue-binding\s+audit/i],
    resolve: [],
  },
  {
    id: '#2874 the audit counts a raw value left bound (section 7)',
    skills: ['prism3-rebind'],
    section: '## 7.',
    roles: [],
    must: [/\*\*Raw means raw\.\*\*/, /legacy library's variable or style is rogue/i],
    resolve: [],
  },
  // #4467 (owner decision A): with the MCP, an agent lists the components, then gets each one it places, before it
  // composes. One paragraph names both tools and the order.
  {
    id: '#4467 list, then get, before composing',
    skills: ['prism3-build-ui'],
    roles: [],
    must: [/list, then get/i, /`list_components`/, /`get_component`/, /before you compose/i],
    resolve: [],
  },
  // #4617 (owner decisions, 2026-11-26): `prism3-build-screens` prefers Prism3's own component on each surface, records
  // every stack stand-in under a Stand-ins ledger heading, and renders and checks every view before the ledger. Each
  // placement is held to its own section, so moving or dropping one fails by its own id.
  {
    id: '#4617 prefer Prism3 components, record each stand-in (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/Prefer Prism3's own component on each surface/, /stack's equivalent, restyled to the Prism3\s+spec/, /\*\*Stand-ins\*\*/, /naming the Prism3 component\s+it stands in for/, /Never use a stack component where Prism3's own exists/],
    resolve: [],
  },
  {
    // The Figma target: instances only, never detached, and a hand-built frame is a `GAP / ` layer (#4469).
    id: '#4617 Figma: instances, never detached (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/as an instance,\s+attached; never detach/, /`GAP \/ `/],
    resolve: [],
  },
  {
    // A planned or absent component has no spec to restyle to, so it gets no stand-in (owner decision 7175625635).
    // Scoped to code (owner Q1 A, 2026-11-27); the Figma half is the next rule.
    id: '#4617 no stand-in without a Prism3 component (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/In code, a piece Prism3 has no component for is still left out/, /A stand-in always names the Prism3\s+component it stands in for/, /`planned` list/, /leave it out and name it/],
    resolve: [],
  },
  {
    // A planned component, such as a card (owner Q1 A, 2026-11-27): in code it is left out (the rule above); on the
    // Figma canvas it is a hand-built `GAP / <Component>` frame, counted in the ledger, as `prism3-rebind` names it.
    id: '#4617 Figma: a planned component is a GAP frame (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/component Prism3 only plans/, /"GAP \/ [A-Z]/, /counted in the ledger/],
    resolve: [],
  },
  {
    id: '#4617 Stand-ins in the ledger (section 5)',
    skills: ['prism3-build-screens'],
    section: '## 5.',
    roles: [],
    must: [/plus a fifth heading: Stand-ins/, /\*\*Used\*\*/, /\*\*Composed\*\*/, /\*\*Invented\*\*/, /\*\*Unsure\*\*/, /\*\*Stand-ins\*\* lists/, /the Prism3 `id` it\s+stands in for/, /off spec/],
    resolve: [],
  },
  {
    id: '#4617 the Stand-ins list is the hardening backlog (section 5)',
    skills: ['prism3-build-screens'],
    section: '## 5.',
    roles: [],
    must: [/Stand-ins list is the hardening backlog/],
    resolve: [],
  },
  // The rendered check: one rule per pass, since each pass is its own bullet (a block), so dropping one fails by name.
  {
    id: '#4617 rendered check: every view (section 4)',
    skills: ['prism3-build-screens'],
    section: '## 4.',
    roles: [],
    must: [/1280px and 390px/, /light and dark/, /open and closed/, /horizontal overflow/],
    resolve: [],
  },
  {
    id: '#4617 rendered check: contrast on resolved colors (section 4)',
    skills: ['prism3-build-screens'],
    section: '## 4.',
    roles: [],
    must: [/contrast on resolved colors/i, /real surface under it, per mode/],
    resolve: [],
  },
  {
    id: '#4617 rendered check: the keyboard path (section 4)',
    skills: ['prism3-build-screens'],
    section: '## 4.',
    roles: [],
    must: [/keyboard path/i, /Escape closes/, /focus returns/],
    resolve: [],
  },
  {
    id: '#4617 rendered check: reduced motion (section 4)',
    skills: ['prism3-build-screens'],
    section: '## 4.',
    roles: [],
    // A loop that carries meaning still runs, slower: `prism3-motion` "Before you finish" item 5 (R7), the rule this
    // bullet cites, and the owner-approved wording of the same pass in `prism3-build-ui` (#5105). #5060.
    must: [/`prefers-reduced-motion`/, /becomes a fade/, /still runs, slower/],
    resolve: [],
  },
  {
    id: '#4617 rendered check: each unrendered view under Unsure (section 4)',
    skills: ['prism3-build-screens'],
    section: '## 4.',
    roles: [],
    must: [/could\s+not render/, /\*\*Unsure\*\*/],
    resolve: [],
  },
  // #5117 (owner decision A on #4180, 2026-12-07): any brand's token CSS comes from `--css` or `export_theme`, the stock
  // build `prism3-build-ui` rule 3 names, so set-up step 3 points there instead of telling the agent to write a Style
  // Dictionary build of its own (the #5105 stopgap). Held to section 2, where the set-up steps are. #5060.
  {
    id: '#5117 set-up: the brand\'s token CSS from --css or export_theme (section 2)',
    skills: ['prism3-build-screens'],
    section: '## 2.',
    roles: [],
    must: [/`css\/<id>\.css`/, /`--css`/, /`export_theme` with `css`/, /`prism3-build-ui` rule 3/, /`\[data-theme="<mode>"\]`/],
    resolve: [],
  },
  // #4604 (owner decision A, comment 7201572369): next to a destructive action, the routine action is the neutral
  // button, on every brand. Held here; the `prism3-build-ui` half lands with #4604's own build.
  {
    id: '#4604 neutral beside destructive (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/Next to a destructive action, the routine action uses the neutral button/, /`button-neutral`/, /every\s+brand/],
    resolve: [],
  },
  // #5437 (owner approval, 2026-12-15): in Figma, each overlay state is drawn in a frame the height of the viewport, so
  // the dialog's placement and its scrim read as an overlay (found in the #4617 Figma run). Held to section 3, beside
  // the phone-width frame rule.
  {
    id: '#5437 overlay states in a viewport-height frame (section 3)',
    skills: ['prism3-build-screens'],
    section: '## 3.',
    roles: [],
    must: [/Draw each overlay state in a frame the height of\s+the viewport/],
    resolve: [],
  },
  // #4615 (owner direction, 2026-11-26): `prism3-motion` gets a choreography section and a plain-words-to-preset
  // table, phrased only in Prism3 presets and tokens (`lint-motion-literals` holds the no-number half). One rule per
  // choreography point, each held to its section, so dropping or moving any one fails by its own id.
  {
    id: '#4615 choreography: cut moving parts first',
    skills: ['prism3-motion'],
    section: '## Choreography',
    roles: [],
    must: [/\*\*C1\. Cut moving parts first\.\*\*/, /at once/i],
    resolve: [],
  },
  {
    id: '#4615 choreography: run the rest in parallel',
    skills: ['prism3-motion'],
    section: '## Choreography',
    roles: [],
    must: [/\*\*C2\. Run the rest in parallel\.\*\*/, /same moment/i],
    resolve: [],
  },
  {
    id: '#4615 choreography: sequence only when the order carries meaning',
    skills: ['prism3-motion'],
    section: '## Choreography',
    roles: [],
    must: [/\*\*C3\. Sequence only when the order carries meaning\.\*\*/, /reading order/i, /arrival/i, /`motion\.stagger`/],
    resolve: [],
  },
  {
    id: '#4615 choreography: a stagger uses tokens and has a cap',
    skills: ['prism3-motion'],
    section: '## Choreography',
    roles: [],
    must: [/\*\*C4\. A stagger uses the brand's tokens and has a cap\.\*\*/, /`motion\.stagger`/, /no later than one `motion\.preset\.fade\.duration`/],
    resolve: ['motion.stagger', 'motion.preset.fade.duration'],
  },
  {
    id: "#4615 choreography: exits are shorter and don't wait on their children",
    skills: ['prism3-motion'],
    section: '## Choreography',
    roles: [],
    must: [/\*\*C5\. Exits are shorter than entrances and don't wait on their children\.\*\*/, /`\.exit` half/, /start at once/i],
    resolve: [],
  },
  {
    // The table is one block, so every row below must sit in it. `pop` is held beside "bouncy": the row that
    // answers the issue's own example, and says the preset doesn't overshoot.
    id: '#4615 plain words to a preset',
    skills: ['prism3-motion'],
    section: '## From plain words to a preset',
    roles: [],
    must: [/^\| Someone says \| Bind \| Why \|/m, /^\|[^\n]*bouncy[^\n]*`motion\.preset\.pop`[^\n]*\|/m, /^\|[^\n]*`motion\.preset\.surface`[^\n]*\|/m, /^\|[^\n]*`motion\.preset\.press`[^\n]*\|/m, /^\|[^\n]*`motion\.stagger`[^\n]*\|/m],
    resolve: ['motion.preset.pop', 'motion.preset.surface', 'motion.preset.press', 'motion.stagger'],
  },
  // #4328 (owner decision OD-S3 A on #4109): under reduced motion a skeleton's pulse STOPS, where R7 slows every other
  // functional loop. R7 carries the exception in a bullet of its own; R8 counts the pulse among the functional loops.
  // `lint-motion-literals` (half 6) holds the def's reduced prose to the same exception.
  {
    id: '#4328 OD-S3 A: a skeleton stops under reduced motion (R7)',
    skills: ['prism3-motion'],
    section: '## The rules',
    roles: [],
    must: [/^- a skeleton is the exception/m, /pulse and its shimmer stop/, /shape stays still/, /`motion\.duration-reduced\.fast`/],
    resolve: ['motion.duration-reduced.fast'],
  },
  {
    id: "#4328 a skeleton's pulse is a functional loop (R8)",
    skills: ['prism3-motion'],
    section: '## The rules',
    roles: [],
    must: [/\*\*R8\. Loops end\.\*\*/, /the skeleton's pulse/, /the content arriving/, /doesn't run at all \(R7\)/],
    resolve: [],
  },
  // #4638: a stack's stock motion (shadcn/ui's Dialog and Switch, in the #4632 run) comes off before a recipe goes on,
  // so an element never moves twice. Held as a rule and as a line of the closing checklist.
  {
    id: "#4638 remove the stack's own motion first (R13)",
    skills: ['prism3-motion'],
    section: '## The rules',
    roles: [],
    must: [/\*\*R13\. Remove the stack's own motion before you apply a recipe\.\*\*/, /shadcn\/ui/, /stock motion/, /moves once/],
    resolve: [],
  },
  {
    id: "#4638 the checklist asks for the stack's motion gone",
    skills: ['prism3-motion'],
    section: '## Before you finish',
    roles: [],
    must: [/^\d+\. The stack's own motion is gone/m, /\(R13\)/],
    resolve: [],
  },
];
// ---- 8d. RULE PHRASES (#5226) ---------------------------------------------------------------------------------------
// The owner rules above hold the decisions a lane was asked to ship. These hold the rest of what a skill learned the
// hard way: a `never …` rule that a defect or a review wrote in, held the same way and by the same shipping function, so
// an edit that drops the rule's key phrase fails by the rule's id. Each entry cites where the rule came from: the
// decision or issue the skill names beside it, or, where the skill names none, the PR that wrote it in (`git log -S`).
// Started with the skills the owner-rule register held nothing of (`prism3-theme`, `prism3-build-component`) and the
// founding rule of each of the others.
//
// Independence (docs/34): the phrases are literals here, the subject is the skill text. A phrase is the rule's own
// load-bearing words, not a heading, so rewording the rule away fails even when its section survives. Each rule that
// sits in a `## ` section is held to it, so a rule moved out of the place that gives it force fails too. Two sit above
// `prism3-build-component`'s first section (token names, never values; wireframe before you build), so they pass
// `undefined` and are held to the file: moving either elsewhere in the file passes (#5235 review, nit 1).
//
// WHAT IT CANNOT SEE: a rule nobody registered, and whether a kept phrase still says the rule. It holds the words, not
// the advice.
type RulePhrase = OwnerRule & { source: string };
const rulePhrase = (id: string, skill: string, section: string | undefined, must: RegExp[], source: string): RulePhrase =>
  ({ id: `#5226 ${id}`, skills: [skill], roles: [], must, resolve: [], ...(section ? { section } : {}), source });
const RULE_PHRASES: RulePhrase[] = [
  // prism3-theme
  rulePhrase('theme: adjectives go to personality, which the engine resolves and logs', 'prism3-theme', '## How to author',
    [/Map adjectives → `personality`, and let the engine resolve them/, /controlled vocabulary the engine resolves \*\*and\s+logs\*\*/],
    '#471, which replaced the hand-picked adjective → lever step; the stale step is the defect #492 built this gate for'),
  rulePhrase('theme: a trait only fills a lever you left absent', 'prism3-theme', '## How to author',
    [/\*\*A trait only fills a lever you\s+left absent\*\*/, /anything you set explicitly always wins/],
    '#471 (the personality vocabulary)'),
  rulePhrase('theme: fix a failed contract in the input, never by moving the primary', 'prism3-theme', '## The compile loop',
    [/Don't move the primary's lightness/, /picks the action fill's step for\s+contrast/],
    '#4273 (#4171-#4173)'),
  // prism3-build-component
  rulePhrase('build-component: a def binds token names, never values', 'prism3-build-component', undefined,
    [/\*\*locked token names, never values\*\*/],
    '#1328, the skill\'s first version'),
  rulePhrase('build-component: wireframe before you build', 'prism3-build-component', undefined,
    [/\*\*Wireframe before you build\*\* \(owner rule, #2382\)/, /The build starts after the owner has seen it/],
    'owner rule, #2382'),
  // #4448: the requirements are split before the def, in the entry (every authoring session reads it) and in §0.
  rulePhrase('build-component: split the requirements before the def', 'prism3-build-component', '## Order of operations',
    [/\*\*Split the requirements, before any def is written\*\*/, /name the def\s+field it lands in/, /Number the decisions to confirm/, /Build nothing from a\s+suggestion unless the owner asked for it/],
    '#4448'),
  rulePhrase('build-component: a suggestion is not a requirement', 'prism3-build-component', '## 0.',
    [/\*\*A suggestion isn't a requirement\.\*\* Build nothing/, /unless the owner asked for it/],
    '#4448'),
  rulePhrase('build-component: never write brandGlyphs', 'prism3-build-component', '## 0.',
    [/Never write `brandGlyphs`/, /`applyIconMap`/],
    '#3076'),
  rulePhrase('build-component: the root part is never `root` or the component id', 'prism3-build-component', '## 2.',
    [/\*\*The root part is named for its role, never `root` and never the component's own id\.\*\*/, /a new\s+role needs an owner decision \(Q365\)/],
    'owner decision Q365'),
  rulePhrase('build-component: error is a status axis, never a state', 'prism3-build-component', '## Props rules',
    [/Error is a `status` axis, never a state/],
    'owner Q354, #2751'),
  rulePhrase('build-component: a border never binds an icon or text role', 'prism3-build-component', '## Paint rules',
    [/a border never binds an icon or text role/],
    'owner decision Q346'),
  rulePhrase('build-component: a selection mark binds an indicator role', 'prism3-build-component', '## Paint rules',
    [/A selection mark is never a text role and never the outline edge/],
    '#3346 (owner, 2026-11-03), narrowed by Q-CC13 A'),
  rulePhrase('build-component: glyph ink binds an icon role, never a text role', 'prism3-build-component', '## Paint rules',
    [/Glyph ink binds an icon role, never a text role/],
    '#1471'),
  rulePhrase('build-component: Figma property names are lowercase', 'prism3-build-component', '## 6.',
    [/every name a designer reads in the properties panel lowercase/],
    'owner decision Q345'),
  rulePhrase('build-component: never add a PENDING naming entry', 'prism3-build-component', '## 6.',
    [/`PENDING`/, /Never add one: a new def follows the table/],
    '#2759 (#2763)'),
  rulePhrase('build-component: never name an axis for a viewport', 'prism3-build-component', '## Props rules',
    [/Never name an axis for a viewport or a width/, /the parent controls\s+the width/],
    '#3383, owner decision Q3 A (#3396)'),
  rulePhrase('build-component: repeating content is an items slot, never a boolean per child', 'prism3-build-component', '## Slot rules',
    [/Never declare a toggle\s+per child/],
    '#2660, owner decision Q307'),
  // #5461: the retired prop names stay retired. Found holding nothing in #5397 L6's review (#5455): deleting the sentence
  // left every gate green.
  rulePhrase('build-component: never reintroduce isReadOnly, isDisabled or pending', 'prism3-build-component', '## 6.',
    [/`isReadOnly`, `isDisabled` or `pending`/, /do not\s+reintroduce them/],
    '#1328 (the skill as first written), #5397 L5 audit finding 9'),
  // prism3-build-ui
  rulePhrase('build-ui: names are the API, never invent a token', 'prism3-build-ui', '## Rules',
    [/\*\*1\. Names are the API — never invent a token\.\*\*/, /do \*\*not\*\* guess a\s+plausible-sounding name/],
    '#3430 (#3410, #3412), from the skill before its rename'),
  // #5163 / #5034 PR-F (owner decision Q-C B: wording plus a CLI check, no redirect list). The rules carry their reasons.
  rulePhrase('build-ui: look a name up before you write it', 'prism3-build-ui', '## Rules',
    [/\*\*Look a name up before you write it, every time\.\*\*/, /quietly stop applying/],
    '#5163, #5034 PR-F, owner decision Q-C B'),
  // #5164 (#5749 review, finding 1): the floor holds for every control with text in it, so it is held to the rules every
  // build reads, and the entry's row is held to send every build there. A row that listed the controls would go stale.
  rulePhrase('build-ui: a control height is a floor in code', 'prism3-build-ui', '## Rules',
    [/\*\*A control height is a floor in code\.\*\*/, /`min-block-size`, never `height`/],
    '#1758, owner decision A1 (#5678)'),
  rulePhrase('build-ui: every build is sent to rules.md', 'prism3-build-ui', '## What to read, and when',
    [/^\| \*\*Every build\*\*[^|\n]*\| \[`rules\.md`\]\(rules\.md\)/m],
    '#5164'),
  rulePhrase('build-ui: not complete until the token check passes, at most three passes', 'prism3-build-ui', '## The self-check',
    [/\*\*A task is not complete until the token check passes\.\*\*/, / score-consumption </, /`score_consumption`/, /at most three token-check passes\*\*/, /a fourth guess is another invented name/],
    '#5163, #5034 PR-F, owner decision Q-C B'),
  rulePhrase('build-ui: primitives are private', 'prism3-build-ui', '## The four layers',
    [/\*\*Primitives\*\*[^\n]*\*\*private\.\*\*[^\n]*Do not bind to them/],
    '#3430 (#3410, #3412), from the skill before its rename'),
  rulePhrase('build-ui: never copy a resolved hex', 'prism3-build-ui', '## Rules',
    [/Never copy a resolved hex into\s+your component/, /pins one mode and breaks the others/],
    '#3430 (#3410, #3412), from the skill before its rename'),
  rulePhrase('build-ui: score CSS custom properties as written, and read suggestions', 'prism3-build-ui', '## If you have the MCP surface',
    [/a CSS custom property scores as it stands/, /don't translate it back to a dotted path/, /`canonical`/, /`suggestions` gives the nearest real one/],
    '#5084, after #4129 (#5075) taught score_consumption CSS custom properties and suggestions'),
  // prism3-rebind
  rulePhrase('rebind: never detach a Prism3 component', 'prism3-rebind', '## 1.',
    [/`docs\/46-never-detach\.md`/, /Do not\s+detach it/, /do not build a lookalike\s+frame/],
    'docs/46-never-detach.md (#2357)'),
  // prism3-motion
  rulePhrase('motion: bind a preset or role, never the step behind it', 'prism3-motion', '## The tokens you bind',
    [/never the\s+shape or step behind it/, /the brand picks the value/],
    '#3491 (#3413 P1)'),
  rulePhrase('motion: a change in place plays one preset both ways', 'prism3-motion', '## The rules',
    [/A change in place, such as an accordion\s+panel or a tab underline, plays on one preset both ways: nothing arrives or leaves\./],
    '#6308'),
  rulePhrase('motion: a drag follows the finger, then finishes on the spring', 'prism3-motion', '## The rules',
    [/the thing being dragged follows it/, /goes to a resting place/, /coasting and rubber-banding are product code's own/],
    'owner decision Q-MH6 A (#1756)'),
  rulePhrase('motion: under reduced motion a flick lands on a resting place', 'prism3-motion', '## The rules',
    [/A flick doesn't coast or bounce: what was\s+flicked lands at once on its nearest resting place, never between two\./],
    'owner decision Q-MH6 A (#1756)'),
  rulePhrase('motion: a length that follows distance keeps within the duration steps', 'prism3-motion', '## The rules',
    [/\*\*R14\. A length that follows distance is worked out in code/, /floor and its ceiling are two of the brand's\s+duration steps, usually `motion\.duration\.fast` and `motion\.duration\.moderate`/, /past `moderate` only where the move replaces the whole screen \(R6\)/],
    'owner decision Q-MH9 A (#1756)'),
  rulePhrase('motion: under reduced motion a slide becomes a fade in code', 'prism3-motion', '## A slide that becomes a fade',
    [/a slide still slides\. Swap the movement for a fade/],
    'owner decision Q-MH6 A (#1756)'),
  rulePhrase('motion: the slide-to-fade example swaps the movement under reduced motion', 'prism3-motion', '## A slide that becomes a fade',
    [/prefers-reduced-motion: reduce/, /transform: none;\s+opacity: 0;/, /surface-duration-reduced/],
    'owner decision Q-MH6 A (#1756)'),
  rulePhrase('motion: two movements on one element take two layers', 'prism3-motion', '## Choreography',
    [/nest two layers and give each its own preset/],
    'owner decision Q-MH12 A (#1756)'),
  rulePhrase('motion: the focus ring never animates', 'prism3-motion', '## Recipes',
    [/The focus ring appears at once and leaves at once\. It never animates in\./],
    '#3491 (#3413 P1)'),
];
const blocks = (text: string): string[] => text.split(/\n(?=\s*\n|- |\d+\. )/);
export const ownerRuleFindings = (rule: OwnerRule, skillText: (name: string) => string | undefined, color: Record<string, { avoid_when?: string }>, paths: Set<string>): Finding[] => {
  ran.ownerRule++;
  const out: Finding[] = [];
  const missing = (s: string) => rule.must.filter((re) => !re.test(s)).map((re) => re.source);
  for (const name of rule.resolve) if (!paths.has(name)) out.push({ file: 'packages/engine/lint-skills.ts', kind: 'owner rule', detail: `${rule.id}: the rule names \`${name}\`, which the token tree no longer has` });
  for (const s of rule.skills) {
    const text = skillText(s);
    if (text === undefined) { out.push({ file: `skills/${s}/SKILL.md`, kind: 'owner rule', detail: `${rule.id}: the skill is gone` }); continue; }
    const start = rule.section ? text.split('\n').findIndex((l) => l.startsWith(rule.section!)) : -1;
    if (rule.section && start < 0) { out.push({ file: `skills/${s}/SKILL.md`, kind: 'owner rule', detail: `${rule.id}: the skill has no section headed "${rule.section}"` }); continue; }
    const lines = text.split('\n');
    const end = rule.section ? lines.findIndex((l, i) => i > start && l.startsWith('## ')) : -1;
    const scope = rule.section ? lines.slice(start, end < 0 ? undefined : end).join('\n') : text;
    if (!blocks(scope).some((b) => missing(b).length === 0)) out.push({ file: `skills/${s}/SKILL.md`, kind: 'owner rule', detail: `${rule.id}: no paragraph states it (each must match in one block: ${rule.must.map((r) => r.source).join(', ')})` });
  }
  for (const re of rule.roles) if (!Object.keys(color).some((k) => re.test(k))) out.push({ file: 'packages/engine/ai-metadata.ts', kind: 'owner rule', detail: `${rule.id}: no emitted role matches ${re.source}; the rule is held over nothing there` });
  const roles = Object.keys(color).filter((k) => rule.roles.some((re) => re.test(k)));
  for (const r of roles) {
    const gap = missing(color[r].avoid_when ?? '');
    if (gap.length) out.push({ file: 'packages/engine/ai-metadata.ts', kind: 'owner rule', detail: `${rule.id}: \`${r}\` avoid_when lacks ${gap.join(', ')}` });
  }
  return out;
};
{
  const color = (buildAiMetadata(probe, tree) as { color: Record<string, { avoid_when?: string }> }).color;
  // The entry and its packs (#4442): a rule's section may sit in a pack.
  const read = (s: string) => (existsSync(join(skillsDir, s, 'SKILL.md')) ? wholeSkill(s) : undefined);
  // Self-check, both directions, through the shipping function: the rule in one bullet passes; the same words
  // split across two bullets, a role that drops the underline, a twin that names the ink but not the rule,
  // metadata without the inverse twins or without any link role, and a tree without
  // the named tokens each fail, by the expected count.
  const r = OWNER_RULES[0];
  const good = '- Over a photo, set it in `inverse.text.primary`, underlined, on `veil.*`.';
  const split = '- Over a photo, set it in `inverse.text.primary`.\n- Keep the underline on `veil.*`.';
  const ok = { 'text.link.rest': { avoid_when: good }, 'inverse.text.link.rest': { avoid_when: good } };
  const checks: [string, Finding[], number][] = [
    ['one bullet', ownerRuleFindings(r, () => good, ok, TOKEN_PATHS), 0],
    ['split bullets', ownerRuleFindings(r, () => split, ok, TOKEN_PATHS), r.skills.length],
    ['role without underline', ownerRuleFindings(r, () => good, { ...ok, 'text.link.rest': { avoid_when: good.replace('underlined', 'plain') } }, TOKEN_PATHS), 1],
    ['twin names the ink, not the rule', ownerRuleFindings(r, () => good, { ...ok, 'inverse.text.link.rest': { avoid_when: 'Do not use for non-interactive text (use `inverse.text.primary`). Over a photo, keep the underline, on `veil.*`.' } }, TOKEN_PATHS), 1],
    ['no inverse twin', ownerRuleFindings(r, () => good, { 'text.link.rest': { avoid_when: good } }, TOKEN_PATHS), 1],
    ['no matching role', ownerRuleFindings(r, () => good, { 'text.primary': { avoid_when: good } }, TOKEN_PATHS), r.roles.length],
    ['names not in tree', ownerRuleFindings(r, () => good, ok, new Set()), r.resolve.length],
  ];
  ownerSelfRuns = checks.length;
  const broken = checks.filter(([, f, n]) => f.length !== n);
  if (broken.length) {
    console.error(`\n❌ the owner-rule check is broken: ${broken.map(([w, f, n]) => `${w} gave ${f.length} finding(s), expected ${n}`).join('; ')}`);
    process.exit(1);
  }
  for (const rule of OWNER_RULES) findings.push(...ownerRuleFindings(rule, read, color, TOKEN_PATHS));
  for (const rule of RULE_PHRASES) findings.push(...ownerRuleFindings(rule, read, color, TOKEN_PATHS));
}

// ---- 8b. THE WORKED LEDGER'S COMPONENTS (#4468 review, M3; delta review, B2) ---------------------------------------
// The worked ledger in `prism3-build-ui` teaches an agent what goes under each heading, so its names are held:
//   · **Used:** each code span that is not a token path (no dot) and not a prop value (no `=`) is a registered
//     component id. Checks 1-3 read only token paths, so `password-input` for `password-field` passed.
//   · **Composed:** the same for each code span, and it names at least one registered component, so it says what it
//     was built from. And no component that exists only in a `planned` list (`card`, `form`, `split-button`) appears in
//     it, in code or in prose: Composed is built only from Prism3's own parts, never a substitute for a missing one (owner
//     decision 7175625635). Before, the card could sit under Composed while the report also called it not built.
// The oracles are the registry (`componentDefs`) and its `planned` lists; the subject is the skill text.
export const ledgerComponentFindings = (text: string, ids: ReadonlySet<string>, plannedOnly: ReadonlySet<string> = new Set()): Finding[] => {
  const file = 'skills/prism3-build-ui/finish.md';
  const lines = text.split('\n');
  /** The entry that starts at `> **<heading>:**`, up to the next blank quote line. */
  const entry = (heading: string): string | undefined => {
    const i = lines.findIndex((l) => l.startsWith(`> **${heading}:**`));
    if (i < 0) return undefined;
    const out: string[] = [];
    for (let j = i; j < lines.length && lines[j].startsWith('>') && lines[j].trim() !== '>'; j++) out.push(lines[j].replace(/^>\s?/, ''));
    return out.join(' ');
  };
  const out: Finding[] = [];
  for (const heading of ['Used', 'Composed']) {
    const body = entry(heading);
    if (body === undefined) { out.push({ file, kind: 'ledger component', detail: `the worked ledger has no **${heading}:** entry to check` }); continue; }
    const spans = [...body.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((n) => !n.includes('.') && !n.includes('='));
    for (const name of spans) if (!ids.has(name)) out.push({ file, kind: 'ledger component', detail: `the worked ledger's **${heading}** names \`${name}\`, which no component definition registers` });
    if (heading !== 'Composed') continue;
    if (!spans.some((n) => ids.has(n))) out.push({ file, kind: 'ledger component', detail: 'the worked ledger\'s **Composed** names no registered component, so it does not say what it was built from' });
    const words = body.toLowerCase();
    for (const p of plannedOnly) {
      const re = new RegExp(`(^|[^a-z0-9-])(${p.replace(/-/g, '[- ]')})(?![a-z0-9-])`, 'i');
      if (re.test(words)) out.push({ file, kind: 'ledger component', detail: `the worked ledger's **Composed** names \`${p}\`, which exists only in a \`planned\` list: a substitute for a missing component, not a composition (leave it out and name it)` });
    }
  }
  return out;
};
{
  const ids = new Set(componentDefs.map((d) => d.id));
  const plannedOnly = new Set(componentDefs.flatMap((d) => (d.composition as { planned?: string[] } | undefined)?.planned ?? []).filter((p) => !ids.has(p)));
  // Self-check, both directions: a ledger of real ids passes; a made-up id under Used, a planned-only name in Composed's
  // prose, and a Composed that names no component each fail once; a ledger with neither entry fails twice.
  const good = '> **Used:** `button` (`appearance="filled"`); `text.primary`.\n>\n> **Composed:** a row of the `button` and the `link`.\n>\n';
  const self: [string, number, number][] = [
    ['a real ledger', ledgerComponentFindings(good, ids, plannedOnly).length, 0],
    ['a made-up id under Used', ledgerComponentFindings(good.replace('`button` (', '`password-input`, `button` ('), ids, plannedOnly).length, 1],
    ['a planned-only name in Composed', ledgerComponentFindings(good.replace('a row of', 'the card itself, a row of'), ids, plannedOnly).length, plannedOnly.has('card') ? 1 : 0],
    ['a Composed that names no component', ledgerComponentFindings(good.replace('a row of the `button` and the `link`', 'a row of controls'), ids, plannedOnly).length, 1],
    ['no ledger', ledgerComponentFindings('no ledger here\n', ids, plannedOnly).length, 2],
  ];
  const brokenSelf = self.filter(([, got, want]) => got !== want);
  if (brokenSelf.length || !plannedOnly.has('card')) {
    console.error(`\n❌ the ledger-component check is broken: ${brokenSelf.map(([w, g, n]) => `${w} gave ${g} finding(s), expected ${n}`).join('; ') || `no planned-only \`card\` to hold it against (planned-only: ${[...plannedOnly].join(', ') || 'none'})`}`);
    process.exit(1);
  }
  // The worked ledger sits in the skill's `finish.md` (#5164). A missing file reads as no ledger, which fails by name.
  const ui = join(skillsDir, 'prism3-build-ui', 'finish.md');
  findings.push(...ledgerComponentFindings(existsSync(ui) ? readFileSync(ui, 'utf8') : '', ids, plannedOnly));
}

// ---- 8b2. A WORKED "NOT BUILT" EXAMPLE NAMES A COMPONENT THAT IS STILL PLANNED (#4300) -------------------------------
// `prism3-build-ui` teaches leaving a missing component out with two worked cases, each naming one: "`split-button` appears
// only in its `planned` list" and "has no `card`: it appears only in ...". When that component is built the example teaches
// an agent to leave out something Prism3 has. Oracle: the registry and its `planned` lists; subject: the skill text.
export const plannedExampleFindings = (text: string, ids: ReadonlySet<string>, plannedOnly: ReadonlySet<string>): Finding[] => {
  const file = 'skills/prism3-build-ui/SKILL.md';
  const flat = text.replace(/\s+/g, ' ');
  const named = [...flat.matchAll(/`([a-z0-9-]+)` appears only in (?:its|other components') `planned` lists?/g), ...flat.matchAll(/has no `([a-z0-9-]+)`: it appears only in (?:its|other components') `planned` lists?/g)].map((m) => m[1]);
  const out: Finding[] = [];
  if (named.length < 2) out.push({ file, kind: 'planned example', detail: `read ${named.length} worked "appears only in a \`planned\` list" example(s), expected the split-button case and the ledger's card: the wording moved and nothing checks it` });
  for (const n of named) if (!plannedOnly.has(n)) out.push({ file, kind: 'planned example', detail: `the skill says \`${n}\` appears only in a \`planned\` list, but ${ids.has(n) ? 'it is a registered component now. Move the example to one that is still planned' : 'no component lists it as planned'}` });
  return out;
};
{
  const ids = new Set(componentDefs.map((d) => d.id));
  const plannedOnly = new Set(componentDefs.flatMap((d) => (d.composition as { planned?: string[] } | undefined)?.planned ?? []).filter((p) => !ids.has(p)));
  const good = 'The catalog has `button`; `alpha` appears only in its `planned` list. It has no `beta`: it appears only in other\ncomponents\' `planned` lists.';
  const fx = (t: string, built: string[] = []): number => plannedExampleFindings(t, new Set(['button', ...built]), new Set(['alpha', 'beta'].filter((x) => !built.includes(x)))).length;
  const brokenSelf = [['two planned examples', fx(good), 0], ['one of them built', fx(good, ['alpha']), 1], ['one nobody plans', fx(good.replace('`beta`', '`gamma`')), 1], ['the wording gone', fx('nothing here'), 1]].filter(([, got, want]) => got !== want);
  if (brokenSelf.length) {
    console.error(`\n❌ the planned-example check is broken: ${brokenSelf.map(([w, g, n]) => `${w} gave ${g} finding(s), expected ${n}`).join('; ')}`);
    process.exit(1);
  }
  const ui = join(skillsDir, 'prism3-build-ui', 'SKILL.md');
  if (existsSync(ui)) findings.push(...plannedExampleFindings(wholeSkill('prism3-build-ui'), ids, plannedOnly));
}

// ---- 8b3. THE CODE FACTS A SKILL NAMES (#5108) -----------------------------------------------------------------------
// The owner rules above match prose with patterns that have no right edge, so `--tailwindcss` satisfied `--tailwind`. Each
// fact below is resolved whole, against the code that defines it, never against the skill:
//   · a FLAG: written after a script, one that script's parser reads. Written alone (`--css`), it is checked only when its
//     sentence names a command, against the commands named: `--name` is also how CSS and other tools' flags are written.
//   · an `include` VALUE: "`<tool>` with `a` and `b` in `include`", in that MCP tool's own input schema.
//   · a README HEADING: "`<file>.md`, under "<heading>"", as a heading line of that file.
//   · a plugin METHOD: any `…Async` name, in Figma's published typings.
// WHAT IT CANNOT SEE: a flag alone in a sentence that names no command; a flag, value or heading named in another sentence
// shape. Another tool's flag in a sentence that also names one of our commands is refused: split the sentence. The floor
// below fails if a shape stops reading.
type FactSources = { flagsOf: (script: string) => ReadonlySet<string> | undefined; commandsIn: (sentence: string) => readonly string[]; isCssName: (name: string) => boolean; includeOf: (tool: string) => readonly string[] | undefined; headingsOf: (file: string) => ReadonlySet<string> | undefined; methods: ReadonlySet<string> };
type FactCounts = { flag: number; include: number; heading: number; method: number };
const unwrap = (s: string): string => s.replace(/\s+/g, ' ').trim();
/** The flags a script's argument parser reads: a quoted flag compared (`a === '--css'`), matched (`case`) or looked up
 *  (`argv.includes('--check')`). Not a flag in a comment, in a message, or in the arguments passed to another script. */
export const parsedFlags = (source: string): Set<string> => {
  const code = source.replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1').replace(/(^|\s)\/\/.*$/gm, '$1');
  return new Set([...code.matchAll(/(?:===?\s*|\bcase\s+|\b(?:includes|indexOf)\(\s*)(['"`])(--[a-z][a-z0-9-]*)\1/g)].map((m) => m[2]));
};
/** Prose as sentences, each on one line. A blank line, a list item, a table row or a heading also ends one. */
const sentencesOf = (prose: string): string[] =>
  prose.split(/\n[ \t]*\n|\n(?=[ \t]*(?:[-*|#]|\d+\.)\s)/).flatMap((block) => unwrap(block).split(/(?<=[.!?][)"*]*) /));
export const codeFactFindings = (text: string, file: string, src: FactSources, read: FactCounts): Finding[] => {
  const out: Finding[] = [];
  const bad = (detail: string): void => { out.push({ file, kind: 'code fact', detail }); };
  // Inline spans (one may wrap a line) and the lines of fenced blocks.
  const fenced = [...text.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].split('\n'));
  const prose = text.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '');
  const spans = [...prose.matchAll(/`((?:[^`\n]|\n(?![ \t]*\n))+)`/g)].map((m) => unwrap(m[1]));
  const flagsIn = (s: string): string[] => s.match(/(?<![\w-])--[a-z][a-z0-9-]*/g) ?? [];
  for (const s of [...spans, ...fenced]) {
    const run = /([A-Za-z0-9_./-]+\.(?:ts|mjs))\b(.*)$/.exec(s);
    const known = run ? src.flagsOf(run[1]) : undefined;
    for (const f of run ? flagsIn(run[2]) : []) {
      read.flag++;
      if (known && !known.has(f)) bad(`\`${s.slice(0, 90)}\` names the flag \`${f}\`, which ${run![1]} does not read`); // no such script is scan 3's finding
    }
  }
  for (const sentence of sentencesOf(prose)) {
    const named = src.commandsIn(sentence);
    if (!named.length) continue;
    for (const s of [...sentence.matchAll(/`(--[a-z][^`]*)`/g)].map((m) => m[1])) for (const f of flagsIn(s)) {
      if (src.isCssName(f)) continue;
      read.flag++;
      if (!named.some((c) => src.flagsOf(c)?.has(f))) bad(`\`${s.slice(0, 90)}\` names the flag \`${f}\`, which ${named.join(' or ')} does not read`);
    }
  }
  const one = unwrap(prose);
  for (const m of one.matchAll(/`(\w+)` with ((?:`\w+`(?:, | and |, and )?)+) in `include`/g)) {
    const allowed = src.includeOf(m[1]);
    for (const v of [...m[2].matchAll(/`(\w+)`/g)].map((x) => x[1])) {
      read.include++;
      if (!allowed) bad(`\`${m[1]}\` is said to take \`include\`, and no MCP tool of that name does`);
      else if (!allowed.includes(v)) bad(`\`${m[1]}\` is said to take \`${v}\` in \`include\`; it takes ${allowed.join(', ')}`);
    }
  }
  for (const m of one.matchAll(/`([A-Za-z0-9_./-]+\.md)`,? under "([^"]+)"/g)) {
    read.heading++;
    if (!src.headingsOf(m[1])?.has(m[2])) bad(`\`${m[1]}\` has no heading "${m[2]}"`);
  }
  for (const m of new Set([...text.matchAll(/\b([a-z]\w*Async)\b/g)].map((x) => x[1]))) {
    read.method++;
    if (!src.methods.has(m)) bad(`\`${m}\` is not a method in Figma's plugin typings`);
  }
  return out;
};
{
  const fx: FactSources = { flagsOf: (s) => (s === 'x/cli.ts' ? new Set(['--out', '--tailwind']) : undefined), commandsIn: (t) => (/\bthe CLI\b|x\/cli\.ts/i.test(t) ? ['x/cli.ts'] : []), isCssName: (f) => f === '--background' || f.startsWith('--p3-color-'), includeOf: (t) => (t === 'export_theme' ? ['css', 'shadcn'] : undefined), headingsOf: (f) => (f === 'a/README.md' ? new Set(['The theme']) : undefined), methods: new Set(['loadFontAsync']) };
  const good = 'Run `npx tsx x/cli.ts <b> --out <d> --tailwind`, or the CLI\'s `--out`, or `export_theme` with `css` and `shadcn` in\n`include`. See `a/README.md`, under "The\ntheme", and call `loadFontAsync()`. The CLI writes `--background` and `--p3-color-text`. Pass `--overwrite` to the shadcn command. Set `--anything`.\n```\nx/cli.ts --out d\n```\n';
  const n = (t: string): number => codeFactFindings(t, 'fixture', fx, { flag: 0, include: 0, heading: 0, method: 0 }).length;
  const brokenSelf = ([['a true skill', good, 0], ['a misspelled flag after a script', good.replace('--tailwind`', '--tailwindcss`'), 1], ['a misspelled flag alone', good.replace('`--out`', '`--oot`'), 1], ['a flag after a wrapped line', good.replace('CLI\'s `--out`', 'CLI\'s\n`--oot`'), 1], ['a flag in a fence', good.replace('--out d\n', '--oot d\n'), 1],
    ['a wrong include value', good.replace('`shadcn`', '`shadcdn`'), 1], ['a wrong heading', good.replace('The\ntheme', 'The\nthemes'), 1], ['a method Figma lacks', good.replace('loadFontAsync', 'loadFontsAsync'), 1]] as [string, string, number][]).filter(([, t, want]) => n(t) !== want);
  // The parser reader: each way a script reads a flag, and each place a flag's name appears without being read.
  const parser = "/** `--a` and '--b', a === '--c' */\n// else if (a === '--d') x();\nif (a === '--css') y(); // === '--e'\nargv.includes('--check'); argv.indexOf('--port'); fail({ flag: '--f' }); spawn('npx', ['x.ts', '--g']);";
  const parsed = [...parsedFlags(parser)].sort().join(' ');
  if (parsed !== '--check --css --port') {
    console.error(`\n❌ the code-fact check is broken: the parser reader read "${parsed}", expected "--check --css --port"`);
    process.exit(1);
  }
  if (brokenSelf.length) {
    console.error(`\n❌ the code-fact check is broken: ${brokenSelf.map(([w, t, want]) => `${w} gave ${n(t)} finding(s), expected ${want}`).join('; ')}`);
    process.exit(1);
  }
  // Every script a skill could mean by a flag on its own: the engine's commands and the bridge, not tests or gates.
  const commands = ['packages/engine/cli.ts', 'packages/engine/regen.ts', 'packages/engine/token-contract.ts', 'packages/engine/component-contract.ts', 'tools/figma-bridge/server.ts'];
  const spoken: [RegExp, string][] = [[/\bthe CLI\b/i, commands[0]], [/\bthe bridge\b/i, commands[4]]];
  const namesFile = (sentence: string, c: string): boolean => [...sentence.matchAll(/[\w./-]+\.ts\b/g)].some((m) => `/${c}`.endsWith(`/${m[0]}`));
  // A CSS custom property Prism3 writes: a name in the emitted web themes, or `--<any brand root>-<token family>-…`.
  const webNames = new Set(['shadcn', 'tailwind'].flatMap((d) => readdirSync(join(here, 'out', d)).filter((f) => f.endsWith('.css')).flatMap((f) => [...readFileSync(join(here, 'out', d, f), 'utf8').matchAll(/^\s*(--[a-z][a-z0-9-]*):/gm)].map((m) => m[1]))));
  const families = Object.keys((tree as Record<string, object>)[root]).filter((k) => !k.startsWith('$'));
  const tokenName = new RegExp(`^--[a-z][a-z0-9-]*?-(?:${families.join('|')})-`);
  const typings = resolve(repo, 'node_modules/@figma/plugin-typings/plugin-api.d.ts');
  if (!existsSync(typings)) { console.error('\n❌ the code-fact check needs Figma\'s plugin typings, which are not installed: run `npm ci` and rerun.'); process.exit(1); }
  const live: FactSources = {
    flagsOf: (s) => (existsSync(resolve(repo, s)) ? parsedFlags(readFileSync(resolve(repo, s), 'utf8')) : undefined),
    commandsIn: (t) => commands.filter((c) => namesFile(t, c) || spoken.some(([re, to]) => to === c && re.test(t))),
    isCssName: (f) => webNames.has(f) || tokenName.test(f),
    includeOf: (t) => (toolDefs({}).find((d) => d.name === t)?.inputSchema as { properties?: { include?: { items?: { enum?: string[] } } } } | undefined)?.properties?.include?.items?.enum,
    headingsOf: (f) => (existsSync(resolve(repo, f)) ? new Set([...readFileSync(resolve(repo, f), 'utf8').matchAll(/^#{1,6} (.+?)\s*$/gm)].map((m) => m[1])) : undefined),
    methods: new Set([...readFileSync(typings, 'utf8').matchAll(/\b([a-z]\w*Async)\??[(<]/g)].map((m) => m[1])),
  };
  const read: FactCounts = { flag: 0, include: 0, heading: 0, method: 0 };
  for (const d of dirs) for (const f of ['SKILL.md', ...packsOf(d)]) findings.push(...codeFactFindings(readFileSync(join(skillsDir, d, f), 'utf8'), `skills/${d}/${f}`, live, read));
  // Counted by hand off the skills when this was written, each floor under today's count. A drop to nothing is a shape that stopped reading.
  const FLOOR: FactCounts = { flag: 15, include: 4, heading: 2, method: 15 };
  for (const k of Object.keys(FLOOR) as (keyof FactCounts)[])
    if (read[k] < FLOOR[k]) findings.push({ file: 'packages/engine/lint-skills.ts', kind: 'code fact', detail: `read ${read[k]} ${k} name(s) in the skills, below the floor of ${FLOOR[k]}: the sentence shape moved, so those names are no longer checked` });
  console.log(`  code facts: ${read.flag} flags, ${read.include} include values, ${read.heading} README headings and ${read.method} plugin methods, each found in the code that defines it (#5108)`);
}

// ---- 8c. THE WORKED STAND-INS ENTRY'S COMPONENTS (#4617) ------------------------------------------------------------
// `prism3-build-screens` teaches what a Stand-ins entry names with one worked entry: "<stack component> for `<id>`". Each
// `<id>` after "for" must be a registered component, and the entry must name at least one, or it teaches an agent to
// write a stand-in for a component that has no spec to restyle to (owner rule '#4617 no stand-in without a Prism3
// component'). A planned-only name fails by the same test: it is not registered. Oracle: the registry; subject: the
// skill text. WHAT IT CANNOT SEE: whether the stack component named beside each id is a fair equivalent.
export const standInFindings = (text: string, ids: ReadonlySet<string>): Finding[] => {
  const file = 'skills/prism3-build-screens/SKILL.md';
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.startsWith('> **Stand-ins:**'));
  if (i < 0) return [{ file, kind: 'stand-in component', detail: 'the skill has no worked **Stand-ins:** entry to check' }];
  const body: string[] = [];
  for (let j = i; j < lines.length && lines[j].startsWith('>') && lines[j].trim() !== '>'; j++) body.push(lines[j].replace(/^>\s?/, ''));
  const named = [...body.join(' ').matchAll(/\bfor `([^`]+)`/g)].map((m) => m[1]);
  const out: Finding[] = [];
  if (!named.length) out.push({ file, kind: 'stand-in component', detail: 'the worked **Stand-ins:** entry names no Prism3 component ("<stack component> for `<id>`")' });
  for (const n of named) if (!ids.has(n)) out.push({ file, kind: 'stand-in component', detail: `the worked **Stand-ins:** entry stands in for \`${n}\`, which no component definition registers` });
  return out;
};
{
  const ids = new Set(componentDefs.map((d) => d.id));
  // Self-check, both directions: real ids pass; a planned-only id fails once; an entry naming no id fails once; no entry fails once.
  const good = '> **Stand-ins:** shadcn `Button` for `button-neutral` (matches). shadcn `Dialog` for `dialog` (matches).\n';
  const self: [string, number, number][] = [
    ['real ids', standInFindings(good, ids).length, 0],
    ['a planned-only id', standInFindings(good.replace('for `dialog`', 'for `card`'), ids).length, 1],
    ['no id named', standInFindings('> **Stand-ins:** a stock button, restyled.\n', ids).length, 1],
    ['no entry', standInFindings('no ledger here\n', ids).length, 1],
  ];
  const brokenSelf = self.filter(([, got, want]) => got !== want);
  if (brokenSelf.length) {
    console.error(`\n❌ the stand-in component check is broken: ${brokenSelf.map(([w, g, n]) => `${w} gave ${g} finding(s), expected ${n}`).join('; ')}`);
    process.exit(1);
  }
  const screens = join(skillsDir, 'prism3-build-screens', 'SKILL.md');
  if (existsSync(screens)) findings.push(...standInFindings(readFileSync(screens, 'utf8'), ids));
}

// ---- 8e. HOW A SKILL INSTALLS A PRISM3 PACKAGE -----------------------------------------------------------------------
// No Prism3 package is on a registry, so a skill gives the tarball: `npm pack -w <name>` in a checkout, then an install of
// the file. Two shapes fail: an install of an `@prism3/` package by its name, in a command or in prose, and an
// `npm pack -w` of a name no workspace package has. The oracle is each workspace's `package.json`, read here.
// MUTATIONS, each failing here by name: "install the `@prism3/tokens` tarball" → "install `@prism3/tokens`" in
// `prism3-build-screens`; `npm pack -w @prism3/tokens` → `… @prism3/token`.
const packageInstallFindings = (text: string, file: string, packages: ReadonlySet<string>): Finding[] => [
  ...[...text.matchAll(/\b(?:npm|pnpm|yarn|bun)\s+(?:install|i|add)\s[^\n`]*?(@prism3\/[\w-]+)|\binstall(?:s|ing)?\s+(?:the\s+)?(?:package\s+)?`(@prism3\/[\w-]+)`(?!\s+tarball)/gi)]
    .map((m) => ({ file, kind: 'package install', detail: `installs ${m[1] ?? m[2]} by name; it isn't on a registry, so give the tarball steps in packages/tokens/README.md` })),
  ...[...text.matchAll(/\bnpm pack -w ([\w@/.-]+)/g)].filter((m) => !packages.has(m[1]))
    .map((m) => ({ file, kind: 'package install', detail: `packs ${m[1]}, which no workspace package is named` })),
];
{
  const packages = new Set(['packages', 'apps'].flatMap((d) => readdirSync(join(repo, d)).map((n) => join(repo, d, n, 'package.json')).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')).name as string)));
  // Self-check, both directions, before the real skills.
  const bad = ['Install `@prism3/tokens` first.', 'install\n   `@prism3/tokens`', 'run npm install --save @prism3/tokens', 'npm pack -w @prism3/none'];
  const good = 'Install the\n   `@prism3/tokens` tarball: `npm pack -w @prism3/tokens`, then `npm install ./prism3-tokens-<version>.tgz`. Import `@prism3/tokens`.';
  if (!packages.has('@prism3/tokens') || bad.some((t) => packageInstallFindings(t, 'self-check', packages).length !== 1) || packageInstallFindings(good, 'self-check', packages).length) {
    console.error('\n❌ the package-install check is broken: its own samples no longer read as expected');
    process.exit(1);
  }
  for (const d of dirs) findings.push(...packageInstallFindings(wholeSkill(d), `skills/${d}`, packages));
}

// ---- 9. RETIRED SKILL NAMES (#3412) --------------------------------------------------------------
// A renamed skill leaves its old name in every README, doc, test and served URI that pointed at it, and none
// of checks 1-8 reads those: they read the skills. So this one reads every file git knows about (tracked, plus
// untracked files that are not ignored) and fails on each line that names a retired skill, unless the line also
// names the skill that replaced it. That line is a redirect ("`new` was named `old` until #N"), which is the one
// place the old name belongs. The dated history (the progress log, the changelog and their pending entries, the
// superpowers working notes) keeps the name the skill had on that date, and is not read. So does a version's release
// record (`docs/public/releases/<x.y.z>.md` and `.json`): a fold writes it once, carrying each folded change note
// verbatim, the same text the changelog holds, and `lint-release-notes.ts` re-derives it from git, so it cannot be
// edited to the new name. The release index (`index.md`, `index.json`) is not a dated record, and is still read.
//
// Independence (docs/34): the old and new names are literals in this register, never read from `skills/`; the
// subject is the repo's text. The skill directories are checked against the register too: the old one must be
// gone and the new one present, so a rename that was reverted, or never made, fails here by name.
//
// It reads paths too: a file named after the retired skill (`docs/<old>-eval.md`) fails by its path, whatever it
// says. A path has no redirect form, so naming the new skill beside it doesn't help; and the boundary is looser
// than the line scan's, because a file name runs the old name into a suffix with a hyphen.
//
// WHAT IT CANNOT SEE: a nickname. "The consume skill" in a comment is not the skill's name, and passes.
type RetiredSkill = { old: string; now: string; issue: string };
const RETIRED_SKILLS: RetiredSkill[] = [{ old: 'prism3-consume', now: 'prism3-build-ui', issue: '#3412' }];
const HISTORY = [/^docs\/00-progress\.md$/, /^docs\/progress\//, /^packages\/engine\/CHANGELOG\.md$/, /^packages\/engine\/changes\//, /^docs\/superpowers\//, /^docs\/public\/releases\/\d+\.\d+\.\d+\.(?:md|json)$/];
const nameRe = (name: string): RegExp => new RegExp(`(?<![A-Za-z0-9_-])${name.replace(/[-]/g, '\\-')}(?![A-Za-z0-9_-])`);
const pathRe = (name: string): RegExp => new RegExp(`(?<![A-Za-z0-9])${name.replace(/[-]/g, '\\-')}(?![A-Za-z0-9])`);
export const retiredNameFindings = (files: [string, string][], retired: RetiredSkill[], skills: string[]): Finding[] => {
  ran.retiredName++;
  const out: Finding[] = [];
  for (const r of retired) {
    if (skills.includes(r.old)) out.push({ file: `skills/${r.old}/`, kind: 'retired skill name', detail: `${r.issue} renamed \`${r.old}\` to \`${r.now}\`, and skills/${r.old}/ is still here` });
    if (!skills.includes(r.now)) out.push({ file: `skills/${r.now}/`, kind: 'retired skill name', detail: `${r.issue} renamed \`${r.old}\` to \`${r.now}\`, and there is no skills/${r.now}/` });
    const oldRe = nameRe(r.old), nowRe = nameRe(r.now), oldPathRe = pathRe(r.old);
    for (const [rel, text] of files) {
      if (HISTORY.some((h) => h.test(rel))) continue;
      if (oldPathRe.test(rel)) out.push({ file: rel, kind: 'retired skill name', detail: `the path names \`${r.old}\`, which ${r.issue} renamed to \`${r.now}\`. Rename the file` });
      if (!oldRe.test(text)) continue;
      text.split('\n').forEach((line, i) => {
        if (oldRe.test(line) && !nowRe.test(line)) out.push({ file: `${rel}:${i + 1}`, kind: 'retired skill name', detail: `names \`${r.old}\`, which ${r.issue} renamed to \`${r.now}\`. Rename it, or name \`${r.now}\` on the same line if this is a redirect` });
      });
    }
  }
  return out;
};
let retiredSelfRuns = 0, retiredFilesRead = 0;
{
  // Self-check through the shipping function, both directions. The sample names are built from the register,
  // so no literal old name sits in this file outside the register line.
  const R = RETIRED_SKILLS[0];
  const live = [R.now];
  const checks: [string, Finding[], number][] = [
    ['a stale line', retiredNameFindings([['README.md', `Read the ${R.old} skill.`]], [R], live), 1],
    ['a redirect line', retiredNameFindings([['README.md', `\`${R.now}\` was \`${R.old}\` until ${R.issue}.`]], [R], live), 0],
    ['a history file', retiredNameFindings([['docs/progress/archive/x.md', `Read the ${R.old} skill.`]], [R], live), 0],
    ['a longer name', retiredNameFindings([['README.md', `Read ${R.old}-eval.`]], [R], live), 0],
    ['two stale lines in one file', retiredNameFindings([['a.ts', `${R.old}\nok\nskills/${R.old}/SKILL.md`]], [R], live), 2],
    ['the old skill still present', retiredNameFindings([], [R], [R.old, R.now]), 1],
    ['the new skill missing', retiredNameFindings([], [R], []), 1],
    ['a file named after it', retiredNameFindings([[`docs/${R.old}-eval.md`, 'ok']], [R], live), 1],
    ['a history file named after it', retiredNameFindings([[`docs/progress/archive/${R.old}.md`, 'ok']], [R], live), 0],
    ['a release record', retiredNameFindings([['docs/public/releases/0.238.0.md', `Read the ${R.old} skill.`]], [R], live), 0],
    ['the release index', retiredNameFindings([['docs/public/releases/index.md', `Read the ${R.old} skill.`]], [R], live), 1],
  ];
  retiredSelfRuns = checks.length;
  const broken = checks.filter(([, f, n]) => f.length !== n);
  if (broken.length) {
    console.error(`\n❌ the retired-name check is broken: ${broken.map(([w, f, n]) => `${w} gave ${f.length} finding(s), expected ${n}`).join('; ')}`);
    process.exit(1);
  }
  let listed: string[];
  try {
    listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);
  } catch (e) {
    console.error(`\n❌ the retired-name check cannot list the repo's files (git ls-files failed: ${(e as Error).message}); it would read nothing.`);
    process.exit(1);
  }
  const files: [string, string][] = [];
  for (const rel of [...new Set(listed)]) {
    const abs = join(repo, rel);
    let st; try { st = lstatSync(abs); } catch { continue; } // deleted in the working tree
    if (!st.isFile()) continue;
    const text = readFileSync(abs, 'utf8');
    files.push([rel, text.includes('\0') ? '' : text]); // a binary file is read by its path alone
  }
  retiredFilesRead = files.length;
  // Each surface the rename has to reach is read, by name: a scan that lost one would pass over it.
  const MUST_READ = ['README.md', 'CLAUDE.md', 'CONTRIBUTING.md', 'docs/public/llms.txt', 'docs/public/ecosystem/ecosystem.json', 'tools/figma-bridge/server.ts', 'apps/plugin/src/agent-reads.ts', 'packages/engine/test.ts', 'skills/prism3-theme/SKILL.md'];
  const read = new Set(files.map(([f]) => f));
  for (const m of MUST_READ) if (!read.has(m)) findings.push({ file: m, kind: 'retired skill name', detail: 'a surface the rename must reach was not read; the scan lost it' });
  findings.push(...retiredNameFindings(files, RETIRED_SKILLS, dirs));
}

console.log(`Skills gate — ${dirs.length} skill(s) scanned (${dirs.join(', ')}).`);
// A scan that goes dark reports success forever. Zero skills means the layout moved, not that the
// skills are clean.
if (dirs.length === 0) {
  console.error('\n❌ no skills found under skills/ — the layout moved, or the scan is pointed at nothing.');
  process.exit(1);
}

// ---- 11. ROUTING (#5226) ---------------------------------------------------------------------------------------------
// The skills' scopes overlap, and an agent picks one by its front matter: `description`, plus `when_to_use` where a
// skill has one. `skill-routing.json` (beside this file) lists prompts, the skill each should start, the words in the
// prompt that should route it there, and the skills it must not start. This check holds the front matter to that list
// without calling a model: each term is in its own prompt, in the right skill's routing text, and in no wrong skill's.
//
// A `Not for …` sentence points away from a skill (`prism3-rebind` names the brand-authoring and code-building cases
// there), so it is cut from that skill's routing text before matching: a term a skill names only to send it elsewhere
// is not that skill's.
//
// Independence (docs/34): the cases are authored by hand in their own file; the subject is the front matter. The terms
// cannot be lifted from a description to make a case pass, because each must also be in its prompt, words a person
// types. Every skill under `skills/` must be the right answer for two cases and a wrong one for two, so a skill added
// without cases fails rather than passing over nothing.
//
// WHAT IT CANNOT SEE: how a model actually weighs the descriptions. Words present and absent is a proxy for routing,
// not routing; a live harness (a model picking a skill per prompt) is a measurement, and would live in `tools/`.
type RoutingCase = { prompt: string; terms: string[]; not: string[] };
const ROUTING_MIN = 2;
/** Folded to what a person types: one space, lower case, and no code-span backticks ("the `motion` field"). */
const flat = (s: string): string => s.replace(/`/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** Does folded `text` say `term` as words: starting at a word boundary, so "flow" is not found inside "workflow" (#5235 review)?
 *  No boundary is required after it, so a plural still counts ("anchor" in "anchors"). */
export const says = (text: string, term: string): boolean => new RegExp(`(?:^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text);
/** A skill's routing text: its `description` and `when_to_use` values, folded, with each `Not for …` sentence cut. */
export const routingText = (md: string): string => {
  const front = md.split(/^---\s*$/m)[1] ?? '';
  const lines = front.split('\n');
  const values: string[] = [];
  for (const key of ['description', 'when_to_use']) {
    const at = lines.findIndex((l) => l.startsWith(`${key}:`));
    if (at < 0) continue;
    const head = lines[at].slice(key.length + 1).trim();
    if (/^[>|][-+]?$/.test(head)) {
      const body: string[] = [];
      for (const l of lines.slice(at + 1)) { if (!/^\s+\S/.test(l)) break; body.push(l.trim()); }
      values.push(body.join(' '));
    } else values.push(head.replace(/^(["'])(.*)\1$/, '$2'));
  }
  return flat(flat(values.join(' ')).replace(/\bnot for\b[^.]*(?:\.|$)/g, ' '));
};
export const routingFindings = (cases: Record<string, RoutingCase[]>, texts: Record<string, string>): Finding[] => {
  ran.routing++;
  const out: Finding[] = [];
  const file = 'packages/engine/skill-routing.json';
  const wrongFor: Record<string, number> = {};
  for (const [skill, list] of Object.entries(cases)) {
    if (!(skill in texts)) { out.push({ file, kind: 'routing', detail: `cases name \`${skill}\`, which is not a skill under skills/` }); continue; }
    for (const c of list) {
      for (const w of c.not) {
        wrongFor[w] = (wrongFor[w] ?? 0) + 1;
        if (!(w in texts)) out.push({ file, kind: 'routing', detail: `"${c.prompt}": \`not\` names \`${w}\`, which is not a skill under skills/` });
        if (w === skill) out.push({ file, kind: 'routing', detail: `"${c.prompt}": \`${skill}\` is both the right skill and a wrong one` });
      }
      if (!c.terms.length) out.push({ file, kind: 'routing', detail: `"${c.prompt}": no terms, so nothing routes it` });
      for (const t of c.terms) {
        const term = flat(t);
        if (!flat(c.prompt).includes(term)) out.push({ file, kind: 'routing', detail: `"${c.prompt}": the term "${t}" is not in the prompt; a term is words a person types` });
        if (!says(texts[skill], term)) out.push({ file: `skills/${skill}/SKILL.md`, kind: 'routing', detail: `"${c.prompt}" should start \`${skill}\`, but its description and when_to_use never say "${t}"` });
        for (const w of c.not) if (w in texts && says(texts[w], term)) out.push({ file: `skills/${w}/SKILL.md`, kind: 'routing', detail: `"${c.prompt}" should start \`${skill}\`, not \`${w}\`, but \`${w}\`'s description or when_to_use says "${t}"` });
      }
    }
  }
  for (const skill of Object.keys(texts)) {
    const right = cases[skill]?.length ?? 0;
    if (right < ROUTING_MIN) out.push({ file, kind: 'routing', detail: `\`${skill}\` is the right skill for ${right} case(s), below ${ROUTING_MIN}: list prompts that should start it` });
    if ((wrongFor[skill] ?? 0) < ROUTING_MIN) out.push({ file, kind: 'routing', detail: `\`${skill}\` is a wrong skill for ${wrongFor[skill] ?? 0} case(s), below ${ROUTING_MIN}: list prompts that should not start it, under the skill they should` });
  }
  return out;
};
let routingSelfRuns = 0;
{
  // Self-check through the shipping functions, on planted skills: a passing pair, then one defect each. The planted
  // wrong skill says "spring" only in a `Not for …` sentence, which must not count as its own.
  const md = (d: string, w?: string) => `---\nname: x\ndescription: >-\n  ${d}\n${w ? `when_to_use: >-\n  ${w}\n` : ''}---\n# body says spring\n`;
  const texts = {
    a: routingText(md('Decide how things move: a spring, an easing.', 'When adding an animation.')),
    // `b` is one quoted line, as `prism3-bridge` writes it, with a folded `when_to_use` after it.
    b: routingText('---\nname: y\ndescription: "Build UI from tokens."\nwhen_to_use: >-\n  When writing code. Not for a spring\n  or an animation (use a).\n---\nspring\n'),
  };
  const good: Record<string, RoutingCase[]> = {
    a: [{ prompt: 'Add a spring.', terms: ['spring'], not: ['b'] }, { prompt: 'Add an animation.', terms: ['animation'], not: ['b'] }],
    b: [{ prompt: 'Write code.', terms: ['code'], not: ['a'] }, { prompt: 'Build UI.', terms: ['build ui'], not: ['a'] }],
  };
  const edit = (f: (c: Record<string, RoutingCase[]>) => void) => { const c = JSON.parse(JSON.stringify(good)); f(c); return c; };
  const checks: [string, Finding[], number][] = [
    ['a clean pair (and a Not-for sentence cut)', routingFindings(good, texts), 0],
    // #5235 review: a term found only inside a longer word is not said. Right skill: a finding. Wrong skill: none.
    ['a term only inside a longer word of the right skill', routingFindings(edit((c) => { c.a[0].prompt = 'Add a flow.'; c.a[0].terms = ['flow']; }), { ...texts, a: `${texts.a} a workflow.` }), 1],
    ['a term only inside a longer word of a wrong skill', routingFindings(edit((c) => { c.a[0].prompt = 'Add a flow.'; c.a[0].terms = ['flow']; }), { a: `${texts.a} a flow.`, b: `${texts.b} a workflow.` }), 0],
    ['a term missing from the right skill', routingFindings(edit((c) => { c.a[0].prompt = 'Add a tween.'; c.a[0].terms = ['tween']; }), texts), 1],
    ['a term in the wrong skill', routingFindings(good, { ...texts, b: texts.b + ' a spring' }), 1],
    ['a term not in its prompt', routingFindings(edit((c) => { c.a[0].prompt = 'Make it bounce.'; }), texts), 1],
    ['a case with no terms', routingFindings(edit((c) => { c.a[0].terms = []; }), texts), 1],
    // Dropping one of `a`'s cases drops `b`'s wrong count with it: two findings, each true.
    ['a skill with too few cases', routingFindings(edit((c) => { c.a.pop(); }), texts), 2],
    ['a skill never a wrong answer', routingFindings(edit((c) => { c.b.forEach((x: RoutingCase) => { x.not = []; }); }), texts), 1],
    ['a skill with no cases at all', routingFindings(good, { ...texts, c: 'anything' }), 2],
    ['an unknown skill named', routingFindings(edit((c) => { c.a[0].not = ['b', 'zz']; }), texts), 1],
    // Listed as its own wrong skill, `a` also says the case's term: two findings, each true.
    ['the right skill listed as wrong', routingFindings(edit((c) => { c.a[0].not = ['b', 'a']; }), texts), 2],
  ];
  routingSelfRuns = checks.length;
  // `routingText` itself: a quoted one-line description is read without its quotes, a folded one is joined, and the
  // body (which says "spring" too) is never read.
  if (texts.b !== 'build ui from tokens. when writing code.' || texts.a.includes('body')) checks.push(['routingText', [{ file: '', kind: '', detail: `read ${JSON.stringify(texts.b)}` }], 0]);
  const broken = checks.filter(([, f, n]) => f.length !== n);
  if (broken.length) {
    console.error(`\n❌ the routing check is broken: ${broken.map(([w, f, n]) => `${w} gave ${f.length} finding(s), expected ${n}`).join('; ')}`);
    process.exit(1);
  }
  const cases = (JSON.parse(readFileSync(join(here, 'skill-routing.json'), 'utf8')) as { cases: Record<string, RoutingCase[]> }).cases;
  const real = Object.fromEntries(dirs.map((d) => [d, routingText(readFileSync(join(skillsDir, d, 'SKILL.md'), 'utf8'))]));
  for (const [d, t] of Object.entries(real)) if (t.length < 40) findings.push({ file: `skills/${d}/SKILL.md`, kind: 'routing', detail: `the front matter's description reads as ${t.length} character(s); the routing check reads nothing there` });
  findings.push(...routingFindings(cases, real));
}

// ---- WIRING FLOOR: did the scans the self-check validated actually run on the real skills? --------
// The self-check proves each scan WORKS. Nothing above proves anything still CALLS it. Deleting
// either call in `scanSkill` leaves every assertion passing — the self-check invokes the functions
// directly — and the gate prints "clean" over skills it never opened. That is #511's finding one
// layer along: there the self-check validated a copy instead of the shipping function; here it
// validates the shipping function while the shipping PATH no longer reaches it. **Proving a scan
// works and proving it runs are different claims, and only the second one is what CI buys.**
//
// Both expectations are derived from the skill files themselves rather than hard-coded, so adding a
// skill does not need a number updated here — the floor tracks the corpus.
const optedIn = dirs.filter((d) => /^documents:\s*brandInput\s*$/m.test(readFileSync(join(skillsDir, d, 'SKILL.md'), 'utf8')));
const wiring: string[] = [];
// Every shipped file, entries and packs (#4442), counted by listing the folders, not by what the scan reported.
const skillFiles = dirs.reduce((n, d) => n + 1 + packsOf(d).length, 0);
if (ran.text - before.text !== skillFiles) {
  wiring.push(`the reference scan ran ${ran.text - before.text}× over ${skillFiles} skill file(s) in ${dirs.length} skill(s) — it is no longer called for every skill and every pack`);
}
if (ran.packs - before.packs !== dirs.length) {
  wiring.push(`the pack check ran ${ran.packs - before.packs}× over ${dirs.length} skill(s) — it is no longer called for every skill (#4442)`);
}
if (ran.cap - before.cap !== dirs.length) {
  wiring.push(`the entry-cap check ran ${ran.cap - before.cap}× over ${dirs.length} skill(s) — it is no longer called for every skill (#5164)`);
}
for (const s of NOT_SPLIT) if (!dirs.includes(s)) findings.push({ file: 'packages/engine/lint-skills.ts', kind: 'stale admission', detail: `NOT_SPLIT admits \`${s}\`, which is not a skill under skills/. Remove it` });
// PLACEMENT FLOOR (#1725 review). The self-check proves `placedIn` can read a placement; nothing above proves
// the REAL skills still carry any. Reformat the build-component gate table (indent its rows, un-backtick a
// first cell) and every placed name falls through to the unplaced rule and passes wherever the name is
// unique. A literal, not derived: counted by hand off the skills when this was written (the gate table's 27,
// plus three prose "`X` in `file`" placements, plus `STATES`, placed by this review). Raise it when a skill
// places more; a drop fails here by name.
const PLACED_FLOOR = 31;
if (ran.placed - before.placed < PLACED_FLOOR) {
  wiring.push(`only ${ran.placed - before.placed} quoted identifier(s) in the real skills carry a placement, below the floor of ${PLACED_FLOOR}. A table row or an "\`X\` in \`file\`" sentence stopped reading as one, so its names fell back to the unplaced rule`);
}
// SIDECAR FLOOR (#5573). A literal, counted by hand off prism3-build-ui when this was written: the eight fields its layer
// list names, the block name and five `icons.*` paths in `controls.md`, and two quoted `consume` sentences. Then four more in `rules.md` and `map-raw-values.md`, beside plain `.ai.json` (#6170). A key respelled
// in a form no scan reads, or a paragraph that stops naming the file, drops the count and fails here.
const SIDECAR_FLOOR = 20;
if (ran.sidecar - before.sidecar < SIDECAR_FLOOR) {
  wiring.push(`only ${ran.sidecar - before.sidecar} sidecar key(s) in the real skills are read, below the floor of ${SIDECAR_FLOOR} (#5573). A skill respelled one so that no scan reads it, or the scan stopped running`);
}
// COMMAND FLOOR (#5972). A literal, counted by hand off prism3-rebind's two command tables when this was written: 5 reads and 7
// writes. A table whose heading changes stops being read, and fails here.
const COMMAND_FLOOR = 12;
if (ran.command - before.command < COMMAND_FLOOR) {
  wiring.push(`only ${ran.command - before.command} agent command(s) are read from the real skills' \`Command\` tables, below the floor of ${COMMAND_FLOOR} (#5972)`);
}
// The enum-row scan reads table rows inside the coverage scan; a theme skill with no row read means the row
// shape stopped matching, and every row would then pass by never being looked at.
if (optedIn.length && enumRowsRead === 0) {
  wiring.push(`the enum-row check read no table row in ${optedIn.join(', ')} — the row pattern no longer matches the lever table`);
}
if (ran.discovery - before.discovery !== dirs.length) {
  wiring.push(`the discovery check ran ${ran.discovery - before.discovery}× over ${dirs.length} skill(s) — it is no longer called for every skill`);
}
const classifying = dirs.filter((d) => CLASSIFIES.test(readFileSync(join(skillsDir, d, 'SKILL.md'), 'utf8').split(/^---\s*$/m)[1] ?? ''));
if (ran.leverKind - before.leverKind !== classifying.length || !classifying.includes('prism3-build-component')) {
  wiring.push(`the lever-kind check ran ${ran.leverKind - before.leverKind}× for ${classifying.length} skill(s) declaring \`classifies: levers\` (${classifying.join(', ') || 'none'}); prism3-build-component must declare it (#2959)`);
}
// STATED DEFAULTS (#3385): called once per opted-in skill, and the real rows still read as stating defaults. A
// literal, counted by hand off prism3-theme when this was written: 19 rows mark one. Raise it when a row gains
// one; a rephrased mark that no longer reads drops the count and fails here by name.
const DEFAULTS_FLOOR = 19;
if (ran.leverDefault - before.leverDefault !== optedIn.length || defaultsRead < DEFAULTS_FLOOR) {
  wiring.push(`the stated-defaults check ran ${ran.leverDefault - before.leverDefault}× for ${optedIn.length} skill(s) declaring \`documents: brandInput\` and read ${defaultsRead} stated default(s), below the floor of ${DEFAULTS_FLOOR} — a row's default mark no longer reads`);
}
if (ran.coverage - before.coverage !== optedIn.length) {
  wiring.push(`the coverage scan engaged ${ran.coverage - before.coverage}× but ${optedIn.length} skill(s) declare \`documents: brandInput\` (${optedIn.join(', ') || 'none'})`);
}
// Check 8 runs its self-check samples and then every declared rule; a count short of both means the real
// rules stopped being checked while the samples still pass.
if (ran.ownerRule - before.ownerRule !== ownerSelfRuns + OWNER_RULES.length + RULE_PHRASES.length) {
  wiring.push(`the owner-rule check ran ${ran.ownerRule - before.ownerRule}× for ${ownerSelfRuns} self-check sample(s), ${OWNER_RULES.length} owner rule(s) and ${RULE_PHRASES.length} rule phrase(s) (#5226) — the real rules are no longer checked`);
}
// Check 14 runs once, over the one skill that keeps its rules as entries.
if (ran.rules - before.rules !== 1) {
  wiring.push(`the settled-rule check ran ${ran.rules - before.rules}× over the real skills, expected once, for ${RULES_SKILL} (#4443)`);
}
// Check 11 runs its self-check samples and then the real cases once.
if (ran.routing - before.routing !== routingSelfRuns + 1) {
  wiring.push(`the routing check ran ${ran.routing - before.routing}× for ${routingSelfRuns} self-check sample(s) and the real cases — the real cases are no longer checked (#5226)`);
}
// Check 9 runs its self-check samples and then the real repo once; a short count means the real repo was not read.
if (ran.retiredName - before.retiredName !== retiredSelfRuns + 1 || retiredFilesRead < 500) {
  wiring.push(`the retired-name check ran ${ran.retiredName - before.retiredName}× for ${retiredSelfRuns} self-check sample(s) and the repo, over ${retiredFilesRead} file(s) (floor 500) — the repo is no longer read`);
}
if (wiring.length) {
  console.error('\n❌ the skills gate is no longer wired to the skills it scanned:\n');
  for (const w of wiring) console.error(`    ${w}`);
  console.error('\n  A self-check proves a scan works; it cannot prove anything still calls it.');
  process.exit(1);
}
if (findings.length) {
  console.error(`\n❌ ${findings.length} stale claim(s) in shipped skills:\n`);
  for (const f of findings) console.error(`  ${f.file}\n    [${f.kind}] ${f.detail}`);
  console.error('\n  A skill describing a stale API is worse than no skill — an agent trusts it.');
  process.exit(1);
}
console.log(`  ✓ ${ran.sidecar - before.sidecar} name(s) of a \`<brand>.ai.json\` key read, each one the engine writes (#5573)`);
console.log('  ✓ clean — every name a skill quotes resolves, every documented surface is covered, and every skill is linked from `.claude/skills/`.');
