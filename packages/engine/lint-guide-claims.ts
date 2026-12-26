/**
 * Prism3 engine — THE DESIGNER GUIDES STILL DESCRIBE THE APP (#3264, owner decision 3 A).
 *
 *   npx tsx packages/engine/lint-guide-claims.ts
 *   npx tsx packages/engine/lint-guide-claims.ts --stamp   # fingerprint each range-only citation that has none
 *   npx tsx packages/engine/lint-guide-claims.ts --convert # rewrite each line-number citation as a marker (#4455)
 *
 * `docs/public/guides/*.md` are hand-written: a designer reads them to find a control and learn what it does. They
 * went stale once already, silently: drafted on 2026-10-16 (#2656), they still sent readers to the Figma menu, the top
 * bar's Apply Theme and the Prune dialog two weeks after IA v2 removed all three, and nothing failed. The guides are the
 * SUBJECT here and the code is the ORACLE: every arm reads its expected value from the app source or the engine, never
 * from a guide, so a stale guide cannot agree with itself (`docs/34` shape 1).
 *
 * ── THE ARMS, each named in its failure lines ──────────────────────────────────────────────────────
 *
 *   LABEL     Every **bold** span in a guide is a UI label, and each one is a string in the app source: a string
 *             literal (or an HTML text node) in `apps/studio/src`, `apps/plugin/src` or `apps/tokenpress/src`. Comments
 *             do not count, so renaming a label's literal fails here even while a comment still says the old words.
 *             A label matches a literal whole, not as a substring of a longer one, so **Theme** is not satisfied by
 *             "Theme applied". A label with no placeholder must equal a plain literal exactly; no template can
 *             satisfy it. An italic part of a label is a placeholder (**Delete *N* items**): it matches a template
 *             literal's `${…}`, the template must have exactly as many `${…}` as the label has placeholders, its
 *             static chunks keep their spaces (so `${a} and ${b}` needs " and ", not "and" inside a word), and it must
 *             carry LABEL_MIN_STATIC letters of its own so a bare `${x}` cannot match everything. A bold span that ends
 *             in a period or a colon is a lead sentence, not a label, and is skipped. HTML counts its text nodes and the
 *             attributes a reader sees (`aria-label`, `title`, `placeholder`, `alt`), never a class or an id.
 *             LIMIT: a label is checked for existing SOMEWHERE in the three trees, so a label drawn in several places
 *             (**Set up file** is in five files) does not fail when one copy is renamed; CITE is the backstop there.
 *   MARKER (#4455)  A citation names its lines by their text, never by number: `<!-- src: path@"start" -->` for the
 *             line (or lines) a needle spans, `<!-- src: path@"start".."end" -->` for a block. Each needle is a JSON
 *             string of the file's text, so `\n` spans lines and `\u007c` writes a `|` a table row would split on. The
 *             start needle must occur exactly once in the file; the block runs from the line it starts on to the line
 *             where the end needle's first occurrence at or after it ends. A needle gone from the file, one the file
 *             holds twice, or an end with no match fails by name, and so does a citation by line number.
 *             WHY. Line numbers moved whenever a PR inserted a line above the cited code, so every PR that touched a
 *             cited file re-numbered the guides, and any two such PRs conflicted on the same guide lines: 31 of 42
 *             queued PRs went dirty after one merge wave (#4455), and a refresh that kept the wrong side passed while
 *             the stale range still overlapped a quote (#4310, #4414) or quoted nothing unfingerprinted (#4427). A
 *             marker does not move when unrelated lines do, so neither the edit nor the conflict happens, and a stale
 *             range cannot arise from a shift. INDEPENDENCE is unchanged (`docs/34`): the needle is written into the
 *             guide by someone who read the code, and the gate finds it in the file as it is now. `--convert` writes a
 *             marker for each line-number citation, resolves it again and keeps it only if it names the same lines,
 *             and keeps the fingerprint it had, so a converted citation is checked against what was stamped. LIMIT:
 *             a marker proves its text is still in the file once, not that the code around it means the same; that
 *             is what the anchors and the fingerprint below hold.
 *   CITE      Every citation resolves: the path is a file git tracks and its MARKER names lines in it. Then
 *             the cited lines must still hold what the claim quotes: the claim is the text before the citation on its
 *             line (or, for a citation on a line of its own, the block above it, stepping over one blank line, so a
 *             citation set under a table after a blank line claims the table: #3457), its
 *             ANCHORS are its "quoted strings", `code spans` and **bold labels**, and at least one anchor must appear
 *             in the cited lines, read with their comments removed (in TS/JS, HTML and CSS), so a comment that keeps
 *             the old words cannot hold a claim for code that changed. A quoted string is an example the app composes,
 *             so a number or `…` in it is a placeholder, and it may fill a cited template's holes with sample values.
 *             A claim that quotes nothing is checked by FINGERPRINT instead (below), and the summary line says how
 *             many were.
 *   FINGERPRINT (#3417)  A citation whose claim quotes nothing has no anchor to look for, so before this arm it was
 *             checked for range only: a PR that inserted lines above it left it pointing at other code, and the gate
 *             stayed green while the line number still existed (eleven such on one PR's head). So each one carries
 *             the fingerprint of the block it cites, `<!-- src: path@"…".."…"#1a2b3c4d -->`: the first 8 hex digits
 *             of the SHA-256 of the cited lines as the file holds them, joined by `\n`. The gate hashes the cited
 *             lines and fails by name when they differ: since #4455 the marker finds the block wherever it moved, so a
 *             mismatch means the block itself changed. A range-only citation with no fingerprint fails. A quoting citation may carry one too, and
 *             it is checked the same way.
 *             WHY IT IS INDEPENDENT (`docs/34`). The fingerprint is written into the guide once, when someone reads
 *             the cited block and stamps it. The gate compares it with the file as it is now. Neither is derived from
 *             the other at check time, and the marker is not the oracle: an edit inside the block changes the hash. `--stamp` writes a fingerprint only where a citation has none and NEVER rewrites one,
 *             because a gate allowed to rewrite what it reads has no memory: when the cited code changes, read the block,
 *             then delete the old fingerprint and stamp again.
 *             LIMIT: a fingerprint proves the cited lines have not changed since they were stamped, not that they
 *             were the right lines then. That judgment is review's, as the migration's content audit was (#3417).
 *   ORDER (#3519)  A claim that lists two or more **bold labels** joined only by commas and "and" (a page's sections,
 *             a dialog's tabs) says what order the code holds them in, and CITE alone cannot see a reorder: every
 *             anchor is still in the range, and a quoting claim carries no fingerprint (#3517 swapped two sections
 *             and the guide's row kept the old order, green). So each label of the list is placed where the cited
 *             lines hold it as a string of its own (`'Grid'`, `>Grid<`), and each must sit after the one before it.
 *             The order is read from the cited code, never from the guide. A list whose last join is "or" names
 *             alternatives and is not checked, whatever its length: the whole run is dropped, not just its last label. LIMIT: a label the lines do not hold as a whole string is not placed, so a list
 *             is held only as far as its labels are placed; the summary line counts the lists with two or more.
 *   SELF-CHECK  Each gap MARKER, CITE, FINGERPRINT and ORDER once had is planted in a small in-memory tree and run
 *             through the function the guides run through: a citation by line number, a marker gone from its file, one
 *             its file holds twice, an end marker with no match (#4455), a src comment in neither citation form (#4584), a table's citation after a blank line whose
 *             cited lines hold none of its quotes (#3457), a range-only citation whose block a PR changed after it was
 *             stamped (#3417), and a bold list whose cited lines hold every label in another order (#3519). Each must
 *             fail by name, and a CONTROL with the same shapes cited correctly must pass, so a gate that fails
 *             everything cannot satisfy them. The control's fingerprinted block has had lines inserted above it since
 *             it was stamped, so a marker that moved with unrelated lines would fail there. A second clean fixture cites
             a block whose end marker also closes a block above it, so an end searched from the top of the file, not
             from the start marker, fails its fingerprint (#4584). (#3456, a citation one
 *             line past a file's end, retired with line numbers: a marker names lines the file has.)
 *   LLMS      `docs/public/llms.txt` links every page the docs index links and every reference file, and each of its own
 *             links under docs/public is a file (#4537).
 *   COUNT     Every "<n> component sets" in a guide equals `componentDefs.length`, read from the engine here. The
 *             number is computed, not typed (#4517, owner decision 2026-12-09, option B): `emit-guide-counts.ts`, a
 *             `regen.ts` step, writes it into each guide `GUIDE_ARTIFACTS` names. A typed number had to be raised by
 *             every PR that added a def, and two open PRs that raised it alike merged cleanly to a number neither had
 *             checked, the #4260 failure (60 to 61 on both sides; 62 was true). So a guide that states the count and
 *             is not in `GUIDE_ARTIFACTS` fails by name, since regen would never correct it, and a floor ("more than
 *             <n> component sets") fails by name, since the owner chose the exact number. This arm never imports the
 *             writer: a def added without a regen, or a hand-edited number, fails here whatever regen would write.
 *             Its detector is WIDER than the writer's (#5201): a count in any wording ("73 Figma component sets",
 *             "component sets: 73", "73 component definitions") is read, and fails by name unless it is the writer's
 *             "<n> component sets", since regen would leave any other wording stale. Every public guide git tracks
 *             must have been read by this arm. At least one guide makes the claim, so the arm cannot pass by having
 *             nothing to check, and a SELF-CHECK plants each wording, a floor and an approximation, each of which
 *             must fail by name, and the right count and a usage ("one component set"), which must pass.
 *   DRAWER (#5980)  A guide names the Updates drawer as it is drawn. The Queue became cards with checkboxes (#5880) and
 *             five guides kept the drawer before it, green, because the old names were still strings in `UPDATE_COPY`.
 *             Two halves. RETIRED: names the drawer drew once, each beside what it draws now, authored here from the
 *             issue and never read from the app, so neither a string left behind nor the run receipt, which still groups
 *             by three of them, can vouch for one; bold or plain, one in a guide fails. UNREAD: an `UPDATE_COPY` string
 *             nothing in the source trees reads is drawn nowhere, so it does not satisfy LABEL. A SELF-CHECK runs each
 *             retired name, and the drawer's present words, through the same function.
 *   COMMANDS (#3555 G11)  The agent-link guide's "What an agent can do" table has a row for every command in
 *             `AGENT_COMMANDS`, read as text from `apps/plugin/src/agent-protocol.ts`. CITE checks the rows that exist;
 *             this checks the ones that are missing (`panels-clean` shipped with none). `scan-facts` ships in every build
 *             outside that list, so its row is asked for by its own name (#5980).
 *   AREA (#3669, owner Q203 A)  A guide, or a string the app draws, names a rail area as the rail draws it. Q-UI9 A
 *             renamed the Documentation area "Docs" on the rail, and running prose kept sending readers to
 *             "Documentation": LABEL holds only **bold** spans, and a fingerprint holds a block, not the word in it. The
 *             ORACLE is `RAIL_AREAS` as written in `apps/studio/src/shell/pages.ts`, read as text: each area's drawn `name`,
 *             and its `id` spelled as a word ("Documentation" for `documentation`). The id is internal and outlives a
 *             rename, so where it differs from the name it is the name the rail no longer draws, and that word,
 *             capitalized and whole, fails in a guide's prose (comments, code spans and link targets removed) and in
 *             any string literal of the three source trees. LIMIT: it knows a retired name only through the id, so a
 *             rename that also renames the id leaves the old word unguarded; and a lowercase "documentation" (the
 *             common noun) is not an area name and is not read.
 *   TABS (#4848, #4831)  Every tab and sub-page the Theme area draws has a row in theme-a-brand.md's "Set the levers"
 *             table, and every row names one; and each list `apps/studio/README.md` marks `<!-- tabs: row -->` names the
 *             whole row in order (sub-pages too, where it gives them), each it marks `<!-- tabs: some -->` only pages the
 *             row draws. LABEL and CITE check the rows that exist, so a missing row (Color › Contrast) and a README
 *             list in plain prose ("Shape, Depth & motion") passed both. The ORACLE is `DOMAINS` in
 *             `apps/studio/src/shell/pages.ts`, read as text, less what `THEME_TABS` filters out; the guide and the
 *             README are hand-written, so neither is derived from it. LIMIT: an unmarked README list is not read, and
 *             the floor of three marked lists is the only thing that notices a marker dropped.
 *   SCOPE     Represented, not counted (`docs/34` shape 13): every guide `index.md` lists is read, every guide carries
 *             at least one citation, and each of the three source trees yielded string literals. A moved guides
 *             folder or source tree fails here instead of passing with nothing read (`docs/34` shape 9).
 *
 * WHY THE SCANNER IS ITS OWN. The labels are read with a small tokenizer below rather than by importing the copy
 * objects (`UPDATE_COPY` and the rest): an import would only find labels someone had already put in a copy object,
 * and the guides quote labels from wherever they are drawn. It is deliberately not shared with any other gate.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components';
import { GUIDE_ARTIFACTS } from './regen';

const TAG = 'lint-guide-claims';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GUIDES = 'docs/public/guides';
const SOURCE_TREES = ['apps/studio/src', 'apps/plugin/src', 'apps/tokenpress/src'] as const;
const LABEL_MIN_STATIC = 3;

const fails: string[] = [];
const fail = (arm: string, msg: string): void => { fails.push(`${arm}: ${msg}`); };

/** Curly apostrophes and quotes read as straight ones, and runs of space as one, on both sides. A leading `↳ ` is
 *  dropped: the guides write a page as Figma shows it, and the code adds the prefix when it names the page
 *  (`file-taxonomy.ts`), so the page's own name is what the source holds. */
const norm = (s: string): string => s.replace(/^↳ /, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

// ── THE SOURCE'S STRINGS ────────────────────────────────────────────────────────────────────────────

/** One string the source holds: its static chunks (one for a plain literal; a template's parts around each `${…}`),
 *  the file and the line it starts on. */
type Lit = { readonly chunks: readonly string[]; readonly file: string; readonly line: number };

/** `${n === 1 ? '' : 's'}`, and the same with `!== 1` and the branches swapped: a plural suffix. Group 3 is the plural. */
const PLURAL_HOLE = /^\s*[\w.$()[\]]+\s*(?:===\s*1\s*\?\s*(['"])\1\s*:|!==\s*1\s*\?)\s*(['"])(s|es)\2(?:\s*:\s*(['"])\4)?\s*$/;

/** The string literals of a TS/JS file, comments skipped. Template literals keep their static chunks; a nested
 *  template inside `${…}` is read as a literal of its own. Regex literals are skipped where a regex can start. */
const scanScript = (src: string, file: string, out: Lit[], comments?: [number, number][]): void => {
  let i = 0;
  let line = 1;
  const n = src.length;
  let prev = ''; // the last significant character, to tell a regex from a division
  const adv = (k = 1): void => { for (let j = 0; j < k && i < n; j++) { if (src[i] === '\n') line++; i++; } };
  const quoted = (q: string): string => {
    let s = '';
    adv();
    while (i < n && src[i] !== q) {
      if (src[i] === '\\') { s += src[i + 1] === 'n' ? '\n' : src[i + 1] ?? ''; adv(2); continue; }
      if (src[i] === '\n') break; // an unterminated string ends at the line, as the parser would refuse it
      s += src[i]; adv();
    }
    adv();
    return s;
  };
  const template = (): void => {
    const at = line;
    const chunks: string[] = [];
    let cur = '';
    adv();
    while (i < n && src[i] !== '`') {
      if (src[i] === '\\') { cur += src[i + 1] ?? ''; adv(2); continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        adv(2);
        const from = i;
        code(1);
        // A plural suffix (`item${n === 1 ? '' : 's'}`) is static text, read in its plural form as the guides write
        // it: it is no value hole, so it neither splits a chunk nor counts against a label's placeholders.
        const plural = PLURAL_HOLE.exec(src.slice(from, i - 1));
        if (plural) { cur += plural[3]; continue; }
        chunks.push(cur); cur = '';
        continue;
      }
      cur += src[i]; adv();
    }
    adv();
    chunks.push(cur);
    out.push({ chunks, file, line: at });
  };
  /** Code until the brace depth returns to zero, inside a template's `${…}` (`depth` 1); the top level (`depth` 0)
   *  reads to the end of the file. */
  const code = (depth: number): void => {
    const nested = depth > 0;
    while (i < n) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { const at = i; while (i < n && src[i] !== '\n') adv(); comments?.push([at, i]); continue; }
      if (c === '/' && src[i + 1] === '*') { const at = i; adv(2); while (i < n && !(src[i] === '*' && src[i + 1] === '/')) adv(); adv(2); comments?.push([at, i]); continue; }
      if (c === "'" || c === '"') { const at = line; out.push({ chunks: [quoted(c)], file, line: at }); prev = 'a'; continue; }
      if (c === '`') { template(); prev = 'a'; continue; }
      if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev))) {
        adv();
        let cls = false;
        while (i < n && src[i] !== '\n' && (cls || src[i] !== '/')) { if (src[i] === '\\') adv(); else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; adv(); }
        adv();
        while (i < n && /[a-z]/i.test(src[i])) adv();
        prev = 'a';
        continue;
      }
      if (c === '{') depth++;
      if (c === '}') { depth--; if (depth === 0 && nested) { adv(); return; } }
      if (!/\s/.test(c)) prev = c;
      adv();
    }
  };
  code(0);
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', rarr: '→', larr: '←', darr: '↓', uarr: '↑' };
const decode = (s: string): string => s.replace(/&(#\d+|[a-z]+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m));

/** The attributes whose values a reader sees or hears. A class, an id or a data attribute is not a label (N1). */
const LABEL_ATTRS = /\s(?:aria-label|title|placeholder|alt)="([^"]+)"/g;

/** An HTML file's text nodes and the values of LABEL_ATTRS; its inline scripts are read as scripts. */
const scanHtml = (src: string, file: string, out: Lit[]): void => {
  const lineAt = (k: number): number => src.slice(0, k).split('\n').length;
  const scripts: [number, number][] = [];
  for (const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    const start = (m.index ?? 0) + m[0].indexOf('>') + 1;
    scripts.push([start, start + m[1].length]);
    const lits: Lit[] = [];
    scanScript(m[1], file, lits);
    const base = lineAt(start) - 1;
    for (const l of lits) out.push({ ...l, line: l.line + base });
  }
  const inScript = (k: number): boolean => scripts.some(([a, b]) => k >= a && k < b);
  for (const m of src.matchAll(/>([^<>]+)</g)) {
    const k = (m.index ?? 0) + 1;
    if (!inScript(k) && m[1].trim()) out.push({ chunks: [decode(m[1])], file, line: lineAt(k) });
  }
  for (const m of src.matchAll(LABEL_ATTRS)) if (!inScript(m.index ?? 0)) out.push({ chunks: [decode(m[1])], file, line: lineAt(m.index ?? 0) });
};

const walk = (dir: string): string[] => readdirSync(dir).flatMap((e) => {
  const p = join(dir, e);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const lits: Lit[] = [];
const sources: string[] = [];
const perTree = new Map<string, number>();
for (const tree of SOURCE_TREES) {
  const abs = join(ROOT, tree);
  let files: string[] = [];
  try { files = walk(abs).filter((f) => /\.(ts|tsx|js|mjs|html)$/.test(f)); } catch { /* reported by SCOPE below */ }
  const before = lits.length;
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const rel = relative(ROOT, f);
    sources.push(src);
    if (f.endsWith('.html')) scanHtml(src, rel, lits); else scanScript(src, rel, lits);
  }
  perTree.set(tree, lits.length - before);
}
for (const tree of SOURCE_TREES) if (!perTree.get(tree)) fail('SCOPE', `${tree} yielded no string literals: was it moved? The label arm reads it.`);

// DRAWER, UNREAD (#5980) — the Updates drawer's strings that no source file reads. They are drawn nowhere, so their
// literals leave the pool LABEL matches. Keys are read as text at the object's top level, and a read as `UPDATE_COPY.<key>`,
// the only way the trees read one.
const COPY_FILE = 'apps/studio/src/state/update-file.ts';
const copyLines = readFileSync(join(ROOT, COPY_FILE), 'utf8').split('\n');
const copyFrom = copyLines.findIndex((l) => l.startsWith('export const UPDATE_COPY = {'));
const copyTo = copyLines.findIndex((l, k) => k > copyFrom && l.startsWith('}'));
const copyReads = new Set(sources.flatMap((s) => [...s.matchAll(/\bUPDATE_COPY\.(\w+)/g)].map((m) => m[1])));
const copyKeys = copyFrom < 0 ? [] : copyLines.slice(copyFrom + 1, copyTo).flatMap((l, k) => { const m = /^  (\w+):/.exec(l); return m ? [{ key: m[1], line: copyFrom + 2 + k }] : []; });
if (copyKeys.length < 50) fail('DRAWER', `read ${copyKeys.length} UPDATE_COPY strings from ${COPY_FILE}, so this arm checked almost nothing`);
const unread = copyKeys.filter((c) => !copyReads.has(c.key));
const unreadLines = unread.map((c) => [c.line, (copyKeys.find((d) => d.line > c.line)?.line ?? copyTo + 1) - 1] as const);
const unreadLits = new Set(lits.filter((l) => l.file === COPY_FILE && unreadLines.some(([a, b]) => l.line >= a && l.line <= b)));
if (unreadLits.size) lits.splice(0, lits.length, ...lits.filter((l) => !unreadLits.has(l)));

// ── MATCHING A LABEL ────────────────────────────────────────────────────────────────────────────────

/** A label's parts: fixed text and placeholders (an italic part, `<…>`, or a bare N). */
const PLACEHOLDER = /\*[^*]+\*|<[^>]+>|\bN\b/g;
/** The fixed text between placeholders, with the punctuation that joins it to them trimmed (`Update file, <n> to add`
 *  reads as "Update file" and "to add"). */
const fixedParts = (label: string): string[] => norm(label).split(PLACEHOLDER).map((s) => s.replace(/^[\s,;:·—]+|[\s,;:·—]+$/g, '')).filter(Boolean);
const placeholders = (label: string): number => label.match(PLACEHOLDER)?.length ?? 0;
const hasPlaceholder = (label: string): boolean => placeholders(label) > 0;
const sample = (label: string): string => norm(label.replace(PLACEHOLDER, '7'));
const reEsc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const templateRe = new Map<Lit, RegExp | null>();
const labelRe = new Map<Lit, RegExp | null>();
/** A static chunk as `norm` reads text, but untrimmed: the spaces around a `${…}` are part of what it says. */
const normChunk = (s: string): string => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
/** A template literal as a pattern: its static chunks in order, anything between them. Only the template's own ends
 *  are trimmed, as `norm` trims a plain literal. Null when the static text is too thin to mean anything. For a LABEL (`word`), a `${…}` holds one word at most (#4027):
 *  as any text it took in words the app never draws, so **Remove *N* usage items** passed on `Remove ${n} items`. */
const patternOf = (l: Lit, word = false): RegExp | null => {
  const seen = word ? labelRe : templateRe;
  if (seen.has(l)) return seen.get(l)!;
  const letters = l.chunks.join('').replace(/[^a-z]/gi, '').length;
  const chunks = l.chunks.map(normChunk);
  chunks[0] = chunks[0].replace(/^\s+/, '').replace(/^↳ /, '');
  chunks[chunks.length - 1] = chunks[chunks.length - 1].replace(/\s+$/, '');
  const re = l.chunks.length < 2 || letters < LABEL_MIN_STATIC ? null : new RegExp(`^${chunks.map(reEsc).join(word ? '(\\S*)' : '(.*?)')}$`, 's');
  seen.set(l, re);
  return re;
};
const plainOf = (l: Lit): string | null => (l.chunks.length === 1 ? norm(l.chunks[0]) : null);

const exact = new Set<string>();
for (const l of lits) { const p = plainOf(l); if (p) exact.add(p); }

/** Whether `label` is a string the given literals hold, whole. A label with no placeholder is a plain literal or
 *  nothing (B1 on #3270: a template's fallback let **Brand settings** pass on `${a} and ${b}`). One with placeholders
 *  matches only a template with the same number of `${…}`. */
const labelIn = (label: string, pool: readonly Lit[], plain: ReadonlySet<string> | null): boolean => {
  const want = norm(label);
  const holes = placeholders(label);
  if (!holes) return plain ? plain.has(want) : pool.some((l) => plainOf(l) === want);
  const s = sample(label);
  return pool.some((l) => { if (l.chunks.length - 1 !== holes) return false; const re = patternOf(l, true); return re !== null && re.test(s); });
};

// ── THE GUIDES ──────────────────────────────────────────────────────────────────────────────────────

const guideDir = join(ROOT, GUIDES);
let guideFiles: string[] = [];
try { guideFiles = readdirSync(guideDir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort(); } catch { /* SCOPE below */ }
const index = guideFiles.includes('index.md') ? readFileSync(join(guideDir, 'index.md'), 'utf8') : '';
const listed = [...index.matchAll(/^\d+\.\s+\[[^\]]+\]\(([^)#]+\.md)/gm)].map((m) => m[1]);
if (!listed.length) fail('SCOPE', `${GUIDES}/index.md lists no guides: was the folder moved? Every guide it lists is read here.`);
for (const g of listed) if (!guideFiles.includes(g)) fail('SCOPE', `${GUIDES}/index.md lists ${g}, which is not in ${GUIDES}.`);

const tracked = new Set(spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').filter(Boolean));
if (!tracked.size) fail('SCOPE', 'git ls-files returned nothing, so no citation could be checked.');
/** A file's lines, as many as it has (#3456). `split('\n')` gives a file that ends in `\n` one empty element more
 *  than it has lines, and the range check read that as a line, so `provenance.ts:1-58` passed on a 57-line file. */
const linesIn = (src: string): string[] => {
  if (src === '') return [];
  const out = src.split('\n');
  if (src.endsWith('\n')) out.pop();
  return out;
};
/** Each span blanked, its newlines kept, so line numbers still line up. */
const blank = (src: string, spans: readonly [number, number][]): string => {
  let out = '';
  let at = 0;
  for (const [a, b] of [...spans].sort((x, y) => x[0] - y[0])) {
    if (a < at) continue;
    out += src.slice(at, a) + src.slice(a, b).replace(/[^\n]/g, ' ');
    at = b;
  }
  return out + src.slice(at);
};

/** Where CITE reads the cited files: the repo for the guides, or the in-memory tree of the SELF-CHECK fixtures. */
type Tree = { readonly tracked: (p: string) => boolean; readonly read: (p: string) => string };
type Reader = {
  readonly tracked: (p: string) => boolean;
  readonly read: (p: string) => string;
  readonly linesOf: (p: string) => string[];
  readonly codeLinesOf: (p: string) => string[];
  readonly litsOf: (p: string) => Lit[];
};
const readerOf = (tree: Tree): Reader => {
  const fileLines = new Map<string, string[]>();
  const linesOf = (p: string): string[] => {
    if (!fileLines.has(p)) fileLines.set(p, linesIn(tree.read(p)));
    return fileLines.get(p)!;
  };
  /** A file's lines with its comments removed, for CITE (S1 on #3270): a comment on a cited line that keeps the old
   *  words must not hold a claim. TS/JS through the same tokenizer the labels use, so `//` inside a string stays;
   *  HTML's `<!-- -->` and its inline scripts' comments; CSS's block comments. Any other file is read as it is. */
  const codeLines = new Map<string, string[]>();
  /** The literals of every cited file, read in the same pass, so a cited engine file (outside the three trees the
   *  labels read) still offers its templates to an anchor. */
  const citedLits = new Map<string, Lit[]>();
  const codeLinesOf = (p: string): string[] => {
    if (codeLines.has(p)) return codeLines.get(p)!;
    const src = tree.read(p);
    const spans: [number, number][] = [];
    const own: Lit[] = [];
    citedLits.set(p, own);
    if (/\.(ts|tsx|js|mjs|cjs)$/.test(p)) scanScript(src, p, own, spans);
    else if (/\.html?$/.test(p)) {
      scanHtml(src, p, own);
      for (const m of src.matchAll(/<!--[\s\S]*?-->/g)) spans.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
      for (const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
        const start = (m.index ?? 0) + m[0].indexOf('>') + 1;
        const inner: [number, number][] = [];
        scanScript(m[1], p, [], inner);
        for (const [a, b] of inner) spans.push([a + start, b + start]);
      }
    } else if (/\.css$/.test(p)) for (const m of src.matchAll(/\/\*[\s\S]*?\*\//g)) spans.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
    const lines = blank(src, spans).split('\n');
    codeLines.set(p, lines);
    return lines;
  };
  const litsOf = (p: string): Lit[] => { codeLinesOf(p); return citedLits.get(p) ?? []; };
  return { tracked: tree.tracked, read: tree.read, linesOf, codeLinesOf, litsOf };
};

/** Every `<!-- src: … -->` comment. What it holds is parsed by `parseCite`, so a malformed one fails by name instead
 *  of being skipped as no citation at all. */
const CITE = /<!--\s*src:\s*([\s\S]*?)\s*-->/g;
/** A needle: a JSON string, so a quote, a newline or a `|` (which would split a table row) can be written escaped. */
const NEEDLE = String.raw`"(?:[^"\\\n]|\\.)*"`;
/** A citation by marker (#4455): `path@"start"`, or `path@"start".."end"`, then an optional `#fingerprint`. */
const MARKER_CITE = new RegExp(String.raw`^([^\s:@"]+(?: [^\s:@"]+)*)@(${NEEDLE})(?:\.\.(${NEEDLE}))?(?:#([0-9a-f]{8}))?$`);
/** The retired form: a citation by line number, `path:12` or `path:12-30`, with an optional fingerprint. */
const LINE_CITE = /^([^\s:]+(?: [^\s:]+)*):(\d+)(?:-(\d+))?(?:#([0-9a-f]{8}))?$/;
/** FINGERPRINT: the first 8 hex digits of the SHA-256 of the cited lines, joined by `\n`, exactly as the file holds them. */
const fingerprint = (lines: readonly string[]): string => createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 8);
/** A needle written as the guides hold it: JSON, with `|` and the `>` of a `-->` escaped, so neither a table row nor
 *  the HTML comment around it can end early. */
const writeNeedle = (needle: string): string => JSON.stringify(needle).replace(/\|/g, '\\u007c').replace(/-->/g, '--\\u003e');
/** The 1-based line an offset of `src` sits on. */
const lineAtOffset = (src: string, k: number): number => { let n = 1; for (let i = 0; i < k; i++) if (src.charCodeAt(i) === 10) n++; return n; };
/** Every offset at which `needle` starts in `src`. */
const offsetsOf = (src: string, needle: string): number[] => { const out: number[] = []; for (let k = src.indexOf(needle); k >= 0; k = src.indexOf(needle, k + 1)) out.push(k); return out; };
/** MARKER (#4455): the lines a marker citation names. The start needle must occur exactly once in the file, and the
 *  cited block runs from the line it starts on to the line the end needle ends on, the end needle's first occurrence
 *  at or after the start (or, with no end needle, to the line the start needle ends on). Nothing here is a line
 *  number, so a PR that inserts lines above the block, or anywhere outside it, leaves the citation as it is. */
type Resolved = { readonly first: number; readonly end: number } | { readonly error: string };
const resolveMarker = (src: string, start: string, endNeedle: string | null): Resolved => {
  if (!start || endNeedle === '') return { error: 'has an empty needle' };
  const at = offsetsOf(src, start);
  if (!at.length) return { error: `has no ${JSON.stringify(start)}: the marker's text is gone from the file, so the cited code changed or moved` };
  if (at.length > 1) return { error: `finds ${JSON.stringify(start)} ${at.length} times (lines ${at.slice(0, 4).map((k) => lineAtOffset(src, k)).join(', ')}${at.length > 4 ? ', …' : ''}), so the marker no longer names one place. Lengthen it until it is unique` };
  const first = lineAtOffset(src, at[0]);
  if (endNeedle === null) return { first, end: lineAtOffset(src, at[0] + start.length - 1) };
  const e = src.indexOf(endNeedle, at[0]);
  if (e < 0) return { error: `has no ${JSON.stringify(endNeedle)} at or after its start (line ${first}), so the cited block has no end` };
  return { first, end: Math.max(first, lineAtOffset(src, e + endNeedle.length - 1)) };
};
/** `--convert`: a marker citation naming exactly lines a..b of `src`, or null when none can (a line that repeats
 *  everywhere, such as a lone `}`, with nothing unique between it and the block's end). Each needle is the shortest
 *  prefix of its line that ends between words, is at least NEEDLE_MIN characters long (or the whole line), and names
 *  the right line; a start line that is not unique on its own takes the lines after it, within the block; an end line
 *  that is not the first match takes the lines before it. The result is resolved again and must give back a..b. */
const NEEDLE_MIN = 20;
const markerFor = (src: string, a: number, b: number): { start: string; end: string | null } | null => {
  const lines = src.split('\n');
  if (a < 1 || b < a || b > linesIn(src).length) return null;
  const offset = (line: number): number => { let k = 0; for (let i = 0; i < line - 1; i++) k += lines[i].length + 1; return k; };
  const prefixes = (text: string): string[] => {
    const out: string[] = [];
    for (let n = Math.min(NEEDLE_MIN, text.length); n <= text.length; n++) if (n === text.length || !/\w/.test(text[n]) || !/\w/.test(text[n - 1])) out.push(text.slice(0, n));
    return out;
  };
  const lead = (line: number): number => offset(line) + (lines[line - 1].length - lines[line - 1].trimStart().length);
  let start: string | null = null;
  const from = lead(a);
  for (let last = a; last <= b && start === null; last++) {
    const text = src.slice(from, offset(last) + lines[last - 1].trimEnd().length);
    if (!text.trim()) continue;
    for (const p of last === a ? prefixes(text) : [text]) if (offsetsOf(src, p).length === 1) { start = p; break; }
  }
  if (start === null) return null;
  const check = (end: string | null): boolean => { const r = resolveMarker(src, start!, end); return 'first' in r && r.first === a && r.end === b; };
  if (check(null)) return { start, end: null };
  for (let k = b; k >= a; k--) {
    const text = src.slice(lead(k), offset(b) + lines[b - 1].trimEnd().length);
    if (!text.trim()) continue;
    for (const p of k === b ? prefixes(text) : [text]) if (check(p)) return { start, end: p };
  }
  return null;
};
const STAMP = process.argv.includes('--stamp');
/** `--stamp`'s edits, by guide: each citation's own text and the text it becomes. */
const stamps = new Map<string, { line: number; from: string; to: string }[]>();
/** `--convert` (#4455): each line-number citation rewritten as the marker citation that names the same lines. */
const CONVERT = process.argv.includes('--convert');
const converts = new Map<string, { line: number; from: string; to: string }[]>();
const BOLD = /\*\*((?:[^*\n]|\*(?!\*)[^*\n]+\*)+?)\*\*/g;
/** A claim's anchors: its quoted strings, code spans and bold labels. A quoted string is an example of a message the
 *  app composes at run time, so a number or an ellipsis in it stands for a value (`<n>`, a placeholder): "Built 3
 *  sets" is `Built ${…}`. A code span or a bold label keeps its digits as written. */
const anchorsOf = (claim: string): string[] => {
  const c = claim.replace(/<!--[\s\S]*?-->/g, ' ');
  const out: string[] = [];
  for (const m of c.matchAll(/"([^"\n]{2,})"|“([^”\n]{2,})”/g)) out.push((m[1] ?? m[2]).replace(/…|\b\d+\b/g, '<n>'));
  for (const m of c.matchAll(/`([^`\n]+)`/g)) out.push(m[1]);
  for (const m of c.matchAll(BOLD)) if (!/[.:]$/.test(m[1].trim())) out.push(m[1]);
  return out;
};
/** Whether the cited lines hold the anchor: every fixed part appears in their code, or a literal that starts in them
 *  matches it whole. Unlike a LABEL, a quoted example may fill a template's holes with sample values ("Stop after
 *  Button" is `Stop after ${what}`), so the hole count is not compared here; only templates in the cited lines are
 *  tried, and their static chunks keep their spaces. */
const anchorIn = (anchor: string, text: string, inRange: readonly Lit[]): boolean => {
  const parts = fixedParts(anchor);
  if (parts.length && parts.every((p) => text.includes(p))) return true;
  if (labelIn(anchor, inRange, null)) return true;
  const s = sample(anchor);
  return inRange.some((l) => { const re = patternOf(l); return re !== null && re.test(s); });
};

/** ORDER (#3519): the runs of two or more **bold labels** in a claim joined only by `, `, ` and ` or `, and `. A run
 *  like that reads as the code's order (a page's sections, a dialog's tabs), so it can go stale by a reorder alone,
 *  which every anchor surviving cannot see. A list whose last join is "or" (`, or `, ` or `) names alternatives, not an
 *  order, and is dropped whole, not just its last label (#3542 review: `build-components.md:18`'s statuses). */
const SEQ_SEP = /^(?:,\s*|,?\s+and\s+)$/;
const OR_SEP = /^,?\s+or\s+$/;
const sequencesOf = (claim: string): string[][] => {
  const c = claim.replace(/<!--[\s\S]*?-->/g, ' ');
  const out: string[][] = [];
  let run: string[] = [];
  let alt = false;  // the run's last join was "or"
  const flush = (): void => { if (run.length > 1 && !alt) out.push(run); run = []; alt = false; };
  let end = -1;
  for (const m of c.matchAll(BOLD)) {
    const label = m[1].trim();
    const at = m.index ?? 0;
    const sep = end >= 0 && !/[.:]$/.test(label) ? c.slice(end, at) : null;
    const or = sep !== null && OR_SEP.test(sep);
    if (!(or || (sep !== null && SEQ_SEP.test(sep)))) flush();
    else alt = or;
    if (!/[.:]$/.test(label)) run.push(label);
    end = at + m[0].length;
  }
  flush();
  return out;
};
/** Where the cited lines hold each label of a run as a string of its own (`'Grid'`, `>Grid<`), walked in the claim's
 *  order: each label must sit after the one before it. Returns the first pair found the other way round, or null. A
 *  label the lines do not hold as a whole string is not placed (whether every anchor is held is a different question
 *  from order), and neither is one with a placeholder. This reads the cited code, never the claim, for the order. */
const outOfOrder = (seq: readonly string[], text: string): { placed: number; wrong: [string, string] | null } => {
  let pos = -1;
  let placed = 0;
  let prev: string | null = null;
  for (const label of seq) {
    if (hasPlaceholder(label)) continue;
    const re = new RegExp(`(?<=['"\`>])${reEsc(norm(label))}(?=['"\`<])`, 'g');
    const at = [...text.matchAll(re)].map((m) => m.index ?? 0);
    if (!at.length) continue;
    const next = at.find((i) => i > pos);
    if (next === undefined) return { placed: placed + 1, wrong: [prev!, label] };
    pos = next;
    prev = label;
    placed++;
  }
  return { placed, wrong: null };
};

/** The claim of a citation on a line of its own: the block above it, up to a blank line or a heading. One blank line
 *  between them is stepped over (#3457): a citation set under a table after a blank line cites the table, and read
 *  without the step its claim was empty, so the table's quotes were never held to the cited lines. */
const blockAbove = (lines: readonly string[], k: number): string => {
  let j = k - 1;
  if (j >= 0 && !lines[j].trim()) j--;
  const block: string[] = [];
  for (; j >= 0 && lines[j].trim() && !lines[j].startsWith('#'); j--) block.unshift(lines[j]);
  return block.join('\n');
};

/** `found`: every `src` comment, resolved or not (SCOPE). `cites`: the ones that resolved to lines (the summary). */
type CiteStats = { found: number; cites: number; unanchored: number; fingerprinted: number; ordered: number };
type Fail = (arm: string, msg: string) => void;

/** CITE and FINGERPRINT for the citations on one line of a guide. The guides and the SELF-CHECK fixtures run
 *  through this one function, so a fixture tests the arm the guides are held by, not a copy of it. */
const citeLine = (rel: string, lines: readonly string[], k: number, r: Reader, stats: CiteStats, fail: Fail, stamp: boolean, convert = false): void => {
  const raw = lines[k];
  const at = `${rel}:${k + 1}`;
  let last = 0;
  let claim = '';
  for (const m of raw.matchAll(CITE)) {
    stats.found++;
    const [whole, body] = m;
    const seg = raw.slice(last, m.index).replace(/<!--[\s\S]*?-->/g, ' ');
    last = (m.index ?? 0) + whole.length;
    if (seg.trim()) claim = seg;
    if (!claim.trim()) claim = blockAbove(lines, k);
    const old = LINE_CITE.exec(body);
    if (old) {
      // #4455: a line number moves whenever a PR inserts a line above it, so every PR that touched a cited file had to
      // edit the guide, and every two such PRs conflicted on the same guide line.
      const [, p, a, b] = old;
      const conv = r.tracked(p) ? markerFor(r.read(p), Number(a), Number(b ?? a)) : null;
      if (convert && conv) {
        const to = `<!-- src: ${p}@${writeNeedle(conv.start)}${conv.end === null ? '' : `..${writeNeedle(conv.end)}`}${old[4] ? `#${old[4]}` : ''} -->`;
        if (!converts.has(rel)) converts.set(rel, []);
        converts.get(rel)!.push({ line: k, from: whole, to });
      } else fail('MARKER', `${at}: ${body} cites by line number, which moves whenever a PR inserts a line above it. Cite by marker, path@"text of the first line".."text of the last line"${conv ? '; lint-guide-claims.ts --convert writes it' : ''}.`);
      continue;
    }
    const mm = MARKER_CITE.exec(body);
    if (!mm) { fail('MARKER', `${at}: "${body}" is not a citation. Write path@"start".."end", or path@"start" for one line, then an optional #fingerprint.`); continue; }
    const [, path, startLit, endLit, hash] = mm;
    let start: string;
    let endNeedle: string | null;
    try { start = JSON.parse(startLit) as string; endNeedle = endLit === undefined ? null : JSON.parse(endLit) as string; } catch { fail('MARKER', `${at}: ${body} holds a needle that is not a JSON string.`); continue; }
    const cite = `${path}@${startLit}${endLit === undefined ? '' : `..${endLit}`}`;
    if (!r.tracked(path)) { fail('CITE', `${at}: ${path} is not a file git tracks.`); continue; }
    const where = resolveMarker(r.read(path), start, endNeedle);
    if ('error' in where) { fail('MARKER', `${at}: ${path} ${where.error}.`); continue; }
    const { first, end } = where;
    const src = r.linesOf(path);
    if (end > src.length) { fail('CITE', `${at}: ${cite} ends past the file (${src.length} lines).`); continue; }
    // #4584: counted here, once the citation has resolved, so "N citations resolve" cannot count one that failed.
    stats.cites++;
    const anchors = anchorsOf(claim);
    const range = `${cite} (lines ${first}${end > first ? `-${end}` : ''})`;
    if (hash) {
      stats.fingerprinted++;
      const now = fingerprint(src.slice(first - 1, end));
      if (now !== hash) {
        fail('FINGERPRINT', `${at}: ${range}#${hash} now hashes to #${now}, so the cited block changed since it was stamped. Read it, correct the claim if it no longer holds, then delete the fingerprint and run lint-guide-claims.ts --stamp.`);
      }
    }
    if (!anchors.length) {
      stats.unanchored++;
      if (!hash) {
        if (stamp) {
          const to = whole.replace(/\s*-->$/, `#${fingerprint(src.slice(first - 1, end))} -->`);
          if (!stamps.has(rel)) stamps.set(rel, []);
          stamps.get(rel)!.push({ line: k, from: whole, to });
        } else fail('FINGERPRINT', `${at}: ${range} quotes nothing, so only a fingerprint can tell when its code moves, and it has none. Read the cited lines, then run lint-guide-claims.ts --stamp.`);
      }
      continue;
    }
    const text = norm(r.codeLinesOf(path).slice(first - 1, end).join('\n'));
    const inRange = r.litsOf(path).filter((l) => l.line >= first && l.line <= end);
    if (!anchors.some((x) => anchorIn(x, text, inRange))) fail('CITE', `${at}: ${range} holds none of what the claim quotes (${anchors.map((x) => JSON.stringify(x)).join(', ')}). The code changed: cite the block that holds it now, or correct the claim.`);
    for (const seq of sequencesOf(claim)) {
      const { placed, wrong } = outOfOrder(seq, text);
      if (placed > 1) stats.ordered++;
      if (wrong) fail('ORDER', `${at}: ${range} lists ${seq.map((x) => `**${x}**`).join(', ')}, but the cited lines hold **${wrong[1]}** before **${wrong[0]}**. Write the list in the order the code holds it.`);
    }
  }
};

// ── SELF-CHECK: each gap MARKER, CITE, FINGERPRINT and ORDER once had, planted, and the failure that must name it ──
//
// Every fixture runs through `citeLine`, the function the guides run through, over a small in-memory tree. Each gap
// fixture is a case the gate once passed (or, for MARKER, a way a marker breaks); the CONTROL holds the shapes written correctly and must pass,
// so a gate that fails everything cannot satisfy the gap fixtures. The cited files and their fingerprints are
// written here by hand (the hashes by `printf '%s' <line> | sha256sum`), never computed by the gate (`docs/34`).
const FIXTURE_FILES: Record<string, string> = {
  'fixture/end.ts': 'const a = 1;\nconst b = 2;\n',
  'fixture/tools.ts': "export const tools = ['list_levers'];\n",
  // `figma.on('close', done);` was the first line when it was stamped (#8ac7ac65); a PR has since inserted a line above
  // it. A marker citation does not move with it (#4455): the control cites it with the fingerprint it was stamped with.
  'fixture/shift.ts': "// a line a PR inserted above the cited block\nconst x = 1;\nfigma.on('close', done);\n",
  // The same block, which a PR then changed: the fingerprint stamped on it before must fail (#3417).
  'fixture/changed.ts': "figma.on('close', stop);\n",
  // A page's sections, which a PR reordered from Breakpoints, Grid, Containers (#3517).
  'fixture/order.ts': "const sections = [\n  { title: 'Grid' },\n  { title: 'Breakpoints' },\n  { title: 'Containers' },\n];\n",
  // A lookup map of a set's statuses, whose key order means nothing: a guide that lists them joined by "or" names
  // alternatives, so it is not held to this order (#3542 review). `due: 'Due'` is written twice, so it is no marker.
  'fixture/status.ts': "const label = {\n  due: 'Due',\n  needed: 'Needed',\n  kept: 'Kept edits',\n};\nconst short = { due: 'Due' };\n",
  // A line a table cell cannot carry raw: its `|` would split the row, so the needle writes it |.
  'fixture/pipe.ts': "type Side = 'start' | 'end';\n",
  // Two blocks that close the same way (#4584). The end needle `];` closes the first block too, above the cited one,
  // so a search for it from the top of the file ends the cited block on its own first line (lines 4-4, not 4-6). The
  // fingerprint is of lines 4-6: `printf '%s' $'const b = [\n  1,\n];' | sha256sum`.
  'fixture/early.ts': "const a = [\n  0,\n];\nconst b = [\n  1,\n];\n",
};
const fixtureReader = readerOf({ tracked: (p) => p in FIXTURE_FILES, read: (p) => FIXTURE_FILES[p] });
/** A clean fixture (`want: null`) must pass, and `holds` says what it must count: a citation the arms skipped would
 *  pass without being checked. */
type Holds = { readonly cites: number; readonly unanchored: number; readonly ordered: number };
const FIXTURES: readonly { readonly name: string; readonly gap: string; readonly guide: readonly string[]; readonly want: RegExp | null; readonly holds?: Holds }[] = [
  {
    name: '4455', gap: 'a citation by line number, which moves whenever a PR inserts a line above it',
    guide: ['`const b` is the second line. <!-- src: fixture/end.ts:2 -->'],
    want: /^MARKER: fixture\/4455\.md:1: fixture\/end\.ts:2 cites by line number, .*--convert writes it\.$/,
  },
  {
    name: '4455-gone', gap: 'a marker whose text is gone from the file',
    guide: ['`const c` is the third line. <!-- src: fixture/end.ts@"const c = 3;" -->'],
    want: /^MARKER: fixture\/4455-gone\.md:1: fixture\/end\.ts has no "const c = 3;": the marker's text is gone from the file/,
  },
  {
    name: '4455-twice', gap: 'a marker the file holds twice, so it names no one place',
    guide: ['A set reads **Due**. <!-- src: fixture/status.ts@"due: \'Due\'" -->'],
    want: /^MARKER: fixture\/4455-twice\.md:1: fixture\/status\.ts finds "due: 'Due'" 2 times \(lines 2, 6\)/,
  },
  {
    name: '4455-end', gap: 'an end marker that no line at or after the start holds',
    guide: ['`tools` lists the tools. <!-- src: fixture/tools.ts@"export const tools".."];\\n}" -->'],
    want: /^MARKER: fixture\/4455-end\.md:1: fixture\/tools\.ts has no "\];\\n}" at or after its start \(line 1\)/,
  },
  {
    // #4584: every `<!-- src: … -->` is read as a citation (#4501), so one in neither form fails rather than being skipped.
    name: '4455-malformed', gap: 'a src comment in neither citation form: a path and a fingerprint, with no marker',
    guide: ['`const b` is the second line. <!-- src: fixture/end.ts#4eedf20f -->'],
    want: /^MARKER: fixture\/4455-malformed\.md:1: "fixture\/end\.ts#4eedf20f" is not a citation\./,
  },
  {
    // #4584: the end needle is searched from the start needle. Searched from the top, it ends the block at line 4 and
    // the fingerprint of lines 4-6 fails. The real guides would catch that only because their own end needles happen
    // to occur earlier in their files.
    name: '4455-end-before-start', gap: 'an end marker that also occurs above the start, cited correctly',
    guide: ['The second list holds one item. <!-- src: fixture/early.ts@"const b = [".."];"#75b5c4ca -->'],
    want: null, holds: { cites: 1, unanchored: 1, ordered: 0 },
  },
  {
    name: '3457', gap: 'a citation under a table after a blank line, whose cited lines hold none of the table\'s quotes',
    guide: ['| Tool |', '|---|', '| `theme_from_brief` |', '', '<!-- src: fixture/tools.ts@"export const tools"#4eedf20f -->'],
    want: /^CITE: fixture\/3457\.md:5: fixture\/tools\.ts@"export const tools" \(lines 1\) holds none of what the claim quotes \("theme_from_brief"\)\./,
  },
  {
    name: '3417', gap: 'a range-only citation whose block a PR changed after it was stamped',
    guide: ['The plugin stops when its window closes. <!-- src: fixture/changed.ts@"figma.on(\'close\'"#8ac7ac65 -->'],
    want: /^FINGERPRINT: fixture\/3417\.md:1: fixture\/changed\.ts@"figma\.on\('close'" \(lines 1\)#8ac7ac65 now hashes to #[0-9a-f]{8}, so the cited block changed since it was stamped\./,
  },
  {
    name: '3519', gap: 'a bold list whose cited lines hold every label, in another order',
    guide: ['| **Layout** | **Breakpoints**, **Grid** and **Containers**. <!-- src: fixture/order.ts@"{ title: \'Grid\'".."{ title: \'Containers\'" -->'],
    want: /^ORDER: fixture\/3519\.md:1: fixture\/order\.ts@.* \(lines 2-4\) lists \*\*Breakpoints\*\*, \*\*Grid\*\*, \*\*Containers\*\*, but the cited lines hold \*\*Grid\*\* before \*\*Breakpoints\*\*\./,
  },
  {
    name: 'control', gap: 'the same shapes cited correctly, a block a PR moved down two lines, an "or" list in an order its lines do not hold, and a needle with an escaped |',
    guide: [
      '`const b` is the second line. <!-- src: fixture/end.ts@"const b" -->',
      '',
      '| Tool |', '|---|', '| `list_levers` |',
      '',
      '<!-- src: fixture/tools.ts@"export const tools"#4eedf20f -->',
      '',
      'The plugin stops when its window closes. <!-- src: fixture/shift.ts@"figma.on(\'close\'"#8ac7ac65 -->',
      '',
      '| **Layout** | **Grid**, **Breakpoints** and **Containers**. <!-- src: fixture/order.ts@"{ title: \'Grid\'".."{ title: \'Containers\'" -->',
      '',
      'A set reads **Needed**, **Due** or **Kept edits**. <!-- src: fixture/status.ts@"const label = {\\n  due: \'Due\'".."kept: \'Kept edits\'" -->',
      '',
      '| `Side` | Where a part sits. <!-- src: fixture/pipe.ts@"type Side = \'start\' \\u007c \'end\'" --> |',
    ],
    want: null, holds: { cites: 6, unanchored: 1, ordered: 1 },
  },
];
for (const f of FIXTURES) {
  const got: string[] = [];
  const st: CiteStats = { found: 0, cites: 0, unanchored: 0, fingerprinted: 0, ordered: 0 };
  f.guide.forEach((_, k) => citeLine(`fixture/${f.name}.md`, f.guide, k, fixtureReader, st, (arm, msg) => got.push(`${arm}: ${msg}`), false));
  const seen = got.length ? got.join(' | ') : 'no failure';
  if (f.want && !got.some((g) => f.want!.test(g))) fail('SELF-CHECK', `#${f.name} (${f.gap}) was not named. Expected ${f.want}; got ${seen}.`);
  // The control's table citation must count as quoting (`list_levers`): read as quoting nothing, it is #3457 again.
  // Its list must be placed and checked (`ordered`): a list the arm never placed would pass in any order. Its "or"
  // list must not be (#3542 review): checked, it fails ORDER, as its head did when only its last label was dropped.
  const h = f.holds;
  if (!f.want && (!h || got.length || st.cites !== h.cites || st.unanchored !== h.unanchored || st.ordered !== h.ordered)) fail('SELF-CHECK', `#${f.name} (${f.gap}) must pass with ${h?.cites} citation(s), ${h?.unanchored} of them quoting nothing and ${h?.ordered} list(s) checked for order; got ${seen}, ${st.cites} citations, ${st.unanchored} quoting nothing, ${st.ordered} lists checked.`);
}

// ── THE GUIDES, through the same arms ───────────────────────────────────────────────────────────────

const repo = readerOf({ tracked: (p) => tracked.has(p), read: (p) => readFileSync(join(ROOT, p), 'utf8') });
const stats: CiteStats = { found: 0, cites: 0, unanchored: 0, fingerprinted: 0, ordered: 0 };
let labels = 0;
/** COUNT (#4517, widened by #5201): each count of component sets a guide states, IN ANY WORDING, whether it is a floor
 *  or an approximation, and whether it is in the one form the writer rewrites.
 *
 *  THE DETECTOR IS DELIBERATELY WIDER THAN THE WRITER'S (docs/34 shapes 2 and 9). `emit-guide-counts.ts` rewrites only
 *  "<n> component sets". Before #5201 this arm matched the same phrase, so a count worded any other way ("73 Figma
 *  component sets") was invisible to both, and passed while regen could never correct it. Here a count is any number
 *  within four words before "component set(s)", "component definition(s)", "component def(s)" or "set(s) of
 *  components", or right after one of them ("component sets: 73", "component sets (73)"). A count not in the writer's
 *  form then fails by name, whatever its number, because regen would leave it stale. Do not route this through the
 *  writer's regex, or share one with it: the second, wider expression IS the gate.
 *
 *  Its limit: digits only. A spelled-out number is not read, because "Builds one component set" is a usage, not a
 *  count of the engine's sets, and no word list separates the two. And one line at a time: a count wrapped across a
 *  line break ("74 Figma" then "component sets" on the next line) is not read. A number written as an issue
 *  reference ("#4517 component sets") is not a count and is skipped. */
type CountClaim = { file: string; n: number; floor: boolean; text: string; canonical: boolean };
const counts: CountClaim[] = [];
/** The guides COUNT actually read, held against the guides git tracks (#5201): every public guide is represented. */
const countRead = new Set<string>();
const COUNT_NOUN = String.raw`(?:component\s+(?:sets?|definitions?|defs?)|sets?\s+of\s+components?)`;
const COUNT_BEFORE = new RegExp(String.raw`(?<![#\w])(\d+)(\+)?((?:\s+[^\s\d]+){0,4}?)\s+${COUNT_NOUN}\b`, 'gi');
const COUNT_AFTER = new RegExp(String.raw`\b${COUNT_NOUN}\s*[(:]\s*(\d+)`, 'gi');
/** A word before the number that makes it a floor or an approximation, which the owner ruled out (#4517). */
const COUNT_HEDGE = /(?:\b(?:more than|over|at least|nearly|almost|about|around|roughly|some|upwards of)|~)\s*$/i;
const countClaims = (prose: string, file: string): CountClaim[] => [
  ...[...prose.matchAll(COUNT_BEFORE)].map((m) => {
    const text = m[0];
    const floor = !!m[2] || COUNT_HEDGE.test(prose.slice(0, m.index!));
    return { file, n: Number(m[1]), floor, text, canonical: !floor && /^\d+ component sets$/.test(text) };
  }),
  ...[...prose.matchAll(COUNT_AFTER)].map((m) => ({ file, n: Number(m[1]), floor: false, text: m[0], canonical: false })),
];
/** The COUNT failures for `claims` against a set of `defs` defs: the guides and the SELF-CHECK run through this. */
const countFailures = (claims: CountClaim[], defs: number): string[] => claims.flatMap((c) => [
  ...(c.floor ? [`${c.file}: says "${c.text}", a floor or an approximation; the guides state the exact count (#4517, owner decision 2026-12-09). Write "<n> component sets" and run regen.ts, which writes the number.`] : []),
  ...(!c.floor && !c.canonical ? [`${c.file}: states a component-set count as "${c.text}", which regen.ts does not write, so it goes stale when a def lands (#5201). Write it as "<n> component sets".`] : []),
  ...(c.n !== defs ? [`${c.file}: says ${c.n} component sets; componentDefs holds ${defs}. Run npx tsx packages/engine/regen.ts, which writes the count (#4517).`] : []),
]);

for (const g of guideFiles) {
  const rel = `${GUIDES}/${g}`;
  const lines = readFileSync(join(guideDir, g), 'utf8').split('\n');
  const before = stats.found;
  let fence = false;
  lines.forEach((raw, k) => {
    if (raw.startsWith('```')) fence = !fence;
    if (fence) return;
    const at = `${rel}:${k + 1}`;
    const prose = raw.replace(/<!--[\s\S]*?-->/g, ' ');

    // LABEL
    for (const m of prose.matchAll(BOLD)) {
      const label = m[1].trim();
      if (/[.:]$/.test(label)) continue;
      labels++;
      if (!labelIn(label, lits, exact)) fail('LABEL', `${at}: **${label}** is not a string in ${SOURCE_TREES.join(', ')}. Rename it in the guide to what the app draws, or unbold it if it is not a label.`);
    }

    // COUNT
    countRead.add(g);
    const stated = countClaims(prose, at);
    if (stated.length && !GUIDE_ARTIFACTS.includes(g)) fail('COUNT', `${at}: states a component-set count, but ${g} is not in GUIDE_ARTIFACTS (regen.ts), so regen never writes the number. Add it there (#4517).`);
    counts.push(...stated);

    // CITE, FINGERPRINT
    citeLine(rel, lines, k, repo, stats, fail, STAMP, CONVERT);
  });
  if (listed.includes(g) && stats.found === before) fail('SCOPE', `${rel} carries no src citation, so nothing in it is checked against the code.`);
}

// --stamp and --convert: each citation's text replaced on its own line, in order, so two identical citations on one
// line each get their own. Nothing else in the guide moves.
const rewrite = (edits: Map<string, { line: number; from: string; to: string }[]>, what: string): number => {
  let n = 0;
  for (const [rel, list] of edits) {
    const lines = readFileSync(join(ROOT, rel), 'utf8').split('\n');
    for (const e of list) {
      const i = lines[e.line].indexOf(e.from);
      if (i < 0) throw new Error(`${TAG} ${what}: ${rel}:${e.line + 1} lost its citation mid-run`);
      lines[e.line] = lines[e.line].slice(0, i) + e.to + lines[e.line].slice(i + e.from.length);
      n++;
    }
    writeFileSync(join(ROOT, rel), lines.join('\n'));
  }
  return n;
};
if (STAMP) console.log(`${TAG} --stamp: fingerprinted ${rewrite(stamps, '--stamp')} range-only citation(s) in ${stamps.size} guide(s). Each fingerprint is a claim that you have read its block: review the diff.`);
if (CONVERT) console.log(`${TAG} --convert: rewrote ${rewrite(converts, '--convert')} line-number citation(s) in ${converts.size} guide(s) as markers naming the same lines, each fingerprint kept. Run the gate again; any left fail MARKER and need a marker by hand.`);

// COUNT
const defs = componentDefs.length;
if (!stats.ordered) fail('SCOPE', 'no guide lists two or more bold labels the ORDER arm could place in their cited lines, so it checked nothing.');
if (!counts.length) fail('COUNT', `no guide says how many component sets the engine defines, so this arm checked nothing (componentDefs holds ${defs}).`);
// SCOPE (#5201): every public guide git tracks was read by COUNT, so a guide the folder walk missed cannot hide a count.
// The two lists come from different places: `readdirSync` above, `git ls-files` here.
for (const t of tracked) {
  const m = new RegExp(`^${GUIDES}/([^/]+\\.md)$`).exec(t);
  if (m && !m[1].startsWith('_') && !countRead.has(m[1])) fail('SCOPE', `${t} is a public guide COUNT never read, so a component-set count in it would go unchecked (#5201).`);
}
if (!countRead.size) fail('SCOPE', `COUNT read no guide in ${GUIDES}.`);
for (const f of countFailures(counts, defs)) fail('COUNT', f);
// COUNT's SELF-CHECK: the detector is proven on planted prose every run, whatever the guides say today (docs/34 shape 9).
// Each wording #5201 names, and the widened detector's edges: a count in another wording fails even at the right number.
const COUNT_FIXTURES: { prose: string; defs: number; want: RegExp | null }[] = [
  { prose: 'The engine defines 74 component sets.', defs: 75, want: /says 74 component sets; componentDefs holds 75/ },
  { prose: 'The engine defines more than 70 component sets.', defs: 74, want: /says "70 component sets", a floor or an approximation/ },
  { prose: 'The engine defines 74 component sets.', defs: 74, want: null },
  { prose: 'The engine defines 73 Figma component sets.', defs: 73, want: /states a component-set count as "73 Figma component sets", which regen\.ts does not write/ },
  { prose: 'It ships 73 component definitions.', defs: 73, want: /as "73 component definitions"/ },
  { prose: 'Component sets: 73.', defs: 73, want: /as "Component sets: 73"/ },
  { prose: 'There are 73 sets of components.', defs: 73, want: /as "73 sets of components"/ },
  { prose: 'The engine defines 70+ component sets.', defs: 74, want: /says "70\+ component sets", a floor/ },
  { prose: 'About 74 component sets ship.', defs: 74, want: /says "74 component sets", a floor or an approximation/ },
  { prose: 'The agent asks for an action, such as building one component set.', defs: 74, want: null },
  { prose: 'The engine defines ~74 component sets.', defs: 74, want: /a floor or an approximation/ },
  { prose: 'Since #4517 component sets are counted by regen.', defs: 74, want: null },
];
for (const f of COUNT_FIXTURES) {
  const got = countFailures(countClaims(f.prose, 'fixture'), f.defs);
  if (f.want ? !got.some((g) => f.want!.test(g)) : got.length) fail('SELF-CHECK', `COUNT fixture "${f.prose}" at ${f.defs} defs: expected ${f.want ?? 'no failure'}; got ${got.length ? got.join(' | ') : 'nothing'}.`);
}

// COMMANDS (#3555 G11) — the agent-link guide's "What an agent can do" table lists every command the protocol has.
// `panels-clean` shipped with no row, and CITE could not notice: it checks the rows that exist, not the ones missing.
// The ORACLE is `AGENT_COMMANDS` as written in the protocol source, read as text; the SUBJECT is the table's first column.
// `run-code` is dev-only and never in `AGENT_COMMANDS`, so it is not asked for.
const protocolSrc = readFileSync(join(ROOT, 'apps/plugin/src/agent-protocol.ts'), 'utf8');
const commandsLit = /export const AGENT_COMMANDS = \[([^\]]*)\]/.exec(protocolSrc);
const commands = commandsLit ? [...commandsLit[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1]) : [];
const linkGuide = guideFiles.includes('agent-link.md') ? readFileSync(join(guideDir, 'agent-link.md'), 'utf8') : '';
const rows = new Set([...linkGuide.matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]));
if (commands.length < 10) fail('COMMANDS', `read ${commands.length} commands from AGENT_COMMANDS in apps/plugin/src/agent-protocol.ts, so this arm checked almost nothing`);
if (!rows.has('scan-facts')) fail('COMMANDS', 'docs/public/guides/agent-link.md: "What an agent can do" has no row for `scan-facts`, which ships in every build (SCAN_FACTS in apps/plugin/src/agent-protocol.ts)');
for (const c of commands) if (!rows.has(c)) fail('COMMANDS', `docs/public/guides/agent-link.md: "What an agent can do" has no row for \`${c}\`, which AGENT_COMMANDS lists`);

// DRAWER, RETIRED (#5980) — names the Updates drawer no longer draws, each with what it draws now. Authored from the issue.
const RETIRED: readonly { readonly was: RegExp; readonly planted: string; readonly now: string }[] = [
  { was: /Components · (?:added|out of date)/, planted: 'listed under **Components · added**', now: 'one group, "Components", where an added set reads "Added"' },
  { was: /Docs · added/, planted: 'under **Docs · added**', now: 'the group "Docs"' },
  { was: /Not in this update/, planted: 'waits under **Not in this update**', now: 'an unchecked row in its own group' },
  { was: /\bits (?:\*\*)?Add\b/, planted: 'left out, with its Add', now: 'a checkbox on the row' },
  { was: /✕/, planted: 'Remove it with its ✕', now: 'a checkbox on the row, and "Remove from queue" in its ⋯ menu' },
  { was: /\*\*Remove\*\* in the Updates/, planted: "a row's **Remove** in the Updates drawer", now: '"Remove from queue", in the row\'s ⋯ menu' },
  { was: /\bActivity\b/, planted: 'what Activity shows', now: 'the "History" tab' },
];
const retiredIn = (prose: string): string[] => RETIRED.flatMap((t) => { const m = t.was.exec(prose); return m ? [`names "${m[0].replace(/\*/g, '')}", which the Updates drawer no longer draws. It draws ${t.now}.`] : []; });
// LABEL's SELF-CHECK (#4027): a `${…}` takes a number or a name, never a word the app doesn't draw beside it.
const REMOVE_ITEMS: Lit = { chunks: ['Remove ', ' items'], file: 'self-check.ts', line: 1 };
if (!labelIn('Remove *N* items', [REMOVE_ITEMS], null)) fail('SELF-CHECK', 'LABEL: **Remove *N* items** does not match `Remove ${n} items`, which draws it');
if (labelIn('Remove *N* usage items', [REMOVE_ITEMS], null)) fail('SELF-CHECK', 'LABEL: **Remove *N* usage items** passes on `Remove ${n} items`: the hole took in a word the app never draws (#4027)');
for (const t of RETIRED) if (retiredIn(t.planted).length !== 1) fail('SELF-CHECK', `DRAWER: the retired name in "${t.planted}" was not named once, so the arm would pass a guide that uses it`);
const DRAWN = 'Uncheck **Theme**, then **Components**, each marked "Added", and **Docs**. **Remove from queue** is in the ⋯ menu; **History** lists the run.';
if (retiredIn(DRAWN).length) fail('SELF-CHECK', `DRAWER: the drawer's present words fail: ${retiredIn(DRAWN).join('; ')}`);
for (const g of guideFiles) readFileSync(join(guideDir, g), 'utf8').split('\n').forEach((raw, k) => {
  for (const f of retiredIn(raw.replace(/<!--[\s\S]*?-->/g, ' '))) fail('DRAWER', `${GUIDES}/${g}:${k + 1}: ${f}`);
});

// AREA (#3669, owner Q203 A) — an area is named as the rail draws it. The ORACLE is `RAIL_AREAS` as written in the
// studio source, read as text; the SUBJECTS are the guides' prose and the source trees' string literals.
const pagesSrc = readFileSync(join(ROOT, 'apps/studio/src/shell/pages.ts'), 'utf8');
const railLit = /export const RAIL_AREAS = \[([\s\S]*?)\] as const;/.exec(pagesSrc);
const areas = railLit ? [...railLit[1].matchAll(/\{\s*id:\s*'([a-z-]+)',\s*label:\s*'([^']+)',\s*name:\s*'([^']+)'/g)].map((m) => ({ id: m[1], name: m[3] })) : [];
const asWord = (id: string): string => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const retired = areas.filter((a) => asWord(a.id) !== a.name).map((a) => ({ ...a, word: asWord(a.id), re: new RegExp(`\\b${asWord(a.id)}\\b`) }));
if (areas.length < 4) fail('AREA', `read ${areas.length} areas from RAIL_AREAS in apps/studio/src/shell/pages.ts, so this arm checked almost nothing`);
if (!retired.length) fail('AREA', 'every rail area is drawn under its id as a word, so no retired area name is known and this arm checked nothing');
let areaMentions = 0;
for (const g of guideFiles) {
  let fence = false;
  readFileSync(join(guideDir, g), 'utf8').split('\n').forEach((raw, k) => {
    if (raw.startsWith('```')) fence = !fence;
    if (fence) return;
    const prose = raw.replace(/<!--[\s\S]*?-->/g, ' ').replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, '] ');
    for (const a of areas) if (new RegExp(`\\b${a.name}\\b`).test(prose)) areaMentions++;
    for (const a of retired) if (a.re.test(prose)) fail('AREA', `${GUIDES}/${g}:${k + 1}: "${a.word}" names the ${a.id} area, which the rail draws as "${a.name}". Write "${a.name}".`);
  });
}
for (const l of lits) for (const a of retired) if (l.chunks.some((c) => a.re.test(c))) fail('AREA', `${l.file}:${l.line}: a string says "${a.word}", the ${a.id} area, which the rail draws as "${a.name}". Write "${a.name}".`);
// #4138: the READMEs and llms.txt send a reader to the rail too, and the studio README still listed "Documentation"
// after the guides stopped. The same prose rule, over the docs a reader opens before a guide. Each must exist and be
// read (docs/34 shape 9): a moved README fails here, not silently. TokenPress is left out: it is a guest with its
// own rail-free README (its "## Documentation" heading is a section of that README, not this area).
const READER_DOCS = ['README.md', 'apps/studio/README.md', 'apps/plugin/README.md', 'packages/engine/README.md', 'docs/public/llms.txt'];
for (const doc of READER_DOCS) {
  let body: string;
  try { body = readFileSync(join(ROOT, doc), 'utf8'); } catch { fail('AREA', `#4138: ${doc} is not there to read, so its area names went unchecked. Fix the list in lint-guide-claims.ts.`); continue; }
  let fence = false;
  body.split('\n').forEach((raw, k) => {
    if (raw.startsWith('```')) fence = !fence;
    if (fence) return;
    const prose = raw.replace(/<!--[\s\S]*?-->/g, ' ').replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, '] ');
    for (const a of retired) if (a.re.test(prose)) fail('AREA', `#4138: ${doc}:${k + 1}: "${a.word}" names the ${a.id} area, which the rail draws as "${a.name}". Write "${a.name}".`);
  });
}

// LLMS (#4537) — `docs/public/llms.txt` is the index an agent reads first, so it links everything the docs offer: every
// page `docs/public/index.html` links, and every data file under `docs/public/reference/`. ORACLES: the page's own hrefs
// and git's file list. SUBJECT: llms.txt's links. A drawn page's `.html`
// address (a guide, a release note, a report) is its `.md` file, a reference page's its `.json`, and a folder is its index.
const llmsText = readFileSync(join(ROOT, 'docs/public/llms.txt'), 'utf8');
const llmsLinks = new Set([...llmsText.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)].map((m) => m[1]));
const indexPages = [...new Set([...readFileSync(join(ROOT, 'docs/public/index.html'), 'utf8').matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)].map((m) => m[1]))]
  .filter((h) => !/^[a-z]+:/i.test(h) && !/\.css$/.test(h) && h !== './' && h !== 'llms.txt')
  .map((h) => (h.endsWith('/') ? `${h}index.html` : h.replace(/^((?:guides|releases|reports)\/.+)\.html$/, '$1.md').replace(/^(reference\/.+)\.html$/, '$1.json')));
const referenceFiles = [...tracked].filter((f) => f.startsWith('docs/public/reference/')).map((f) => f.slice('docs/public/'.length));
if (indexPages.length < 10 || referenceFiles.length < 2) fail('LLMS', `read ${indexPages.length} page link(s) from docs/public/index.html and ${referenceFiles.length} reference file(s), expected 10 and 2 or more, so this arm checked almost nothing`);
for (const p of indexPages) if (!llmsLinks.has(p)) fail('LLMS', `docs/public/index.html links ${p}, and docs/public/llms.txt does not. An agent starts there and never finds the page: add it.`);
for (const p of referenceFiles) if (!llmsLinks.has(p)) fail('LLMS', `docs/public/${p} ships, and docs/public/llms.txt does not link it: add it.`);
/** The token pages (#5983), drawn from the emission. */
const TOKEN_PAGES = ['color', 'type', 'space', 'shape', 'motion'].map((p) => `foundations/${p}.html`);
/** A component page isn't a file (#5983): the site draws `components/<id>.html`, and serves `<id>.md`, from the engine's
 *  markdown for a component. The index stands for the folder. */
const isComponentPage = (l: string): boolean => { const id = /^components\/([a-z][\w-]*)\.(?:html|md)$/.exec(l)?.[1]; return id !== undefined && (id === 'index' ? l.endsWith('.html') : tracked.has(`packages/engine/out/components/${id}.md`)); };
for (const l of llmsLinks) if (!/^[a-z]+:/i.test(l) && !tracked.has(`docs/public/${l}`) && !isComponentPage(l) && !TOKEN_PAGES.includes(l)) fail('LLMS', `docs/public/llms.txt links ${l}, which is not a file under docs/public.`);

if (!areaMentions) fail('AREA', 'no guide names a rail area as the rail draws it, so the guides were not read for this arm');

// GROUPS (#4194 A row 2) — every group the Update file dialog (since #4992 S1, the Updates drawer's Queue) draws is named in its guide. The label check above
// holds each BOLD label to a string in the source; it cannot see a group the guide leaves out, which is how three of
// them went missing. ORACLE: the groups `apps/studio/src/shell/update-file.ts` draws (`inset('update-group-…',
// UPDATE_COPY.<key>)`), each titled by its `UPDATE_COPY` string in `apps/studio/src/state/update-file.ts`, both read
// as text. SUBJECT: `update-a-file-safely.md`, where each title must stand bold or as a heading.
const ufShell = readFileSync(join(ROOT, 'apps/studio/src/shell/update-file.ts'), 'utf8');
const ufState = readFileSync(join(ROOT, 'apps/studio/src/state/update-file.ts'), 'utf8');
// #4992 S1: the Updates drawer's Queue draws its groups with `group('update-group-…' | 'update-item-…', UPDATE_COPY.<key>)`,
// and Components · out of date's insets with `inset(…)` as before; both are read, in source order.
// #5867: a group's count may follow its title, so a comma ends the key too.
const groupKeys = [...new Set([...ufShell.matchAll(/(?:inset|group)\('update-(?:group|item)-[a-z-]+',\s*UPDATE_COPY\.([A-Za-z]+)[,)]/g)].map((m) => m[1]))];
const groupTitle = (k: string): string | null => new RegExp(`^\\s+${k}: '([^']+)',`, 'm').exec(ufState)?.[1] ?? null;
const ufGuide = guideFiles.includes('update-a-file-safely.md') ? readFileSync(join(guideDir, 'update-a-file-safely.md'), 'utf8') : '';
if (groupKeys.length < 6) fail('GROUPS', `read ${groupKeys.length} groups from apps/studio/src/shell/update-file.ts, so this arm checked almost nothing`);
if (!ufGuide) fail('GROUPS', `${GUIDES}/update-a-file-safely.md was not read`);
for (const k of groupKeys) {
  const t = groupTitle(k);
  if (t === null) { fail('GROUPS', `UPDATE_COPY.${k}, a group the dialog draws, has no plain string title in apps/studio/src/state/update-file.ts`); continue; }
  const n = norm(t);
  const named = [...ufGuide.matchAll(/\*\*(.+?)\*\*|^#+ (.+)$/gm)].some((m) => norm(m[1] ?? m[2] ?? '') === n);
  if (!named) fail('GROUPS', `${GUIDES}/update-a-file-safely.md never names the "${t}" group the Update file dialog draws (UPDATE_COPY.${k}). Name it, bold or as a heading.`);
}
// …and the guide's "in this order" table lists them in the order the dialog draws them (#4354 review): presence alone
// let a new row sit below a group the dialog draws after it. ORACLE: the `inset('update-group-…')` sequence above, in
// source order. SUBJECT: the table's rows, each read by its last bold label (`**Components** › **Due**` → Due).
const orderAt = ufGuide.indexOf('lists these items, in this order:');
let orderedGroups = 0;
if (orderAt < 0) fail('GROUPS', `${GUIDES}/update-a-file-safely.md has no "lists these items, in this order:" table, so the order of the Update file groups was not read`);
else {
  const tableRows: string[] = [];
  for (const line of ufGuide.slice(orderAt).split('\n').slice(1)) {
    if (line.startsWith('|')) tableRows.push(line);
    else if (tableRows.length) break;
  }
  const byTitle = new Map(groupKeys.map((k, i) => [norm(groupTitle(k) ?? ''), i] as const));
  let prev: { i: number; label: string } | null = null;
  for (const row of tableRows) {
    const bolds = [...(row.split('|')[1] ?? '').matchAll(/\*\*(.+?)\*\*/g)].map((m) => norm(m[1]));
    const i = bolds.length ? byTitle.get(bolds[bolds.length - 1]) : undefined;
    if (i === undefined) continue;
    orderedGroups++;
    const label = bolds[bolds.length - 1];
    if (prev && i < prev.i) fail('GROUPS', `${GUIDES}/update-a-file-safely.md's "in this order" table lists "${label}" after "${prev.label}", but the Update file dialog draws UPDATE_COPY.${groupKeys[i]} before UPDATE_COPY.${groupKeys[prev.i]}. Move the row.`);
    prev = { i, label };
  }
  if (orderedGroups < 3) fail('GROUPS', `read ${orderedGroups} Update file groups from the "in this order" table, so the order check held almost nothing`);
}

// TABS (#4848, #4831) — every tab the Theme area draws has a row in the guide's lever table, and every README list of
// Theme's tabs names them as the tab row draws them. LABEL holds each bold label to SOME string in the source, and CITE
// the rows that exist; neither sees a row that is missing (Color › Contrast shipped with none), and a README list in
// plain prose is read by neither ("Shape, Depth & motion" outlived the tab by two PRs). ORACLE: `DOMAINS` in
// `apps/studio/src/shell/pages.ts`, read as text (each `id: '…', label: '…'` at the array's top level a tab, inside a
// `subpages` array a sub-page), less the ids `THEME_TABS` filters out. SUBJECTS, both hand-written, never generated
// from `DOMAINS`: the "Set the levers" table in `theme-a-brand.md`, each row named by its first cell's bold labels
// joined by `›`, and the lists `apps/studio/README.md` marks `<!-- tabs: row -->` (the whole row, in order, a tab's
// sub-pages in parentheses where given) or `<!-- tabs: some -->` (each a Theme tab or sub-page). A marked list runs
// from the marker to the first `.` or ` (\``.
type Tab = { readonly id: string; readonly label: string; readonly subs: readonly string[] };
const domainsAt = pagesSrc.indexOf('export const DOMAINS = [');
const domainsEnd = pagesSrc.indexOf('] as const satisfies readonly Domain[];', domainsAt);
const allTabs: Tab[] = [];
if (domainsAt < 0 || domainsEnd < 0) fail('TABS', 'apps/studio/src/shell/pages.ts no longer holds `export const DOMAINS = [` … `] as const satisfies readonly Domain[];`, so the tab row was not read');
else {
  // A depth walk over the array's text, strings and comments skipped, so an intro holding a bracket cannot move it.
  const src = pagesSrc.slice(domainsAt + 'export const DOMAINS = '.length, domainsEnd + 1);
  const ENTRY = /id: '([a-z-]+)', label: '([^']+)'/y;
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++; continue; }
    if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') depth--;
    ENTRY.lastIndex = i;
    const m = ENTRY.exec(src);
    if (!m) continue;
    if (depth === 2) allTabs.push({ id: m[1], label: m[2], subs: [] });
    else if (depth === 4 && allTabs.length) (allTabs[allTabs.length - 1].subs as string[]).push(m[2]);
    else fail('TABS', `apps/studio/src/shell/pages.ts: DOMAINS holds "${m[2]}" (${m[1]}) at depth ${depth}, neither a tab nor a sub-page, so the tab row could not be read`);
    i += m[0].length - 1;
  }
}
const themeFilter = /export const THEME_TABS = TABS\.filter\(\(t\) => t\.id !== '([a-z-]+)'\);/.exec(pagesSrc);
if (!themeFilter) fail('TABS', "apps/studio/src/shell/pages.ts: THEME_TABS is no longer `TABS.filter((t) => t.id !== '…')`, so which tabs Theme draws was not read. Fix the reader in lint-guide-claims.ts.");
const themeTabs = allTabs.filter((t) => t.id !== themeFilter?.[1]);
const tabPlaces = themeTabs.flatMap((t) => (t.subs.length ? t.subs.map((s) => `${t.label} › ${s}`) : [t.label]));
if (themeTabs.length < 5 || !themeTabs.some((t) => t.subs.length >= 2)) fail('TABS', `read ${themeTabs.length} Theme tabs (${themeTabs.map((t) => t.label).join(', ')}) from DOMAINS in apps/studio/src/shell/pages.ts, so this arm checked almost nothing`);
// The guide's lever table.
const brandGuide = `${GUIDES}/theme-a-brand.md`;
const brandLines = guideFiles.includes('theme-a-brand.md') ? readFileSync(join(guideDir, 'theme-a-brand.md'), 'utf8').split('\n') : [];
const leversAt = brandLines.indexOf('## Set the levers');
const tabRows = new Map<string, number>();
if (leversAt < 0) fail('TABS', `${brandGuide} has no "## Set the levers" section, so its lever table was not read`);
else {
  let k = brandLines.findIndex((l, j) => j > leversAt && /^\| Tab \|/.test(l));
  if (k < 0 || brandLines.slice(leversAt + 1, k).some((l) => l.startsWith('## '))) fail('TABS', `${brandGuide}: "Set the levers" has no table headed "| Tab |", so its rows were not read`);
  else for (k += 2; k < brandLines.length && brandLines[k].startsWith('|'); k++) {
    const key = [...(brandLines[k].split('|')[1] ?? '').matchAll(/\*\*(.+?)\*\*/g)].map((m) => norm(m[1])).join(' › ');
    if (!tabPlaces.includes(key)) fail('TABS', `${brandGuide}:${k + 1}: the row "${key}" names no tab or sub-page the Theme area draws (${tabPlaces.join(', ')}; DOMAINS in apps/studio/src/shell/pages.ts). Name it as the tab row does.`);
    tabRows.set(key, k + 1);
  }
}
for (const p of tabPlaces) if (!tabRows.has(p)) fail('TABS', `${brandGuide}: "Set the levers" has no row for ${p.split(' › ').map((x) => `**${x}**`).join(' › ')}, which the Theme area draws (DOMAINS in apps/studio/src/shell/pages.ts). Add its row.`);
// The studio README's marked lists.
/** `A, B (x, y) and C` as items, each with the sub-list its parentheses hold: a comma or an " and " outside them
 *  ends an item. */
const splitList = (s: string): { name: string; subs: string[] | null }[] => {
  const parts: string[] = [];
  let cur = '';
  let par = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') par++;
    if (s[i] === ')') par--;
    if (!par && s[i] === ',') { parts.push(cur); cur = ''; continue; }
    if (!par && s.startsWith(' and ', i)) { parts.push(cur); cur = ''; i += 4; continue; }
    cur += s[i];
  }
  parts.push(cur);
  return parts.map((p) => {
    const m = /^([^(]+?)\s*(?:\((.*)\))?$/.exec(norm(p))!;
    return { name: m[1], subs: m[2] === undefined ? null : splitList(m[2]).map((x) => x.name) };
  });
};
const STUDIO_README = 'apps/studio/README.md';
const readme = readFileSync(join(ROOT, STUDIO_README), 'utf8');
const pageLabels = themeTabs.flatMap((t) => [t.label, ...t.subs]);
let tabLists = 0;
for (const m of readme.matchAll(/<!-- tabs: (row|some) -->([\s\S]*?)(?:\.(?:\s|$)| \(`)/g)) {
  tabLists++;
  const at = `${STUDIO_README}:${readme.slice(0, m.index).split('\n').length}`;
  const items = splitList(m[2].replace(/\s+/g, ' '));
  const said = items.map((x) => x.name).join(', ');
  if (m[1] === 'some') {
    for (const x of items) if (!pageLabels.includes(x.name)) fail('TABS', `${at}: "${x.name}" is listed as a Theme page, but the tab row draws no tab or sub-page by that name (${pageLabels.join(', ')}; DOMAINS in apps/studio/src/shell/pages.ts).`);
    continue;
  }
  const want = themeTabs.map((t) => t.label).join(', ');
  if (said !== want) fail('TABS', `${at}: lists Theme's tab row as "${said}", but it draws "${want}" (DOMAINS in apps/studio/src/shell/pages.ts).`);
  for (const x of items) {
    const t = themeTabs.find((y) => y.label === x.name);
    if (t && x.subs && x.subs.join(', ') !== t.subs.join(', ')) fail('TABS', `${at}: lists ${t.label}'s sub-pages as "${x.subs.join(', ')}", but it draws "${t.subs.join(', ')}" (DOMAINS in apps/studio/src/shell/pages.ts).`);
  }
}
if (tabLists < 3) fail('TABS', `read ${tabLists} marked tab lists in ${STUDIO_README}, which marks three (\`<!-- tabs: row -->\`, \`<!-- tabs: some -->\`); a marker lost leaves its list unread`);

if (fails.length) {
  console.error(`❌ ${TAG}: ${fails.length} failure${fails.length === 1 ? '' : 's'}\n${fails.map((f) => `  ✗ ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`✅ ${TAG}: ${guideFiles.length} guides; ${labels} bold labels, each a string in the app source (${SOURCE_TREES.map((t) => `${t} ${perTree.get(t)}`).join(', ')} literals); ${stats.cites} citations resolve, ${stats.cites - stats.unanchored} of them still holding what their claim quotes (${stats.unanchored} quote nothing and are held by their fingerprint; ${stats.fingerprinted} fingerprints match; ${stats.ordered} bold lists in the order their cited lines hold them; ${FIXTURES.filter((f) => f.want).length} planted gaps named and ${FIXTURES.filter((f) => !f.want).length} clean fixtures passing); ${counts.length} component-set counts equal componentDefs (${defs}), each written by regen, ${COUNT_FIXTURES.length} COUNT fixtures; ${commands.length} agent-link commands (and scan-facts), each a row in the agent-link guide; ${groupKeys.length} Update file groups, each named in its guide, ${orderedGroups} of them in the dialog's order; ${areas.length} rail areas, named as the rail draws them in ${areaMentions} guide line(s) and no retired name (${retired.map((a) => `"${a.word}"`).join(', ')}) in a guide, an app string or the ${READER_DOCS.length} reader docs (READMEs and llms.txt, #4138); ${indexPages.length} docs pages and ${referenceFiles.length} reference files, each linked from llms.txt (#4537); ${tabPlaces.length} Theme tabs and sub-pages, each a row in the lever table, and ${tabLists} marked tab lists in the studio README, each as the tab row draws it (#4848, #4831); ${RETIRED.length} retired drawer names in no guide, and ${unread.length} UPDATE_COPY strings nothing reads left out of the labels (#5980).`);
