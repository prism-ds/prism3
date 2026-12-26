/**
 * FIGMA-DESCRIPTION GATE (#1623 sign-off) — every description the engine writes into a Figma file is in
 * the plugin register: short, plain, and naming only things a designer can find.
 *
 *   npx tsx packages/engine/lint-figma-descriptions.ts
 *
 * ── WHAT THE OWNER DECIDED, AND WHAT THIS HOLDS ─────────────────────────────────────────────────
 *
 * The #1623 audit found 22% of Figma descriptions over the plugin register's length, all 72 control
 * variables at 201–339 characters, dotted DTCG paths and backticks in the Variables panel, all-caps
 * emphasis, and issue numbers. The owner chose "about 90 characters for Figma descriptions; the full
 * detail stays in the DTCG description and the `.ai.json`". `figma-description.ts` builds that register
 * from structured data. This gate is the rule held against the OUTPUT, so a template that grows, a new
 * token family, or a builder bypassed at a call site fails here by name. Each rule:
 *
 *   LENGTH     ≤ CEILING characters. See THE CEILING below.
 *   EMPTY      a description is present — an empty one is a variable with no explanation at all.
 *   BACKTICK   no backticks: Figma renders them literally (FG/F-12).
 *   DOTTED     no dotted token path (`background.secondary`). Figma names use slashes, and a dotted path
 *              cannot be pasted into the variables search (FG/F-12).
 *   ALL-CAPS   no all-caps emphasis words (`PAGE`, `CLAMPED`) — acronyms of standards excepted (FG/F-12).
 *   ISSUE-REF  no `#NNNN` issue reference — internal bookkeeping, not designer text (FG/F-8).
 *   PRISM2     no "Prism 2" / "Prism2": the predecessor is an input, not an authority (owner direction).
 *
 * ── COMPONENT DESCRIPTIONS (#4886) ──────────────────────────────────────────────────────────────
 *
 * A component set's Figma description is three lines: the def's `summary`, then `Use when: <ai.whenToUse>` and
 * `Avoid when: <ai.avoidWhen>`, whole, backticks dropped. The owner chose the full form and lifted #1623's ~90-character
 * rule for component descriptions (2026-12-03), so LENGTH holds the SUMMARY LINE only, in its register as it stood: an
 * items-slot host's trailing size note (#2829, owner decision Q438 A) is its own sentence and is not measured. The
 * guidance lines take whatever length the def's text has. Every other rule above holds the whole description. And three more:
 *
 *   SUMMARY    line 1 is the def's `summary`, as authored, plus the sizing note on an items-slot host.
 *   USE-WHEN   line 2 is labeled `Use when:` and the rest equals the def's `ai.whenToUse`, backticks dropped.
 *   AVOID-WHEN line 3 is labeled `Avoid when:` and the rest equals the def's `ai.avoidWhen`, backticks dropped.
 *   (a fourth line, or a missing one, is a LINES failure.)
 *
 * THE SUBJECT is `componentDescription` (`figma-description.ts`, exported from `@prism3/engine/components`), the function each plugin writer calls (the
 * build, Update file, the MCP paste). THE ORACLE is this gate's own reading of each def's fields, split and compared
 * line by line — not a call to the composer, and not its label constants (docs/34 shape 2). Because both sides read
 * the same def object, two descriptions are also typed out here in full (Breadcrumbs, Badge: HAND-TYPED), so a
 * template that moved on both sides together, or a def text edit that slipped by, still fails by name.
 * REPRESENTATION: every registered def is read, and at least 70.
 *
 * And one rule on the DTCG side, where the same owner direction applies and the full prose lives:
 *
 *   DTCG-PRISM2    no DTCG `$description` (canonical, or any mode's) names Prism 2 or Prism2.
 *   DTCG-ISSUE-REF no DTCG `$description` carries a `#NNNN` issue reference.
 *
 * ── THE CEILING — DERIVED, NOT TYPED HERE ───────────────────────────────────────────────────────
 *
 * The target is read out of `docs/voice-standard.md` §4, the plugin register's Length cell ("~90 chars
 * for a `desc`"), so the gate and the standard cannot disagree without the gate failing on the parse.
 * The target is approximate by its own wording ("~", and the owner's "about 90"), so the hard ceiling
 * is the target plus TOLERANCE = 10: one short clause of slack — a ratio and its ground, or a mode
 * parenthetical — and no more. 100 for a 90 target. The number is NOT imported from the builder:
 * `figma-description.ts` never measures its own output against a limit (it composes, it does not
 * truncate), so there is no shared constant for the two to agree on by construction (docs/34 shape 2).
 * Over-target lines are REPORTED but do not fail — they are the "about" the owner allowed.
 *
 * ── WHAT IS READ ────────────────────────────────────────────────────────────────────────────────
 *
 *   COMMITTED — every `out/figma/<brand>/*.json` row: variables (`variables[]`) and styles (`styles[]`).
 *   BUILT     — every example brand WITHOUT a committed Figma emission is built in memory through the
 *               same `figmaArtifacts` shell the committed files come from, because the plugin can still
 *               apply it and a designer would read its descriptions. None since #1119 committed harbor's.
 *   DTCG      — every `out/<brand>.tokens.json`, `.base.tokens.json` and `.<mode>.overlay.tokens.json`.
 *
 * REPRESENTATION: the run fails unless it read every brand `schema/payload-manifest.json` names (#4545), every example brand (committed or
 * built: `schema/example-brands.json` is the list, not the out/ directory), and every collection
 * KIND below in every committed brand, so a directory that silently stopped emitting a kind is a failure
 * rather than a smaller clean sweep.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { figmaArtifacts } from './emit-figma';
import { brandTheme, BrandInput } from './theme';
import { componentDefs } from './components/index';
import { componentDescription } from './figma-description';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'out');
const FIGMA = join(OUT, 'figma');

// ── the ceiling, from the voice standard ─────────────────────────────────────────────────────────
const TOLERANCE = 10;
const standard = readFileSync(join(here, '../../docs/voice-standard.md'), 'utf8');
const targetMatch = /~(\d+) chars for a `desc`/.exec(standard);
if (!targetMatch) {
  console.error('✗ lint-figma-descriptions: docs/voice-standard.md no longer states the plugin register length as "~N chars for a `desc`" — the ceiling cannot be derived. Update this parse together with the standard.');
  process.exit(1);
}
const TARGET = Number(targetMatch[1]);
const CEILING = TARGET + TOLERANCE;

// ── the rules ────────────────────────────────────────────────────────────────────────────────────
/** Acronyms of standards and units a description may spell in capitals. Everything else in capitals is emphasis. */
const ACRONYMS = new Set(['WCAG', 'AAA', 'CSS', 'RGB', 'HSL', 'OKLCH', 'URL', 'PIN', 'ARIA']);
const PRISM2 = /prism\s*2/i;
const ISSUE_REF = /#\d+/;
type Rule = { name: string; test: (d: string) => string | undefined };
const FIGMA_RULES: Rule[] = [
  { name: 'EMPTY', test: (d) => (d.trim() === '' ? 'no description' : undefined) },
  { name: 'LENGTH', test: (d) => (d.length > CEILING ? `${d.length} characters, over the ${CEILING} ceiling (~${TARGET} target)` : undefined) },
  { name: 'BACKTICK', test: (d) => (d.includes('`') ? 'a backtick, which Figma renders literally' : undefined) },
  { name: 'DOTTED', test: (d) => { const m = /\b[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*\b/.exec(d); return m ? `the dotted path '${m[0]}' — name it with slashes or in plain words` : undefined; } },
  { name: 'ALL-CAPS', test: (d) => { const w = (d.match(/\b[A-Z]{3,}\b/g) ?? []).filter((x) => !ACRONYMS.has(x)); return w.length ? `all-caps ${w.join(', ')}` : undefined; } },
  { name: 'ISSUE-REF', test: (d) => (ISSUE_REF.test(d) ? `an issue reference (${ISSUE_REF.exec(d)![0]})` : undefined) },
  { name: 'PRISM2', test: (d) => (PRISM2.test(d) ? 'names Prism 2' : undefined) },
];

const failures: string[] = [];
const overTarget: string[] = [];
let checked = 0;
const checkFigma = (where: string, description: unknown): void => {
  checked++;
  const d = typeof description === 'string' ? description : '';
  for (const r of FIGMA_RULES) {
    const why = r.test(d);
    if (why) failures.push(`${r.name}  ${where} — ${why}\n      "${d}"`);
  }
  if (d.length > TARGET && d.length <= CEILING) overTarget.push(where);
};

/** Every described row in one emitted Figma file, variables and styles alike. */
const rowsOf = (file: any): Array<{ name: string; description: unknown }> =>
  [...(Array.isArray(file.variables) ? file.variables : []), ...(Array.isArray(file.styles) ? file.styles : [])];

/** The KIND of a Figma file — its name with the mode suffix dropped (`color.dark.json` → `color`). */
const kindOf = (file: string): string => file.replace(/\.json$/, '').split('.')[0];
const KINDS = ['color', 'core', 'control', 'focus', 'space', 'radius', 'size', 'icon', 'border-width', 'opacity', 'blur', 'text-spacing', 'layout', 'type-sets', 'text-styles', 'shadow-styles', 'grid-styles'];

// ── COMMITTED ────────────────────────────────────────────────────────────────────────────────────
const committed = existsSync(FIGMA) ? readdirSync(FIGMA).filter((b) => existsSync(join(FIGMA, b, 'color.light.json'))) : [];
const represented: string[] = [];
for (const brand of committed) {
  const seen = new Set<string>();
  for (const f of readdirSync(join(FIGMA, brand)).filter((x) => x.endsWith('.json'))) {
    const rows = rowsOf(JSON.parse(readFileSync(join(FIGMA, brand, f), 'utf8')));
    if (rows.length) seen.add(kindOf(f));
    for (const r of rows) checkFigma(`figma/${brand}/${f} ${r.name}`, r.description);
  }
  const missing = KINDS.filter((k) => !seen.has(k));
  if (missing.length) failures.push(`REPRESENTATION  figma/${brand} — no described rows of kind ${missing.join(', ')}`);
  represented.push(brand);
}

// ── BUILT (example brands with no committed emission) ──────────────────────────────────────────
const examples = JSON.parse(readFileSync(join(here, 'schema/example-brands.json'), 'utf8')) as Record<string, unknown>;
const built: string[] = [];
for (const [id, input] of Object.entries(examples)) {
  if (committed.includes(id)) continue;
  for (const a of figmaArtifacts(brandTheme(input as BrandInput)).artifacts) {
    if (!a.path.endsWith('.json')) continue;
    for (const r of rowsOf(JSON.parse(a.content))) checkFigma(`figma/${id} (built) ${a.path} ${r.name}`, r.description);
  }
  built.push(id);
}

// ── COMPONENT DESCRIPTIONS (#4886) ───────────────────────────────────────────────────────────────
/** The two descriptions typed out in full (owner-approved text, #4886, 2026-12-03). */
const HAND_TYPED: Record<string, string> = {
  breadcrumbs: [
    "The path to the current page as links, with the current page last and not a link. Size applies to the items you haven't edited. After editing an item, select the items and set their size.",
    'Use when: A page three or more levels deep in a stable hierarchy (a catalog, documentation, settings), where people need to see where they are and climb back up.',
    "Avoid when: The site is one or two levels deep (use a single Link back), the path is the visitor's history (use the browser's Back or a Link), the choice is between peers at one level (use Tabs), or the steps are a required sequence (use Steps).",
  ].join('\n'),
  badge: [
    'A static status label, count or dot. Nothing to click; color is not meant to be the only signal.',
    'Use when: A short state or attribute shown next to what it describes (status), an actionable number over an icon button or tab (count), or presence or unread state over an avatar or nav item (dot). Inline style: a quieter status in a list or table row or a card\'s details, where a filled label would draw too much attention. Count and dot come only in bold, so set emphasis to bold first, then type.',
    'Avoid when: The user can click, toggle or remove it (use Tag), the message is feedback about an action (use Toast or Banner), or the color would be the only signal.',
  ].join('\n'),
};
const noTicks = (s: string): string => s.split('`').join('');
const SUMMARY_RULES = FIGMA_RULES.filter((r) => r.name === 'EMPTY' || r.name === 'LENGTH');
/** The items-size note an items-slot host's line 1 ends with (Q438 A), after the def's summary and in Figma only (#4204), in its two
 *  wordings, typed here. Which defs carry it is `lint-component-docs.ts`'s to hold. */
const ITEMS_SIZE_NOTE = / (?:Size applies|Size and orientation apply) to the items you haven't edited\. After editing an item, select the items and set their size(?: and orientation)?\.$/;
const WHOLE_RULES = FIGMA_RULES.filter((r) => r.name !== 'LENGTH');
let componentsChecked = 0;
for (const def of componentDefs) {
  componentsChecked++;
  const where = `component ${def.id}`;
  const d = componentDescription(def);
  for (const r of WHOLE_RULES) { const why = r.test(d); if (why) failures.push(`${r.name}  ${where} — ${why}\n      "${d}"`); }
  const lines = d.split('\n');
  if (lines.length !== 3) failures.push(`LINES  ${where} — ${lines.length} line(s), not 3 (the summary, Use when, Avoid when)\n      "${d}"`);
  const [summary = '', use = '', avoid = ''] = lines;
  for (const r of SUMMARY_RULES) { const why = r.test(summary.replace(ITEMS_SIZE_NOTE, '')); if (why) failures.push(`${r.name}  ${where} (summary line) — ${why}\n      "${summary}"`); }
  if (summary.replace(ITEMS_SIZE_NOTE, '') !== def.summary) failures.push(`SUMMARY  ${where} — line 1 is not the def's summary\n      got  "${summary}"\n      want "${def.summary}"`);
  const guided: Array<[string, string, string, string]> = [['USE-WHEN', 'Use when: ', use, def.ai.whenToUse], ['AVOID-WHEN', 'Avoid when: ', avoid, def.ai.avoidWhen]];
  for (const [rule, label, line, field] of guided) {
    if (!line.startsWith(label)) failures.push(`${rule}  ${where} — the line is not labeled "${label.trim()}"\n      "${line}"`);
    else if (line.slice(label.length) !== noTicks(field)) failures.push(`${rule}  ${where} — the line is not the def's ${rule === 'USE-WHEN' ? 'ai.whenToUse' : 'ai.avoidWhen'}\n      got  "${line.slice(label.length)}"\n      want "${noTicks(field)}"`);
  }
  if (def.id in HAND_TYPED && d !== HAND_TYPED[def.id]) failures.push(`HAND-TYPED  ${where} — the description is not the owner-approved text typed in this gate\n      got  "${d}"\n      want "${HAND_TYPED[def.id]}"`);
}
for (const id of Object.keys(HAND_TYPED)) if (!componentDefs.some((x) => x.id === id)) failures.push(`HAND-TYPED  no registered def '${id}' — the typed expectation reads nothing`);
if (componentsChecked < 70) failures.push(`REPRESENTATION  expected ≥70 component descriptions, read ${componentsChecked}`);

// ── DTCG ─────────────────────────────────────────────────────────────────────────────────────────
let dtcgChecked = 0;
const dtcgFiles = readdirSync(OUT).filter((f) => /\.tokens\.json$/.test(f));
const walk = (node: any, path: string[], file: string): void => {
  if (!node || typeof node !== 'object') return;
  if ('$value' in node) {
    const texts: Array<[string, unknown]> = [['', node.$description]];
    for (const [m, e] of Object.entries(node.$extensions?.prism3?.modes ?? {})) if ((e as any)?.description) texts.push([` [${m}]`, (e as any).description]);
    for (const [tag, t] of texts) {
      if (typeof t !== 'string') continue;
      dtcgChecked++;
      if (PRISM2.test(t)) failures.push(`DTCG-PRISM2  ${file} ${path.join('.')}${tag} — names Prism 2\n      "${t}"`);
      if (ISSUE_REF.test(t)) failures.push(`DTCG-ISSUE-REF  ${file} ${path.join('.')}${tag} — ${ISSUE_REF.exec(t)![0]}\n      "${t}"`);
    }
    return;
  }
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k], file);
};
for (const f of dtcgFiles) walk(JSON.parse(readFileSync(join(OUT, f), 'utf8')), [], f);

// ── representation ───────────────────────────────────────────────────────────────────────────────
// #4545: each committed brand by name, from the authored payload manifest, so one that drops out of `out/figma/` is named.
const promised = (JSON.parse(readFileSync(join(here, 'schema/payload-manifest.json'), 'utf8')) as { brands: string[] }).brands;
const missing = promised.filter((b) => !represented.includes(b));
if (promised.length < 5 || missing.length) failures.push(`REPRESENTATION  committed Figma brand(s) not read: ${missing.join(', ') || `the manifest names only ${promised.length}`} (read ${represented.join(', ') || 'none'})`);
// #1119: every brand the plugin can apply is read, committed or built. Once harbor's emission was committed the built
// set went empty, so a floor on it would fail on the fix; the list of example brands is the independent side.
const unread = Object.keys(examples).filter((id) => !represented.includes(id) && !built.includes(id));
if (unread.length) failures.push(`REPRESENTATION  example brand(s) read neither committed nor built: ${unread.join(', ')}`);
if (dtcgFiles.length < 16 || dtcgChecked < 5000) failures.push(`REPRESENTATION  expected ≥16 DTCG files and ≥5000 descriptions, read ${dtcgFiles.length} files / ${dtcgChecked} descriptions`);

if (failures.length) {
  console.error(`✗ lint-figma-descriptions: ${failures.length} failure(s) — ${checked} Figma descriptions, ${dtcgChecked} DTCG descriptions checked (ceiling ${CEILING}, from the ~${TARGET}-character plugin register in docs/voice-standard.md):`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  if (failures.length > 40) console.error(`  … and ${failures.length - 40} more`);
  process.exit(1);
}
console.log(`✓ lint-figma-descriptions: all ${checked} Figma descriptions are within ${CEILING} characters (~${TARGET} target; ${overTarget.length} between the two) with no backtick, dotted path, all-caps emphasis, issue reference or Prism 2 — ${represented.length} committed brands (${represented.join(', ')}) + ${built.length} built (${built.join(', ')}); all ${componentsChecked} component descriptions are the summary, then Use when / Avoid when from the def (2 hand-typed); and none of ${dtcgChecked} DTCG descriptions names Prism 2 or an issue`);
