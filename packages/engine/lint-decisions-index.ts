/**
 * CURRENT-DECISIONS INDEX GATE (#886) — every recorded decision is indexed, and every index row
 * resolves to a real decision.
 *
 *   npx tsx packages/engine/lint-decisions-index.ts
 *   npx tsx packages/engine/lint-decisions-index.ts --accept    # add NEW headings only, each as a file and a table row; never rewrites
 *
 * ── THE GAP THIS CLOSES ─────────────────────────────────────────────────────────────────────────
 *
 * Nothing anywhere catches a decision superseded by a later one, or a decision that exists only in an
 * issue thread with no doc pointing at it. `docs/42-current-decisions.md` is the router; this is what
 * keeps it honest. Read `docs/34-gate-independence.md` before touching this file — it names the shape
 * this gate exists to avoid (shape 9's "forward alone" trap, generalized past one document's promise
 * list to #670/#807's directory-scale version of the same rule) and the both-directions arm below is
 * the one that does the work.
 *
 * ── THE CONVENTION (docs/42) ────────────────────────────────────────────────────────────────────
 *
 * A decision-recording section is a heading, `##` through `####`, matching:
 *
 *   Decided (YYYY-MM-DD, #NNN): <title>          — or, with no owning issue:
 *   Decided (YYYY-MM-DD): <title>
 *
 * lifted verbatim from the two instances that already existed in `docs/28` before this gate did
 * (§5.1, §5.2). Heading-level, not inline — an inline `**Decision:**` paragraph is not a section a
 * reader can be routed to, and is not reliably distinguishable from ordinary bold emphasis at scale
 * (the same scope-vs-promise gap #704 found checking a whole file instead of a declared region).
 * Docs predating the convention are named as a known gap in `docs/42`, not silently migrated.
 *
 * `docs/00-progress.md` is exempt by genre, the same exemption `lint-layout-claims.ts` and
 * `lint-advisory-expiry.ts` grant it: its dated entries describe the repo as it was, so a decision
 * recorded there is correct prose forever and is not this file's subject — the topic doc is.
 * `docs/42-current-decisions.md` itself is excluded from the scan (its own convention section quotes
 * the pattern in prose, which is not a citation of a real decision).
 *
 * ── WHY THE BASELINE IS AUTHORED AND NOT REGENERATED ────────────────────────────────────────────
 *
 * `schema/decisions-index.json` and the files in `schema/decisions/` (#6149) are hand-maintained, the same posture as `token-contract.json`
 * (CLAUDE.md principle 5), `payload-manifest.json` (#674), `paint-census.json` (#758) and
 * `shape-index.json` (#786). A version regenerated from a scan of the docs would classify its own
 * membership and report that as a pass — `docs/34` shape 6, restated: a gate allowed to rewrite what
 * it reads has no memory.
 *
 * ── INDEPENDENCE (docs/34), both directions ─────────────────────────────────────────────────────
 *
 *   ARM A, the row:        EXPECTED = each row in the authored baseline (doc, date, issue, title).
 *                           ACTUAL   = that doc's own `Decided (...)` headings, parsed live.
 *                           A row whose doc/date/issue/title does not match any heading in that doc
 *                           fails — the index claiming a decision that is not (or no longer) there.
 *
 *   ARM B, the converse:   EXPECTED = the set of `Decided (...)` headings the CORPUS actually
 *                           contains — every tracked or not-ignored `docs/**\/*.md` file except
 *                           the exemptions above, parsed live, independent of the baseline.
 *                           ACTUAL   = the baseline's rows.
 *                           A heading with no matching baseline row fails — a decision recorded and
 *                           never indexed, which is the gap #886 exists to close and the one a
 *                           forward-only check cannot see (docs/34, "two adjacent failure modes").
 *
 * Neither side is derived from the other: the baseline is hand-written, the headings are parsed from
 * the live docs tree. A decision moved to a different doc, deleted, or retitled breaks arm A. A new
 * `Decided (...)` heading added anywhere without a matching row breaks arm B.
 *
 * ── THE SECTION POINTER ─────────────────────────────────────────────────────────────────────────
 *
 * A baseline row also carries `section` (e.g. `"9.1"`) — purely a routing aid for a human reading
 * `docs/42`'s table, extracted from the heading's own leading `N.M` prefix where the heading has one.
 * Checked, not decorative: a `section` that no longer matches what the heading's prefix says is a
 * stale pointer, which is exactly the failure `docs/42`'s whole reason for existing is to prevent one
 * level up (a decision, not a directory listing, but the same "which doc §" promise).
 *
 * MUTATIONS VERIFIED (each fails by name, exit 1): retitle a heading the baseline cites · change a
 * baseline row's `doc` to a file that does not carry the heading · delete a heading that is in the
 * baseline · add a new `Decided (...)` heading with no baseline entry · point a baseline row at a
 * `section` number the live heading's prefix disagrees with · narrow the heading regex (fails as
 * SCOPE NOT REPRESENTED against the stated `REQUIRED_DECISION_DOCS`, so a dead detector cannot report a clean
 * zero) · delete one doc's baseline rows and retitle its heading (fails as SCOPE NOT REPRESENTED and REQUIRED
 * DOC NOT INDEXED, #1162; before, the floor was read off the baseline and this reported clean).
 * write a `Decided` heading in a spelling the parse cannot read (NEAR MISS, #1165; before, it was not a heading at all
 * and reported clean) ·
 * delete a decision's file (UNINDEXED DECISION, #6149) · add a file whose decision no doc records (ROW NOT FOUND, #6149) ·
 * delete a row from `docs/42`'s table, or cite an issue there its heading does not (DOCS/42 ROW MISSING / ROW
 * UNINDEXED, arm C, #4305; before, the table was never read and both passed).
 * Negative control: appending a heading plus its baseline row via `--accept` passes.
 *
 * SCOPE — every tracked `docs/**\/*.md` file, and every untracked one git does not ignore (#2358),
 * except `docs/00-progress.md` (genre exemption), its pending fragments under `docs/progress/` (#1807 —
 * the same log before `fold.ts` moves them into it; an index row pointing at a fragment would dangle
 * the moment the fold deleted it) and
 * `docs/42-current-decisions.md` (the index's own convention prose). Representation is asserted, not
 * counted: every doc in the stated `REQUIRED_DECISION_DOCS` (#1162, never read off the baseline) must be
 * cited in the baseline and found carrying at least one `Decided` heading by this run, so a regex that stops matching fails instead of reporting a clean zero
 * (`docs/34` shape 9's cheap tell).
 */

import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = join(import.meta.dirname, '../..');
const BASELINE = 'packages/engine/schema/decisions-index.json';
/** One file per decision (#6149), read beside `BASELINE`'s rows, so two PRs that each record one edit no shared line. `--accept`
 *  writes here. A row added to `BASELINE` still counts, so a PR written before this keeps working. */
const DECISIONS = 'packages/engine/schema/decisions';
const PAGE = 'docs/42-current-decisions.md';
const EXEMPT = new Set(['docs/00-progress.md', 'docs/42-current-decisions.md']);
/** The progress log's pending fragments (#1807) — the log itself, before the fold moves them into it. */
const EXEMPT_PREFIX = 'docs/progress/';

/**
 * A baseline row. `issue` (one) and `issues` (several) are BOTH accepted and normalized on read —
 * see `issuesOf`. One decision owning two issues is real (#1148 + #1150 is the instance), and the
 * single-issue spelling is the overwhelmingly common case, so forcing every row to an array would
 * churn fifteen unrelated rows to express nothing. A row carrying BOTH is refused rather than
 * silently preferring one.
 */
type Decision = {
  date: string;
  issue?: number | null;
  issues?: number[];
  title: string;
  doc: string;
  section: string | null;
};

/** A `Decided (...)` heading, wherever it appears. `section` is the heading's own leading `N.M`
 *  prefix if it has one, else null — never invented. `issues` is in heading order, and `[]` for a
 *  heading with no owning issue. */
type Heading = { doc: string; date: string; issues: number[]; title: string; section: string | null; line: number };

/**
 * ── THE PARSE ADMITS SEVERAL ISSUES, AND THE OLD ONE SILENTLY ADMITTED THE HEADING TO NOTHING ────
 *
 * This used to end `(?:,\s*#(\d+))?\)` — at most ONE `#NNN`, with the closing paren required
 * immediately after it. A heading owning two issues did not fail the ISSUE group; it failed the
 * WHOLE pattern, because after `#1148` the regex wanted `)` and found ` + #1150)`. The optional group
 * then backtracked to matching nothing, the `)` still did not appear after the date, and the line was
 * not a `Decided` heading at all.
 *
 * **That is the defect, and its shape is worse than a rejected heading.** Arm B checks that every
 * `Decided (...)` heading in the corpus has a baseline row; a heading the pattern cannot see is not
 * an unmatched heading, it is not a heading — so arm B has nothing to complain about and the gate
 * reports clean. A decision recorded in the docs and absent from the index passes. `docs/34` shape 9:
 * the detector is anchored on a spelling its subject is free to move past.
 *
 * The corpus shows what that cost: nothing is rejected today because the convention BENT AROUND the
 * gate. `docs/20` §9.10 was written `Decided (2026-08-29, #1148): … and (#1150) …` — the second issue
 * pushed into the TITLE, where it is prose rather than a citation, unreachable by any query over the
 * index. A gate that cannot express a real case does not stop that case arising; it deforms how the
 * case gets written, somewhere the gate is not looking.
 *
 * Now: one or more refs separated by `+`, captured as a list and split.
 *
 * ONE SEPARATOR, NOT TWO. The first version also accepted `,` — tolerant input, and wrong for the same
 * reason a row may not carry both `issue` and `issues`: `citeIssues` only ever RENDERS ` + `, so a
 * heading written with commas would round-trip through `--accept` into a citation spelled differently
 * from the heading it came from, and two spellings of one fact drift apart. Accept exactly what is
 * emitted.
 */
/**
 * A HEADING THAT OPENS WITH "Decided" AND DOES NOT PARSE IS REPORTED, NOT IGNORED (#1165). `HEADING_RE` alone decides what
 * a decision is, so one that missed it (`#3698 R1`, `#2801, Q378`, a colon for the comma) was invisible to arm B: five
 * real decisions sat outside the index that way. Loose on purpose, and never widened into the parse: this asks only
 * whether a line looks like a decision heading. Every scanned heading that opens with the word is one or is a finding.
 */
const NEAR_RE = /^#{1,6}\s+(?:[\d.]+\s+)?Decided\b/i;
const nearMisses = (src: string): { line: number; text: string }[] =>
  src.split('\n').flatMap((text, i) => (NEAR_RE.test(text) && !HEADING_RE.test(text) ? [{ line: i + 1, text }] : []));

const HEADING_RE = /^(#{2,4})\s+(?:([\d.]+)\s+)?Decided\s*\((\d{4}-\d{2}-\d{2})(?:,\s*(#\d+(?:\s*\+\s*#\d+)*))?\)\s*:\s*(.+?)\s*$/;

/** Every `#NNN` in a captured ref list, in heading order. */
const refsIn = (group: string | undefined): number[] =>
  group ? [...group.matchAll(/#(\d+)/g)].map((m) => Number(m[1])) : [];

/**
 * A baseline row's issues, normalized — and the ONE place the two spellings are reconciled, so no
 * other reader has to know there are two. A row carrying both is a defect rather than a preference:
 * whichever this function chose, the other would be a live value nothing reads, which is how the two
 * drift apart.
 */
const issuesOf = (d: Decision): number[] => {
  if (d.issues !== undefined) return [...d.issues];
  return d.issue === null || d.issue === undefined ? [] : [d.issue];
};

/** A row carrying BOTH spellings — checked ONCE, up front, rather than inside `issuesOf`.
 *
 *  The first version of this raised the error from inside `issuesOf`, which is called from `same()`
 *  deep in the comparison. Two things were wrong with that and a mutation found both: `die` is not in
 *  scope there, so the guard CRASHED with a `ReferenceError` instead of reporting — and a crash is not
 *  a failure, it aborts before the rest of the run and reports fewer problems the more broken the
 *  input is (`docs/34`, #680). Validating the baseline before any comparison also puts the message
 *  where a reader expects it: a malformed index is a fact about the file, not about one row's match. */
const bothSpellings = (d: Decision): boolean =>
  d.issues !== undefined && d.issue !== undefined && d.issue !== null;

const sameIssues = (a: number[], b: number[]): boolean =>
  a.length === b.length && a.every((n, i) => n === b[i]);

function headingsIn(doc: string, src: string): Heading[] {
  const out: Heading[] = [];
  src.split('\n').forEach((line, i) => {
    const m = HEADING_RE.exec(line);
    if (m) {
      out.push({
        doc,
        section: m[2] ?? null,
        date: m[3],
        issues: refsIn(m[4]),
        title: m[5],
        line: i + 1,
      });
    }
  });
  return out;
}

const same = (h: Heading, d: Decision): boolean =>
  h.doc === d.doc && h.date === d.date && sameIssues(h.issues, issuesOf(d)) && h.title === d.title;

/** `#a + #b` is the heading spelling, so the citation reads back as what a reader would search for. */
const citeIssues = (ns: number[]): string => (ns.length ? `, ${ns.map((n) => `#${n}`).join(' + ')}` : '');

/** A `Heading` is the one with a source line; everything else here is a baseline `Decision`. */
const isHeading = (d: Decision | Heading): d is Heading => 'line' in d;

const cite = (d: Decision | Heading): string =>
  `${d.doc} — Decided (${d.date}${citeIssues(isHeading(d) ? d.issues : issuesOf(d))}): ${d.title}`;

/**
 * THE WRITE PATH ROUND-TRIPS ITS OWN READ, asserted before either runs (#1160 review).
 *
 * `--accept` builds baseline rows from `Heading`s and the reader turns them back into issue lists. The
 * two were written at different times and the rename to `issues` reached only the reader: the writer
 * still emitted `issue: h.issue`, which `Heading` no longer has, so it wrote `undefined` — and
 * `JSON.stringify` DROPS an undefined value, appending rows with no ref at all. Single-ref decisions
 * lost their ref too, which is the tell that this was a WRITE-path bug and not a multi-ref one, and
 * the next run failed them as ROW NOT FOUND + UNINDEXED. The gate's own remedy text says "run
 * --accept", so the failure walked the user straight back into it.
 *
 * **No gate saw it: engine sources outside `components/` are not typechecked.** A reviewer's
 * `tsc --strict` found it. This asserts the property at runtime instead of relying on that — the two
 * functions must agree for both shapes, and the round trip is the only thing that can say so.
 */
const rowFor = (h: Heading): Decision => ({
  date: h.date,
  ...(h.issues.length > 1 ? { issues: h.issues } : { issue: h.issues[0] ?? null }),
  title: h.title,
  doc: h.doc,
  section: h.section,
});

for (const probe of [[], [1140], [1148, 1150]] as number[][]) {
  const h: Heading = { doc: 'x', date: '2026-01-01', issues: probe, title: 't', section: null, line: 1 };
  const round = issuesOf(JSON.parse(JSON.stringify(rowFor(h))) as Decision);
  if (!sameIssues(round, probe)) {
    // `console.error` + `process.exit`, this file's own idiom — there is no `die` here. Worth the
    // sentence: the FIRST draft of this guard called one, which is the same slip a mutation caught in
    // the both-spellings check on this very PR. A guard that throws instead of reporting is not a
    // guard (`docs/34`, #680).
    console.error(`\n✗ the --accept writer and the baseline reader disagree for ${probe.length} ref(s).`);
    console.error(`    wrote ${JSON.stringify(rowFor(h))} · read back ${JSON.stringify(round)} · expected ${JSON.stringify(probe)}`);
    console.error(
      '\n  A row this gate writes must be a row it can read. The JSON round trip is deliberate: an\n' +
        '  `undefined` field survives in memory and vanishes through `JSON.stringify`, which is exactly\n' +
        '  how the write path lost every ref while looking correct in the object it built.',
    );
    process.exit(1);
  }
}

const accept = process.argv.includes('--accept');
const baseline = JSON.parse(readFileSync(join(repo, BASELINE), 'utf8')) as {
  document: string;
  decisions: Decision[];
};
for (const f of readdirSync(join(repo, DECISIONS)).filter((n) => n.endsWith('.json')).sort()) {
  try { baseline.decisions.push(JSON.parse(readFileSync(join(repo, DECISIONS, f), 'utf8')) as Decision); }
  catch (e) { console.error(`✗ ${DECISIONS}/${f} is not JSON (${(e as Error).message}), so its decision cannot be checked`); process.exit(1); }
}

/** `6149-one-file-per-decision.json`: the decision's first issue, or its date with none, then its title. */
const fileFor = (d: Decision): string => {
  const words = d.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  return `${issuesOf(d)[0] ?? d.date}${words.reduce((s, w) => (s.length + w.length < 60 ? `${s}-${w}` : s), '')}.json`;
};


// Tracked files AND untracked ones git does not ignore (#2358). Tracked-only, a decision doc written and
// not yet `git add`ed was invisible: the gate printed the old heading count and "clean" over exactly the
// file its author had just written, and the miss surfaced only later in CI or not at all. CI sees the same
// set either way, since nothing there is untracked; `.gitignore` still keeps scratch output out.
const listDocs = (...args: string[]): string[] =>
  execSync(`git ls-files ${args.join(' ')} docs`, { cwd: repo, encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter((f) => f.endsWith('.md') && !EXEMPT.has(f) && !f.startsWith(EXEMPT_PREFIX));
const untracked = listDocs('--others', '--exclude-standard');
const tracked = [...listDocs('--cached'), ...untracked];

const allHeadings: Heading[] = [];
const nearFound: { doc: string; line: number; text: string }[] = [];
for (const f of tracked) {
  let src: string;
  try {
    src = readFileSync(join(repo, f), 'utf8');
  } catch {
    continue;
  }
  allHeadings.push(...headingsIn(f, src));
  nearFound.push(...nearMisses(src).map((n) => ({ doc: f, ...n })));
}

const failures: string[] = [];

// ---- NEAR MISS (#1165), self-checked in both directions before it is used ----------------------
{
  const missed = ['### 9.11 Decided (2026-08-30: #1200): t', '### Decided (2026-08-30; #1200): t', '### Decided (2026-08-30, #1200, #1201): t', '### Decided (2026-08-30 – #1200): t',
    '### Decided (2026-11-12, #3698 R1): t', '### Decided (2026-10-16, #2801, Q378): t', '##### Decided (2026-08-30, #1200): t', '### decided (2026-08-30, owner): t'];
  const fine = ['### 9.11 Decided (2026-08-30, #1200): t', '### Decided (2026-08-30): t', '### Decided (2026-08-30, #1 + #2): t', '### What was decided', 'Decided (2026-08-30: #1200): prose, not a heading'];
  for (const l of missed) if (!nearMisses(l).length) failures.push(`NEAR MISS SELF-CHECK: "${l}" is not reported`);
  for (const l of fine) if (nearMisses(l).length) failures.push(`NEAR MISS SELF-CHECK: "${l}" is reported and is not a near miss`);
}
for (const n of nearFound)
  failures.push(
    `NEAR MISS: ${n.doc}:${n.line} — "${n.text.slice(0, 110)}" opens like a decision heading and does not parse, so the index ` +
      `cannot see it. Write \`Decided (YYYY-MM-DD, #NNN): title\`, several issues as \`#1 + #2\`; a question id or a ` +
      `slice name goes at the end of the title.`,
  );

// A baseline row carrying BOTH `issue` and `issues` — a fact about the FILE, checked before any row is
// compared, and reported through this gate's own `failures` path rather than a bespoke exit.
//
// The first version raised this from inside `issuesOf`, which `same()` calls deep in the comparison,
// and a mutation found two things wrong with it at once: there is no `die` in this file, so the guard
// threw a `ReferenceError` — and a crash is not a failure. It aborts the run, so the more malformed the
// index is the FEWER problems get reported (`docs/34`, #680). Placed here, a malformed row reads as
// what it is: a defect in the index, not a mismatch on whichever decision happened to reach it first.
for (const d of baseline.decisions.filter(bothSpellings))
  failures.push(
    `BASELINE ROW CARRIES BOTH \`issue\` AND \`issues\`: ${d.doc} — ${d.title}. One of the two would be a ` +
      'value nothing reads, which is how two spellings of one fact drift apart. Use `issues` for a ' +
      'decision owning several and `issue` for one; never both on a row.',
  );
const lines: string[] = [];

// ---- the baseline's own integrity, before it is used as an oracle ---------------------------
{
  const seen = new Set<string>();
  for (const d of baseline.decisions) {
    const key = `${d.doc}|${d.date}|${d.issue ?? ''}|${d.title}`;
    if (seen.has(key)) {
      failures.push(`BASELINE names the same decision twice: ${cite(d)}. An oracle that disagrees with itself cannot decide anything. It is in ${BASELINE}, ${DECISIONS}/ or both: keep one.`);
    }
    seen.add(key);
  }
}

// ---- ARM A: every baseline row resolves to a real heading in its named doc -------------------
for (const d of baseline.decisions) {
  const docHeadings = allHeadings.filter((h) => h.doc === d.doc);
  const match = docHeadings.find((h) => same(h, d));
  if (!match) {
    failures.push(
      `ROW NOT FOUND: ${cite(d)} — no heading in ${d.doc} matches. Either the section moved/was ` +
        `retitled (update its file in ${DECISIONS}/, or its row in ${BASELINE}, by hand — this is a superseding edit, not an append) or the ` +
        `decision was removed (delete the row and say why in the PR).`,
    );
    continue;
  }
  if (d.section !== match.section) {
    failures.push(
      `SECTION POINTER STALE: ${cite(d)} — ${BASELINE} says §${d.section ?? '(none)'}, the heading's ` +
        `own prefix at ${d.doc}:${match.line} says §${match.section ?? '(none)'}. docs/42's whole ` +
        `reason for existing is that "which doc §" stays true; fix the row's \`section\` field.`,
    );
  }
}

// ---- ARM B: every 'Decided (...)' heading in the corpus has a matching baseline row -----------
const KNOWN_DECISION_DOCS = [...new Set(baseline.decisions.map((d) => d.doc))];
const docsWithHeadings = new Set(allHeadings.map((h) => h.doc));

/**
 * THE SCOPE FLOOR, STATED (#1162). Every doc that carries a `Decided (...)` heading, written here by hand.
 * The floor used to be `KNOWN_DECISION_DOCS`, computed from the baseline this gate guards (docs/34 shape 1):
 * delete a doc's rows AND its headings (or let the regex stop matching in that one doc) and the doc left
 * the scope with them, so the run reported clean over a corpus it had stopped covering. Measured before
 * this fix on docs/46: rows dropped plus the heading retitled → `✓ clean`, exit 0.
 *
 * Checked in both directions, so it cannot go stale silently: a listed doc must be cited in the baseline
 * AND found carrying a heading; a doc the baseline cites, or the corpus scan finds a heading in, must be
 * listed. A doc that gains its first decision is added here in the same PR; one whose decisions are all
 * legitimately removed leaves here in the PR that removes them. The `lint-us-english` `REQUIRED_SURFACES`
 * posture (#514).
 */
const REQUIRED_DECISION_DOCS: readonly string[] = [
  'docs/06-surface-and-content-color-model.md',
  'docs/10-figma-materialization.md',
  'docs/12-token-press-monorepo-eval.md',
  'docs/19-code-library-and-dx.md',
  'docs/20-interactive-color-system.md',
  'docs/28-component-anatomy-schema.md',
  'docs/29-tone-of-voice.md',
  'docs/30-versioning-and-compatibility.md',
  'docs/35-naming-and-packaging.md',
  'docs/41-internal-and-ejected.md',
  'docs/43-agent-instruction-surface.md',
  'docs/44-materialization-renames.md',
  'docs/45-style-guide-generator.md',
  'docs/46-never-detach.md',
  'docs/47-brands-as-modes.md',
  'docs/49-studio-app-and-repo-sync.md',
  'docs/50-brand-words-on-docs-sheets.md',
];
const required = new Set(REQUIRED_DECISION_DOCS);

for (const h of allHeadings) {
  if (!baseline.decisions.some((d) => same(h, d))) {
    failures.push(
      `UNINDEXED DECISION: ${cite(h)} (${h.doc}:${h.line}) has no file in ${DECISIONS}/. Run ` +
        `\`npx tsx packages/engine/lint-decisions-index.ts --accept\`, which adds the file and the table row in ${PAGE}.`,
    );
  }
}

for (const doc of REQUIRED_DECISION_DOCS) {
  if (!docsWithHeadings.has(doc)) {
    failures.push(
      `SCOPE NOT REPRESENTED: ${doc} is in REQUIRED_DECISION_DOCS and this run found no \`Decided (...)\` ` +
        `heading in it at all. Either every decision there was legitimately removed (drop its rows and its ` +
        `REQUIRED_DECISION_DOCS entry in this PR) or the heading regex stopped matching — in which case a ` +
        `clean run means nothing.`,
    );
  }
  if (!KNOWN_DECISION_DOCS.includes(doc)) {
    failures.push(
      `REQUIRED DOC NOT INDEXED: ${doc} is in REQUIRED_DECISION_DOCS and ${BASELINE} cites no decision in ` +
        `it. Rows deleted wholesale take their own coverage with them; restore them, or, if the doc's ` +
        `decisions were legitimately removed, drop its REQUIRED_DECISION_DOCS entry in this PR.`,
    );
  }
}
for (const doc of new Set([...KNOWN_DECISION_DOCS, ...docsWithHeadings])) {
  if (!required.has(doc)) {
    failures.push(
      `DECISION DOC NOT LISTED: ${doc} carries a \`Decided (...)\` heading or a baseline row but is not in ` +
        `REQUIRED_DECISION_DOCS in packages/engine/lint-decisions-index.ts. Add it there, so its coverage ` +
        `cannot leave the scope with its rows.`,
    );
  }
}

// ── ARM C, the page (#4305) ──────────────────────────────────────────────────────────────────────
// docs/42's table is the router a reader uses, and arms A and B never read it: with the heading and the baseline
// row present, deleting the table row passed. Its rows are held to the baseline in BOTH directions, keyed on doc,
// date and issues, with the § agreeing wherever the heading carries a numeric prefix (the decision column is a
// reader's summary, not the heading's title, so it is not compared).
// The table is parsed here from its own cells, not through the heading or baseline readers (docs/34).
export const TABLE_HEADER = '| decision | date | doc § | issue |';
type TableRow = { key: string; sec: string; line: number; text: string; cells: number };
const tableRows = (src: string): TableRow[] | null => {
  const ls = src.split('\n');
  const at = ls.findIndex((l) => l.trim() === TABLE_HEADER);
  if (at < 0) return null;
  const out: TableRow[] = [];
  for (let i = at + 2; i < ls.length && ls[i].trim().startsWith('|'); i++) {
    const cells = ls[i].trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());
    const date = cells[cells.length - 3], docCell = cells[cells.length - 2], issueCell = cells[cells.length - 1];
    const doc = /`([^`]+)`/.exec(docCell)?.[1] ?? `(no doc in "${docCell}")`;
    const sec = /§\s*([\d.]+)/.exec(docCell)?.[1] ?? '';
    const refs = [...issueCell.matchAll(/#(\d+)/g)].map((m) => m[1]).join('+');
    out.push({ key: `${doc} ${date} ${refs ? `#${refs}` : 'no issue'}`, sec, line: i + 1, text: cells[0].slice(0, 70), cells: cells.length });
  }
  return out;
};
const rowKey = (d: Decision): string => {
  const refs = issuesOf(d).join('+');
  return `${d.doc} ${d.date} ${refs ? `#${refs}` : 'no issue'}`;
};
/** Both directions, as multisets: a row the table lacks, and a table row the baseline lacks. */
export const tableDisagreements = (src: string, decisions: Decision[], page = 'docs/42-current-decisions.md'): string[] => {
  const rows = tableRows(src);
  if (rows === null) return [`DOCS/42 TABLE NOT FOUND: ${page} has no \`${TABLE_HEADER}\` header line, so no row in it can be checked`];
  if (!rows.length) return [`DOCS/42 TABLE EMPTY: ${page}'s table has no rows under its header, against ${decisions.length} baseline decision(s)`];
  const out: string[] = [];
  // A `|` in a cell ends it, so the page draws a column too many (#6402). `\|` is the character itself.
  for (const r of rows) if (r.cells !== 4) out.push(`DOCS/42 ROW HAS ${r.cells} CELLS: ${page}:${r.line} ("${r.text}…") should have 4. Write a \`|\` in its text as \`\\|\`.`);
  const left = [...rows];
  for (const d of decisions) {
    // Among rows with this key, one whose § agrees with the heading's own prefix, where the heading has one. The
    // table may name a § the heading carries no prefix for (a parent section); it may not name a different one.
    const want = (d.section ?? '').replace(/\.$/, '');
    const i = left.findIndex((r) => r.key === rowKey(d) && (!want || r.sec === want));
    if (i >= 0) left.splice(i, 1);
    else out.push(`DOCS/42 ROW MISSING: ${cite(d)} is indexed and has no row in ${page}'s table (keyed ${rowKey(d)}). A reader routed by the page never finds it: add the row.`);
  }
  for (const r of left) out.push(`DOCS/42 ROW UNINDEXED: ${page}:${r.line} ("${r.text}…", keyed ${r.key}) matches no file in ${DECISIONS}/ and no ${BASELINE} row. Fix its doc, §, date or issue, or remove it.`);
  return out;
};
{
  // SELF-CHECK (#4305): a synthetic page, so the arm is known to fail by name in both directions before it reads the real one.
  const d1 = { date: '2026-01-01', issue: 1, title: 't', doc: 'docs/x.md', section: '1.2' } as Decision;
  const d2 = { date: '2026-01-02', issue: null, title: 'u', doc: 'docs/y.md' } as Decision;
  const page = (...rows: string[]) => [TABLE_HEADER, '|---|---|---|---|', ...rows, ''].join('\n');
  const r1 = '| T | 2026-01-01 | `docs/x.md` §1.2 | #1 |', r2 = '| U | 2026-01-02 | `docs/y.md` | — |';
  const probes: [string, string[], string][] = [
    ['both rows', tableDisagreements(page(r1, r2), [d1, d2]), ''],
    ['a row deleted', tableDisagreements(page(r2), [d1, d2]), 'DOCS/42 ROW MISSING'],
    ['a row the baseline lacks', tableDisagreements(page(r1, r2), [d2]), 'DOCS/42 ROW UNINDEXED'],
    ['a | in a cell', tableDisagreements(page(r1.replace('T', 'T | t'), r2), [d1, d2]), 'DOCS/42 ROW HAS 5 CELLS'],
    ['a \\| in a cell', tableDisagreements(page(r1.replace('T', 'T \\| t'), r2), [d1, d2]), ''],
    ['the header renamed', tableDisagreements(page(r1, r2).replace('doc §', 'doc'), [d1, d2]), 'DOCS/42 TABLE NOT FOUND'],
  ];
  for (const [label, got, want] of probes)
    if (want ? !got.some((g) => g.startsWith(want)) : got.length)
      failures.push(`DOCS/42 SELF-CHECK: ${label} — expected ${want || 'no failure'}, got ${JSON.stringify(got).slice(0, 200)}`);
}
const page42 = readFileSync(join(repo, PAGE), 'utf8');
failures.push(...tableDisagreements(page42, baseline.decisions));
lines.push(`  page:     ${tableRows(page42)?.length ?? 0} table row(s) in docs/42-current-decisions.md, held to the baseline both ways`);

lines.push(`  baseline: ${baseline.decisions.length} decision(s) across ${KNOWN_DECISION_DOCS.length} doc(s)`);
lines.push(`  corpus:   ${allHeadings.length} 'Decided (...)' heading(s) found across ${tracked.length} scanned file(s)${untracked.length ? `, ${untracked.length} of them untracked (${untracked.join(', ')})` : ''}`);

/** The page with a row for each of `ds`, each after the last row of its own doc, so two new decisions meet only when one doc
 *  owns both. A doc with no row yet goes last. */
export const withRows = (src: string, ds: Decision[]): string => {
  const ls = src.split('\n');
  for (const d of ds) {
    const rows = tableRows(ls.join('\n')) ?? [];
    const after = rows.filter((r) => r.key.startsWith(`${d.doc} `)).at(-1) ?? rows.at(-1);
    if (!after) throw new Error(`${PAGE} has no table to add a row to`);
    const sec = d.section ? ` §${d.section.replace(/\.$/, '')}` : '';
    ls.splice(after.line, 0, `| ${d.title.replace(/\|/g, '\\|')} | ${d.date} | \`${d.doc}\`${sec} | ${issuesOf(d).map((n) => `#${n}`).join(' + ') || '—'} |`);
  }
  return ls.join('\n');
};
{
  // SELF-CHECK (#6402): a title with a `|` in it is written as one cell, so the page and the check both read four.
  const d = { date: '2026-01-03', issue: 3, title: 'use A | B', doc: 'docs/x.md', section: null } as Decision;
  const got = withRows([TABLE_HEADER, '|---|---|---|---|', '| T | 2026-01-01 | `docs/x.md` | #1 |', ''].join('\n'), [d]).split('\n')[3];
  const want = '| use A \\| B | 2026-01-03 | `docs/x.md` | #3 |';
  if (got !== want) failures.push(`DOCS/42 SELF-CHECK: a | in a title — --accept writes ${got}, not ${want}`);
}

if (accept) {
  const knownKeys = new Set(baseline.decisions.map((d) => `${d.doc}|${d.date}|${issuesOf(d).join('+')}|${d.title}`));
  const added = allHeadings.filter((h) => !knownKeys.has(`${h.doc}|${h.date}|${h.issues.join('+')}|${h.title}`));
  const conflicts = failures.filter((f) => f.startsWith('ROW NOT FOUND') || f.startsWith('SECTION POINTER STALE'));
  if (conflicts.length) {
    console.error('✗ --accept refuses: an EXISTING row disagrees with the docs, which is not an append.\n');
    for (const c of conflicts) console.error(`  · ${c}`);
    console.error(
      '\n  `--accept` appends only, so a superseding rewrite cannot be waved through by running the gate.\n' +
        `  Fix the disagreeing file(s) in ${DECISIONS}/, or row(s) in ${BASELINE}, by hand, then rerun.`,
    );
    process.exit(1);
  }
  if (!added.length) {
    console.log('Nothing to append — the baseline already covers every Decided heading in the corpus.');
    process.exit(0);
  }
  // Written in the SAME two spellings the reader accepts (#1160 review, `rowFor`): `issues` for a decision owning several,
  // `issue` for one or none.
  const rows = added.map(rowFor);
  const taken = rows.map(fileFor).filter((f, i, all) => existsSync(join(repo, DECISIONS, f)) || all.indexOf(f) !== i);
  if (taken.length) {
    console.error(`✗ --accept refuses: ${taken.join(', ')} would hold two decisions. Two of one issue's titles start with the same words: make one say what is different.`);
    process.exit(1);
  }
  const missing = rows.filter((d) => tableDisagreements(page42, baseline.decisions.concat(d)).some((f) => f.startsWith('DOCS/42 ROW MISSING') && f.includes(cite(d))));
  writeFileSync(join(repo, PAGE), withRows(page42, missing));
  for (const d of rows) writeFileSync(join(repo, DECISIONS, fileFor(d)), `${JSON.stringify(d, null, 2)}\n`);
  console.log(`✓ added ${rows.length} decision(s), and ${missing.length} row(s) to ${PAGE}:`);
  for (const d of rows) console.log(`  · ${DECISIONS}/${fileFor(d)}`);
  console.log('\n  The row says the heading\'s title. Reword it there if a reader would need more.');
  process.exit(0);
}

console.log('Current-decisions index gate (#886)');
for (const l of lines) console.log(l);

if (failures.length) {
  console.error(`\n✗ ${failures.length} failure(s):\n`);
  for (const f of failures) console.error(`  · ${f}\n`);
  process.exit(1);
}

console.log(
  '  ✓ clean — every indexed decision resolves to a real heading, and every Decided heading in the\n' +
    "    docs corpus is indexed. Note the limit: this proves a cited section exists and is pointed at\n" +
    '    correctly, not that the index\'s prose SUMMARY of the decision is still accurate — that\n' +
    '    judgment is prose, and review is its only guard.',
);
