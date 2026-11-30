/**
 * CLIENT-ID GATE (#4645) — no client name or fixture id in the tree, outside the paths that keep them on purpose.
 *
 *   npx tsx packages/engine/lint-client-ids.ts
 *   npx tsx packages/engine/lint-client-ids.ts --hash "<name>"  # print a deny-list hash entry; writes nothing
 *
 * ── WHY ─────────────────────────────────────────────────────────────────────────────────────────
 *
 * The repo is public, and two of its regression fixtures carried ids that read as client names. #4645 renamed them in
 * phases (`docs/superpowers/brand-id-rename-proposal.md` §5). This gate landed first, as a ratchet (owner decision
 * Q7 A), so nothing grew while the renames were in flight. Phase 5 emptied the baseline, deleted it, and made the
 * gate absolute: any hit outside the allowlist and the exemptions below fails.
 *
 * ── WHAT IT READS ───────────────────────────────────────────────────────────────────────────────
 *
 * Every tracked file (`git ls-files`): its PATH, and its CONTENTS unless it is binary (a NUL byte in its first 8 KiB).
 * Binary files are counted and reported, never skipped silently. Each is matched against `CLIENT_DENY_LIST` in
 * `client-ids.ts`, the one constant `lint-voice.ts` also reads:
 *
 *   - `names`  — the full display names (#1824), as patterns.
 *   - `ids`    — the fixture ids, as patterns; the two-letter id only in id positions.
 *   - `hashes` — every further client name, as the SHA-256 of its normalized form (Q6 A). The gate hashes each word
 *                and each phrase of each listed length in every path and file, and compares; words split at case
 *                boundaries too (`fooBarTheme`), and a multi-word name's `joined` digest is compared with each single
 *                word, so the name run together (`foobar`) is found. Each run of case-split parts of one token, the
 *                whole token included, is rejoined and compared too, so a one-word name in camel casing (`FooBar`)
 *                is still found. A multi-word entry without a real `joined` fails by name. So the list never
 *                spells a name out, and neither does this gate's output: a hashed hit is named by its hash prefix.
 *                An entry with `id: true` is a hashed id (a retired brand root, say): its rule is
 *                `client-id:sha256-id:<prefix>`, and it is treated like `ids`, fold inputs included.
 *
 * Two hits that overlap are one hit, credited to the first rule in list order (ids before names), so `wendys` counts
 * once and not as both an id and a name.
 *
 * ── THE RULE ────────────────────────────────────────────────────────────────────────────────────
 *
 * Every hit outside the allowlist and the exemptions fails (`HIT`), listed by rule and `path:line`. There is no
 * baseline and no `--accept`: phase 5 emptied the ratchet (#4645), so the expected count is zero everywhere a name is
 * not kept on purpose, and that zero is written here, not read from a file the gate could rewrite.
 *
 * Two kinds of text are not read for names, because they hold no prose:
 *
 *   - A base64 `data:` URI. Encoded bytes split at case boundaries into short words, and a short hashed id turns up in
 *     them by chance (it did, in two design mockups, #4702). Such a URI is blanked before the scan, length kept, so
 *     line numbers stay true. A name typed in plain text next to one is still found.
 *   - `ALLOWED_TERMS`: a fixture value the owner kept that carries an id inside it (the `ref-standard` typeface family,
 *     Q-P2.2 A). A hit wholly inside such a term is dropped. The same id outside the term is still a hit.
 *
 * ── THE ALLOWLIST ───────────────────────────────────────────────────────────────────────────────
 *
 * `ALLOWLIST` names the paths that keep the names on purpose: the fold-owned history (owner decision Q3 A: forward
 * only), a cache of GitHub titles (Q-P2.4 A), the fold's own inputs, the deny-list and the two gates that read it, and
 * the proposal. Each entry is a path or a glob (`*` within a segment, `**` across them) and must match at least one
 * tracked file, so an entry left behind by a rename fails instead of quietly widening. An entry with `rules` exempts
 * those rules only: every other rule is still read there (TokenPress's sample root, a guest's own fixture data).
 *
 * `LINE_EXEMPTIONS` keep a hit on one line of one file: a history record outside the fold-owned files (the contract
 * history in `version.ts`, Q-P3.3 A) or a register literal that must spell a retired root to migrate a file
 * (`materialization-renames.ts`, Q-P4.1 A). Each names its file, a piece of the line's text and the rules it keeps.
 * It must match exactly one line, and that line must still carry a hit of one of its rules, or it fails as STALE, so
 * an exemption cannot outlive its hit or widen to a second line.
 *
 * Two entries, the fold's inputs (`docs/progress/pending/**`, `packages/engine/changes/**`), are exempt from the id
 * rules only (owner decision Q-a A, 2026-11-28). Progress prose legitimately names the fixture ids, and the fold
 * can't edit what it copies. But the fold copies both verbatim into public history, so their contents are still read,
 * and a full client name or a hashed name there fails outright (`FOLD INPUT`). A hashed id
 * (`id: true`) is an id, so it is exempt there like the plain ids. Their paths
 * are read too, since a fold input's file name comes from its branch name. A binary one has its path read only and
 * is counted apart.
 *
 * ── PROOF THE GATE CAN SEE ──────────────────────────────────────────────────────────────────────
 *
 *   - `CLIENT_ID_SELF_CHECK` runs `hitsOf`, the function the scan runs, over planted strings that must and must not
 *     be flagged (the proposal's cases), plus the planted hash word and a planted two-word name, spaced, camelCase
 *     and run together.
 *   - `PLANTED_ARM` is a real tracked file outside the allowlist. The scan must reach it and find exactly its planted
 *     hits, the hashed one included. This proves the walk reaches real paths and the hash path reads real files, not
 *     only strings. Its hits are the gate's own, the one file whose hits are expected rather than failed. Moved into
 *     an allowlisted path, or out of the walk, it fails by name. (The proposal put it under `test-arms/`, but that directory is
 *     `lint-test-arms.ts`'s registry, which reads every file in it as an arm.)
 *   - `SURFACES`: each of `packages/`, `apps/`, `docs/`, `tools/`, `reference/` and `.github/` must contribute at least
 *     one scanned file, so a narrowed walk cannot pass by seeing less.
 *
 * ── ITS LIMIT ───────────────────────────────────────────────────────────────────────────────────
 *
 * It finds the names it is given. A client nobody has listed is not found; the owner extends the list (Q6). The
 * two-letter id is matched only in the positions the patterns name (a bare lower-case `nb` word is not one, since it is
 * an ordinary local name), so an id in a new position is missed until a pattern and a self-check sample are added. It
 * reads tracked files only, not the built bundles: those are `lint-voice.ts`'s, and they are built from tracked
 * sources this gate reads. A name inside a base64 `data:` URI is not read (see THE RULE). A hashed name is found as whole words, split at case boundaries,
 * or run together as one whole word; run together INSIDE a longer word (`foobartheme`, all one case) it is missed, and
 * so is a spelling the normalization does not fold (an apostrophe dropped, a digit-to-letter boundary). An acronym
 * with a lower-case suffix splits in the wrong place (`APIs` → `AP` + `Is`), so a hashed name in capitals with a
 * lower-case suffix (`FOOs` → `fo` + `os`) is missed. Runs are rejoined across at most `MAX_RUN` parts of one token,
 * so a name cut into more case parts than that is missed. So type each name in its brand casing when running `--hash`:
 * each capital inside the name becomes a word boundary, and the entry then matches the brand's spelling phrase by
 * phrase instead of relying on a rejoin. A line exemption keeps every hit of its rules on its one line, not a
 * count of them, so a second hit added to an exempted line passes: the summary's "on N exempted lines" total rises,
 * and nothing fails.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIENT_DENY_LIST } from './client-ids.ts';
import type { DenyHash } from './client-ids.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const TAG = 'lint-client-ids';
if (process.argv.includes('--accept')) {
  console.error(`${TAG}: there is no baseline to accept. Phase 5 of #4645 closed the ratchet: every hit outside the allowlist fails. Rename the id, or (only if it must stay) add a narrow exemption with its reason and say why in the PR.`);
  process.exit(2);
}

// ---- normalization and hashing (shared with `--hash`, so a pasted entry matches what the scan computes) ----------
/** The words of a text, normalized: curly apostrophes made straight, letters and digits, with an apostrophe kept
 *  only inside a word, split again at case boundaries (`fooBar` → foo bar, `FOOBar` → foo bar), then lowercased.
 *  Each with its offset in the original text, for line numbers, and `tok`, the ordinal of the unsplit token it came
 *  from, so the scan can rejoin the parts. */
const CASE_BOUNDARY = /(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u;
export const normalizeWords = (txt: string): { word: string; index: number; tok: number }[] =>
  [...txt.replace(/[\u2018\u2019]/g, "'").matchAll(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu)].flatMap((m, tok) => {
    let index = m.index!;
    return m[0].split(CASE_BOUNDARY).map((part) => { const w = { word: part.toLowerCase(), index, tok }; index += part.length; return w; });
  });
/** The most case-split parts of one token the scan rejoins as a run (see `hitsOf`), so a long mixed-case blob (an
 *  inlined base64 string, say) costs a bounded number of digests. */
const MAX_RUN = 6;
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');

if (process.argv.includes('--hash')) {
  const name = process.argv[process.argv.indexOf('--hash') + 1] ?? '';
  const words = normalizeWords(name).map((w) => w.word);
  if (!words.length) { console.error(`${TAG}: --hash needs a name: --hash "<the name>"`); process.exit(2); }
  // The entry only. The name itself is never echoed, so a terminal log or a pasted transcript does not carry it.
  const joined = words.length > 1 ? `, joined: '${sha256(words.join(''))}'` : '';
  console.log(`{ sha256: '${sha256(words.join(' '))}', words: ${words.length}${joined} },`);
  process.exit(0);
}

// ---- the planted arm ------------------------------------------------------------------------------------------
// A made-up word, not a name, hashed the way a real entry is. It is scanned with the real hashes, so the hash path
// runs over the tree on every run, even while `CLIENT_DENY_LIST.hashes` is empty.
const PLANTED_WORD = 'quorvalinth';
const PLANTED_HASH: DenyHash = { sha256: 'c608275db08efdc338de13951301f91952032fb7a92dc9217d83ff6098ae273e', words: 1 };
// A made-up two-word name, so the case-boundary split and the run-together digest are tested too. Self-check only:
// it is in no tracked file outside this gate.
const CAMEL_WORD = `${PLANTED_WORD[0].toUpperCase()}${PLANTED_WORD.slice(1, 4)}${PLANTED_WORD[4].toUpperCase()}${PLANTED_WORD.slice(5)}`;
const RUN_AT_LIMIT = 'QuOrVaLiNtH'; // Qu|Or|Va|Li|Nt|H: 6 parts
const RUN_PAST_LIMIT = 'qUoRVaLiNtH'; // q|Uo|R|Va|Li|Nt|H: 7 parts
const PLANTED_PAIR = ['zentrava', 'morquil'];
const PLANTED_PAIR_HASH: DenyHash = { sha256: '5d9afaf19495721a285a02c16b9323733ac2d15b2ad89a42bda33567d5b5b86c', words: 2, joined: '5245e04d9045ed5baaf598a2cc87cd733d64b7df753375fc9bf9f9e5289e3cb5' };
// A made-up id, hashed as an `id: true` entry, so the id-hash path (its own rule, failed like an id, exempt in a fold input)
// runs over the tree and the self-checks on every run.
const PLANTED_ID_WORD = 'vexmordal';
const PLANTED_ID_HASH: DenyHash = { sha256: '0e5f4eb8540c7dd01b06ae06fa0a4e4947903d0d2a5b1911f6a02f975ddf8f95', words: 1, id: true };
const PLANTED_ARM = 'packages/engine/fixtures/client-id-arm.txt';
/** What the scan must find in `PLANTED_ARM`, as `rule@line`, in order. */
const PLANTED_EXPECT = (hashRule: string, hashIdRule: string): string[] => [
  'client-id:wendys@3', 'client-id:nb@4', 'client-id:nbds@5', 'client-id:nb@6', `${hashRule}@7`, `${hashIdRule}@8`,
];

// ---- the rules ------------------------------------------------------------------------------------------------
type Hit = { rule: string; index: number; end: number };
const hashRule = (h: DenyHash): string => `client-id:${h.id ? 'sha256-id' : 'sha256'}:${h.sha256.slice(0, 12)}`;
const PATTERNS = [
  ...CLIENT_DENY_LIST.ids.map(({ name, re }) => ({ rule: `client-id:${name}`, re })),
  ...CLIENT_DENY_LIST.names.map(({ name, re }) => ({ rule: `client-name:${name}`, re })),
];
const HASHES: DenyHash[] = [...CLIENT_DENY_LIST.hashes, PLANTED_HASH, PLANTED_PAIR_HASH, PLANTED_ID_HASH];
const PLANTED_COUNT = 3;
const HASH_BY_DIGEST = new Map(HASHES.map((h) => [h.sha256, h]));
/** A multi-word name run together is one word, so each single word is also compared with the `joined` digests. */
const HASH_BY_JOINED = new Map(HASHES.flatMap((h) => (h.joined ? [[h.joined, h] as const] : [])));
const PHRASE_LENGTHS = [...new Set(HASHES.map((h) => h.words))];
const digestMemo = new Map<string, string>();
const digestOf = (s: string): string => { let d = digestMemo.get(s); if (d === undefined) { d = sha256(s); digestMemo.set(s, d); } return d; };

/** A base64 `data:` URI: encoded bytes, not prose (see THE RULE). Blanked before the scan, length kept. */
const DATA_URI = /data:[\w.+-]+\/[\w.+-]+(?:;[\w.+-]+=[\w.+-]+)*;base64,[A-Za-z0-9+/=]+/g;
/** Fixture values the owner kept that carry an id inside them. A hit wholly inside one is dropped (see THE RULE). */
const ALLOWED_TERMS: { re: RegExp; why: string }[] = [
  { re: /\bwendys[-\s]?fresh\b|\bwendy['\u2019]s fresh\b/gi, why: "the ref-standard fixture's typeface family and its display name, kept as the brand's type (Q5 A, Q-P2.2 A)" },
];

/** Every hit in a text, overlaps collapsed to the first rule in list order (patterns, then hashes). A caller that
 *  passes `masked` gets the number of hits dropped for lying wholly inside an `ALLOWED_TERMS` match added to it. */
export const hitsOf = (input: string, masked?: { n: number }): Hit[] => {
  const txt = input.replace(DATA_URI, (m) => ' '.repeat(m.length));
  const raw: (Hit & { rank: number })[] = [];
  PATTERNS.forEach(({ rule, re }, rank) => {
    for (const m of txt.matchAll(re)) raw.push({ rule, index: m.index!, end: m.index! + m[0].length, rank });
  });
  const words = normalizeWords(txt);
  for (const n of PHRASE_LENGTHS) {
    for (let i = 0; i + n <= words.length; i++) {
      const h = HASH_BY_DIGEST.get(digestOf(n === 1 ? words[i].word : words.slice(i, i + n).map((w) => w.word).join(' ')));
      if (h) {
        const last = words[i + n - 1];
        raw.push({ rule: hashRule(h), index: words[i].index, end: last.index + last.word.length, rank: PATTERNS.length + HASHES.indexOf(h) });
      }
    }
  }
  if (HASH_BY_JOINED.size) {
    for (const w of words) {
      const h = HASH_BY_JOINED.get(digestOf(w.word));
      if (h) raw.push({ rule: hashRule(h), index: w.index, end: w.index + w.word.length, rank: PATTERNS.length + HASHES.indexOf(h) });
    }
  }
  // The case split must not lose what the unsplit token held: a one-word name in its brand's camel casing
  // (`FooBar`), or a run-together name followed by a suffix (`FooBarTheme`). So every run of two or more parts of
  // one token, the whole token included, is rejoined and compared with the one-word and the `joined` digests.
  for (let s = 0; s < words.length; s++) {
    for (let e = s + 1; e < words.length && e - s < MAX_RUN && words[e].tok === words[s].tok; e++) {
      const d = digestOf(words.slice(s, e + 1).map((w) => w.word).join(''));
      const h = HASH_BY_DIGEST.get(d) ?? HASH_BY_JOINED.get(d);
      if (h && (h.joined === d || h.words === 1)) raw.push({ rule: hashRule(h), index: words[s].index, end: words[e].index + words[e].word.length, rank: PATTERNS.length + HASHES.indexOf(h) });
    }
  }
  // One sweep in text order: a hit that overlaps the last one kept replaces it only if its rule ranks higher.
  raw.sort((a, b) => a.index - b.index || a.rank - b.rank);
  const kept: (Hit & { rank: number })[] = [];
  for (const h of raw) {
    const last = kept[kept.length - 1];
    if (last && h.index < last.end) { if (h.rank < last.rank) kept[kept.length - 1] = h; continue; }
    kept.push(h);
  }
  const terms = ALLOWED_TERMS.flatMap(({ re }) => [...txt.matchAll(re)].map((m) => [m.index!, m.index! + m[0].length] as const));
  const out = kept.filter((h) => !terms.some(([a, b]) => h.index >= a && h.end <= b));
  if (masked) masked.n += kept.length - out.length;
  return out.map(({ rule, index, end }) => ({ rule, index, end }));
};

// ---- the self-check: does `hitsOf` see what it claims to? ---------------------------------------------------
const CLIENT_ID_SELF_CHECK: { sample: string; want: string | null }[] = [
  { sample: 'packages/engine/examples/wendys.design.md', want: 'client-id:wendys' },
  { sample: "brands: ['nb', 'aurora']", want: 'client-id:nb' },
  { sample: 'packages/engine/out/nb.tokens.json', want: 'client-id:nb' },
  { sample: '{nbds.pds.color.neutral-cool.850}', want: 'client-id:nbds' },
  { sample: 'import { nbTheme } from "./theme-nb.ts"', want: 'client-id:nb' },
  { sample: 'out/figma/nb/core.json', want: 'client-id:nb' },
  { sample: 'the regression gate, nb-regression.ts', want: 'client-id:nb' },
  { sample: 'reference/New Balance/tokens', want: 'client-name:new balance' },
  { sample: 'examples/nb-redesign.design.md', want: 'client-id:nb' },
  { sample: `a stray ${PLANTED_WORD.toUpperCase()} in prose`, want: hashRule(PLANTED_HASH) },
  { sample: `the ${PLANTED_PAIR.join(' ')} rollout`, want: hashRule(PLANTED_PAIR_HASH) },
  { sample: `const ${PLANTED_PAIR[0]}${PLANTED_PAIR.slice(1).map((w) => w[0].toUpperCase() + w.slice(1)).join('')}Theme = {}`, want: hashRule(PLANTED_PAIR_HASH) },
  { sample: `import theme from './${PLANTED_PAIR.join('')}.json'`, want: hashRule(PLANTED_PAIR_HASH) },
  { sample: `const ${PLANTED_PAIR.join('')}Theme = {}`, want: hashRule(PLANTED_PAIR_HASH) },
  { sample: `${PLANTED_PAIR[0]}s ${PLANTED_PAIR[1]}ia`, want: null },
  { sample: `{${PLANTED_ID_WORD}.core.palette.red.500}`, want: hashRule(PLANTED_ID_HASH) },
  { sample: `out/figma/x/${PLANTED_ID_WORD}/core.json`, want: hashRule(PLANTED_ID_HASH) },
  // The one-word planted name in a camel casing, which the case split cuts in two.
  { sample: `brand: '${CAMEL_WORD}'`, want: hashRule(PLANTED_HASH) },
  { sample: `const ${CAMEL_WORD}Theme = {}`, want: hashRule(PLANTED_HASH) },
  // The planted word cut into exactly MAX_RUN case parts is found; cut into one more, it is not (the recorded limit).
  // Spelled literally, so lowering MAX_RUN fails the first and raising it fails the second.
  { sample: `brand: '${RUN_AT_LIMIT}'`, want: hashRule(PLANTED_HASH) },
  { sample: `brand: '${RUN_PAST_LIMIT}'`, want: null },
  // The abbreviation and the derived names phase 5 renamed (Q-P3.1 A, Q-P3.4 A).
  { sample: '      - name: NB regression', want: 'client-id:nb' },
  { sample: "the NB fixture's red", want: 'client-id:nb' },
  { sample: 'const ICON_NB_SCOPES = []', want: 'client-id:nb' },
  { sample: 'const NB_ROOT = x', want: 'client-id:nb' },
  { sample: 'const nbVar = vars[0]', want: 'client-id:nb' },
  { sample: "brand: 'nb-master'", want: 'client-id:nb' },
  { sample: "while nb's two values differ", want: 'client-id:nb' },
  { sample: "'round nb\\'s 24px corner'", want: 'client-id:nb' },
  { sample: "v.id.replace('VariableID:', 'VariableID:nb-')", want: 'client-id:nb' },
  { sample: 'and `-nb` for the regression theme', want: 'client-id:nb' },
  { sample: 'out/{nb,prism3,aurora}.tokens.json', want: 'client-id:nb' },
  { sample: 'const { nb, x } = pair; f(a,nb)', want: null },
  { sample: 'the UNBOUND paint and an xdNBRv blob', want: null },
  // A base64 data: URI is not read; the same words outside one are.
  { sample: `url(data:font/woff2;base64,AAAA+${PLANTED_WORD}+NB+wendys/AAAA=)`, want: null },
  { sample: `base64,AAAA+${PLANTED_WORD}+NB`, want: hashRule(PLANTED_HASH) },
  // The kept typeface family (Q-P2.2 A) is not a hit; the id or the name outside it is.
  { sample: 'fontFamily: wendysFresh', want: null },
  { sample: `"wendysFresh Fallback", --font-wendys-fresh, Wendy\u2019s Fresh`, want: null },
  { sample: 'the wendys menu', want: 'client-id:wendys' },
  { sample: "Wendy's menu", want: 'client-name:wendy' },
  { sample: 'const nb = box(x)', want: null },
  { sample: 'a snb-redesigned layout', want: null },
  { sample: 'a&nbsp;b and &nbsp;', want: null },
  { sample: 'the weights strike a new balance between the two', want: null },
];
const failures: string[] = [];
const fail = (s: string): void => { failures.push(s); };
for (const { sample, want } of CLIENT_ID_SELF_CHECK) {
  const rules = hitsOf(sample).map((h) => h.rule);
  if (want === null ? rules.length > 0 : !rules.includes(want)) {
    fail(`SELF-CHECK  "${sample}" should ${want ? `be flagged as ${want}` : 'not be flagged'} (got: ${rules.join(', ') || 'nothing'})`);
  }
}
for (const [spelling, parts] of [[RUN_AT_LIMIT, MAX_RUN], [RUN_PAST_LIMIT, MAX_RUN + 1]] as const) {
  const got = normalizeWords(spelling);
  if (got.length !== parts || got.map((w) => w.word).join('') !== PLANTED_WORD) fail(`SELF-CHECK  "${spelling}" should be the planted word in ${parts} case parts (MAX_RUN ${MAX_RUN}${parts > MAX_RUN ? ' + 1' : ''}), got ${got.length}: re-spell the sample with MAX_RUN`);
}
if (sha256(PLANTED_WORD) !== PLANTED_HASH.sha256) fail(`SELF-CHECK  PLANTED_HASH is not the SHA-256 of the planted word, so the hash path is untested`);
if (sha256(PLANTED_ID_WORD) !== PLANTED_ID_HASH.sha256 || !PLANTED_ID_HASH.id || hashRule(PLANTED_ID_HASH) === hashRule({ ...PLANTED_ID_HASH, id: undefined })) fail(`SELF-CHECK  PLANTED_ID_HASH is not the SHA-256 of the planted id with id: true and a rule of its own, so the id-hash path is untested`);
if (sha256(PLANTED_PAIR.join(' ')) !== PLANTED_PAIR_HASH.sha256 || sha256(PLANTED_PAIR.join('')) !== PLANTED_PAIR_HASH.joined) fail(`SELF-CHECK  PLANTED_PAIR_HASH is not the SHA-256 of the planted pair (spaced and joined), so the multi-word hash path is untested`);

// ---- the hash entries: is each one whole? -------------------------------------------------------------------
// The gate cannot check a digest without the name, but it can refuse an entry that silently drops a detection: a
// multi-word name with no `joined`, or with `joined` equal to the spaced digest, is never found run together.
const hashEntryProblem = (h: DenyHash): string | null => {
  if (!/^[0-9a-f]{64}$/.test(h.sha256)) return 'sha256 is not a 64-character hex digest';
  if (!Number.isInteger(h.words) || h.words < 1) return `words is ${h.words}, not a whole number of at least 1`;
  if (h.words > 1 && !h.joined) return `has ${h.words} words but no joined digest, so the name run together is not found`;
  if (h.words > 1 && h.joined === h.sha256) return 'joined equals the spaced digest, so the name run together is not found';
  if (h.joined !== undefined && !/^[0-9a-f]{64}$/.test(h.joined)) return 'joined is not a 64-character hex digest';
  return null;
};
// Made-up names, never a client's.
const HASH_ENTRY_SELF_CHECK: { label: string; entry: DenyHash; bad: boolean }[] = [
  { label: 'a two-word entry with no joined', entry: { sha256: sha256('vellmar oskiri'), words: 2 }, bad: true },
  { label: 'a two-word entry whose joined is its spaced digest', entry: { sha256: sha256('vellmar oskiri'), words: 2, joined: sha256('vellmar oskiri') }, bad: true },
  { label: 'the planted pair', entry: PLANTED_PAIR_HASH, bad: false },
  { label: 'the planted word', entry: PLANTED_HASH, bad: false },
  { label: 'the planted id', entry: PLANTED_ID_HASH, bad: false },
];
for (const { label, entry, bad } of HASH_ENTRY_SELF_CHECK) {
  const problem = hashEntryProblem(entry);
  if (bad !== (problem !== null)) fail(`SELF-CHECK  hash entry check: ${label} should be ${bad ? 'refused' : 'accepted'} (got: ${problem ?? 'accepted'})`);
}
for (const h of CLIENT_DENY_LIST.hashes) {
  const problem = hashEntryProblem(h);
  if (problem) fail(`HASH ENTRY  client-ids.ts entry ${hashRule(h)} ${problem} — re-run --hash and paste the whole line it prints`);
}

// ---- the allowlist ------------------------------------------------------------------------------------------
// `scope: 'ids'` exempts a path from the id rules only: its contents are still read, and any full or hashed name in
// them fails outright (Q-a A). `rules` exempts a path from those rules only: every other rule is read there as
// anywhere. Every other entry is exempt from everything.
const ALLOWLIST: { glob: string; why: string; scope?: 'ids'; rules?: string[] }[] = [
  { glob: 'docs/00-progress.md', why: 'fold-owned history (Q3 A)' },
  { glob: 'docs/progress/archive/**', why: 'fold-owned history (Q3 A)' },
  { glob: 'docs/progress/pending/**', scope: 'ids', why: 'the fold carries each entry verbatim into docs/00-progress.md' },
  { glob: 'packages/engine/CHANGELOG.md', why: 'fold-owned history (Q3 A)' },
  { glob: 'packages/engine/changes/**', scope: 'ids', why: 'the fold carries each note verbatim into the CHANGELOG and a release page' },
  { glob: 'docs/public/releases/**', why: 'fold-owned history (Q3 A)' },
  { glob: 'packages/engine/client-ids.ts', why: 'the deny-list itself' },
  { glob: 'packages/engine/lint-client-ids.ts', why: 'this gate: its self-check spells the cases' },
  { glob: 'packages/engine/lint-voice.ts', why: 'reads the deny-list; its client-name self-check spells the cases' },
  { glob: 'docs/superpowers/brand-id-rename-proposal.md', why: 'the proposal names the two ids it renames' },
  { glob: 'tools/forward-claim-check/issue-states.json', why: 'a cache of GitHub issue and PR titles, which history keeps as written (Q-P2.4 A)' },
  { glob: 'apps/tokenpress/**', rules: ['client-id:nbds'], why: "TokenPress's own sample data uses the retired root as its sample namespace; the guest is not aligned with the engine (#4645 phase 5, Q-P4.3 A)" },
];
// Each keeps the hits of `rules` on the one line of `path` that contains `line`. See THE ALLOWLIST.
const LINE_EXEMPTIONS: { path: string; line: string; rules: string[]; why: string }[] = [
  { path: 'packages/engine/version.ts', line: 'A brand switching from `prism` to `nbds`', rules: ['client-id:nbds'], why: 'the 7.0.0 contract-history entry, a record (Q-P3.3 A)' },
  { path: 'packages/engine/version.ts', line: "composites were guaranteed and nb-redesign missed", rules: ['client-id:nb'], why: 'the 12.0.0 contract-history entry, a record (Q-P3.3 A)' },
  { path: 'packages/engine/version.ts', line: "corpus member (nb-redesign's weight sets", rules: ['client-id:nb'], why: 'the 12.0.0 contract-history entry, a record (Q-P3.3 A)' },
  { path: 'packages/engine/version.ts', line: 'it, the NB fixture included, because', rules: ['client-id:nb'], why: 'the 14.2.0 contract-history entry, a record (Q-P3.3 A)' },
  { path: 'packages/engine/materialization-renames.ts', line: 'const RETIRED_ROOT_PREFIXES = [', rules: ['client-id:nbds', 'client-id:sha256-id:53b69177ddf9'], why: 'the retired roots a materialized file may still wear, so brand-roots-1283 renames them in place (Q-P4.1 A, Q-R1 A)' },
  { path: 'packages/engine/materialization-renames.ts', line: 'and the third example brand `prism/*` ->', rules: ['client-id:sha256-id:53b69177ddf9'], why: "brand-roots-1283's record of the root that brand took in #1283" },
];
const globRe = (g: string): RegExp => new RegExp(`^${g.split('**').map((p) => p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*')}$`);
const ALLOW_RES = ALLOWLIST.map((a) => ({ ...a, re: globRe(a.glob) }));
const allowed = (path: string): boolean => ALLOW_RES.some((a) => !a.scope && !a.rules && a.re.test(path));
/** The rules a rule-scoped entry exempts at this path. */
const exemptRules = (path: string): Set<string> => new Set(ALLOW_RES.flatMap((a) => (a.rules && a.re.test(path) ? a.rules : [])));
const idsOnly = (path: string): boolean => !allowed(path) && ALLOW_RES.some((a) => a.scope === 'ids' && a.re.test(path));
/** In a path exempt from the id rules only, every hit that is not a plain id fails outright: full names and hashes.
 *  The path is read as well as the contents (`null` for a binary file), because a fold input's file name comes from
 *  its branch name. Each finding is at `'path'` or at an offset in `txt`. */
// A hashed id's rule is `client-id:sha256-id:`, which this prefix does not match: it is an id, and ids are exempt here.
const isAbsolute = (h: Hit): boolean => h.rule.startsWith('client-name:') || h.rule.startsWith('client-id:sha256:');
const foldInputFailures = (path: string, txt: string | null): { rule: string; at: 'path' | number }[] => {
  if (!idsOnly(path)) return [];
  const found: { rule: string; at: 'path' | number }[] = hitsOf(path).filter(isAbsolute).map((h) => ({ rule: h.rule, at: 'path' }));
  if (txt !== null) found.push(...hitsOf(txt).filter(isAbsolute).map((h) => ({ rule: h.rule, at: h.index })));
  return found;
};

// The fold-input rule, checked through the same functions the walk runs, over paths no file holds. The hashed cases
// use the made-up planted names. The full-name and id cases reuse self-check samples above, so no name is spelled
// again here.
const sampleWanting = (pred: (want: string) => boolean): string => CLIENT_ID_SELF_CHECK.find((c) => c.want !== null && pred(c.want))!.sample;
const FOLD_INPUT_SELF_CHECK: { path: string; txt: string; want: string | null; where?: 'path' }[] = [
  { path: 'docs/progress/pending/sc-fold.md', txt: `a stray ${PLANTED_WORD} in prose`, want: hashRule(PLANTED_HASH) },
  { path: 'packages/engine/changes/sc-fold.md', txt: `const ${CAMEL_WORD}Theme = {}`, want: hashRule(PLANTED_HASH) },
  { path: 'docs/progress/pending/sc-fold.md', txt: `the ${PLANTED_PAIR.join(' ')} rollout`, want: hashRule(PLANTED_PAIR_HASH) },
  { path: 'packages/engine/changes/sc-fold.md', txt: sampleWanting((w) => w.startsWith('client-name:')), want: 'client-name:*' },
  { path: 'docs/progress/pending/sc-fold.md', txt: sampleWanting((w) => w.startsWith('client-name:')), want: 'client-name:*' },
  { path: 'docs/progress/pending/sc-fold.md', txt: sampleWanting((w) => w === 'client-id:nbds'), want: null },
  { path: 'packages/engine/changes/sc-fold.md', txt: sampleWanting((w) => w === 'client-id:wendys'), want: null },
  // A hashed id is an id: exempt in a fold input, in its contents and its path alike.
  { path: 'docs/progress/pending/sc-fold.md', txt: `the ${PLANTED_ID_WORD} root stays`, want: null },
  { path: `packages/engine/changes/rename-${PLANTED_ID_WORD}.md`, txt: 'clean prose', want: null },
  // The file name alone, with clean contents: a pending entry named from a branch, and a camel-cased change note.
  { path: `docs/progress/pending/feat-${PLANTED_PAIR.join('-')}-theme.md`, txt: 'clean prose', want: hashRule(PLANTED_PAIR_HASH), where: 'path' },
  { path: `packages/engine/changes/feat-${PLANTED_PAIR[0]}${PLANTED_PAIR[1][0].toUpperCase()}${PLANTED_PAIR[1].slice(1)}Theme.md`, txt: 'clean prose', want: hashRule(PLANTED_PAIR_HASH), where: 'path' },
];
for (const { path, txt, want, where } of FOLD_INPUT_SELF_CHECK) {
  const rules = foldInputFailures(path, txt).filter((f) => !where || f.at === where).map((f) => f.rule);
  const ok = want === null ? rules.length === 0 : want.endsWith('*') ? rules.some((r) => r.startsWith(want.slice(0, -1))) : rules.includes(want);
  if (!ok) fail(`SELF-CHECK  fold input ${path}: "${txt}" should ${want ? `fail outright as ${want}${where ? ' on its path' : ''}` : 'pass (ids are exempt there)'} (got: ${rules.join(', ') || 'nothing'})`);
}

// ---- the walk -----------------------------------------------------------------------------------------------
const SURFACES = ['packages/', 'apps/', 'docs/', 'tools/', 'reference/', '.github/'];
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\0').filter(Boolean);

for (const a of ALLOW_RES) if (!tracked.some((p) => a.re.test(p))) fail(`ALLOWLIST   '${a.glob}' matches no tracked file — remove it, or fix it after a rename`);
for (const x of LINE_EXEMPTIONS) if (!tracked.includes(x.path)) fail(`STALE EXEMPTION  ${x.path} ("${x.line}") is not a tracked file — remove the exemption, or fix it after a rename`);

type FileHits = { path: string; counts: Record<string, number>; lines: Record<string, (number | 'path')[]> };
const actual = new Map<string, FileHits>();
const surfaceCount = new Map(SURFACES.map((s) => [s, 0]));
let scanned = 0;
let binary = 0;
let foldInputs = 0;
let foldBinary = 0;
let plantedSeen: string[] | null = null;
let exemptedRules = 0;
let exemptedLines = 0;
let maskedTerms = 0;
/** A line finder for one text: the offsets of its line starts, searched by bisection. */
const lineFinder = (txt: string): ((index: number) => number) => {
  const starts = [0];
  for (let i = txt.indexOf('\n'); i !== -1; i = txt.indexOf('\n', i + 1)) starts.push(i + 1);
  return (index) => { let lo = 0; let hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= index) lo = mid; else hi = mid - 1; } return lo + 1; };
};

for (const path of tracked) {
  if (allowed(path)) continue;
  let buf: Buffer;
  // A tracked symlink is stored as its target path, so that is what is read.
  try { const abs = join(repo, path); buf = lstatSync(abs).isSymbolicLink() ? Buffer.from(readlinkSync(abs)) : readFileSync(abs); } catch (e) {
    fail(`UNREADABLE  ${path} is tracked but could not be read (${(e as Error).message}); stage its deletion or restore it`);
    continue;
  }
  const isBinary = buf.subarray(0, 8192).includes(0);
  if (idsOnly(path)) {
    // A binary fold input has its path read and is counted apart, never as read.
    if (isBinary) foldBinary++;
    else foldInputs++;
    const txt = isBinary ? null : buf.toString('utf8');
    const lineOf = txt === null ? null : lineFinder(txt);
    for (const f of foldInputFailures(path, txt)) fail(`FOLD INPUT  ${f.rule} at ${path}:${f.at === 'path' || !lineOf ? 'path' : lineOf(f.at)} — a full or hashed client name may not enter a fold input, which the fold copies verbatim into public history (Q-a A)`);
    continue;
  }
  if (isBinary) binary++;
  else scanned++;
  for (const s of SURFACES) if (path.startsWith(s) && !isBinary) surfaceCount.set(s, surfaceCount.get(s)! + 1);
  const fh: FileHits = { path, counts: {}, lines: {} };
  const skip = exemptRules(path);
  const add = (rule: string, line: number | 'path'): void => {
    if (skip.has(rule)) { exemptedRules++; return; }
    fh.counts[rule] = (fh.counts[rule] ?? 0) + 1; (fh.lines[rule] ??= []).push(line);
  };
  const masked = { n: 0 };
  for (const h of hitsOf(path, masked)) add(h.rule, 'path');
  if (!isBinary) {
    const txt = buf.toString('utf8');
    const lineOf = lineFinder(txt);
    const lines = txt.split('\n');
    // Each line exemption of this file: the one line it names, and whether a hit of its rules was kept there.
    const ex = LINE_EXEMPTIONS.filter((x) => x.path === path).map((x) => {
      const at = lines.flatMap((l, i) => (l.includes(x.line) ? [i + 1] : []));
      if (at.length !== 1) fail(`STALE EXEMPTION  ${path} ("${x.line}") matches ${at.length} lines, not exactly one — fix the exemption's text`);
      return { ...x, at: at.length === 1 ? at[0] : -1, used: false };
    });
    const hits = hitsOf(txt, masked);
    for (const h of hits) {
      const line = lineOf(h.index);
      const x = ex.find((e) => e.at === line && e.rules.includes(h.rule));
      if (x) { x.used = true; exemptedLines++; continue; }
      add(h.rule, line);
    }
    for (const x of ex) if (x.at !== -1 && !x.used) fail(`STALE EXEMPTION  ${path}:${x.at} ("${x.line}") no longer carries a hit of ${x.rules.join(' or ')} — remove the exemption`);
  }
  maskedTerms += masked.n;
  if (path === PLANTED_ARM) { plantedSeen = Object.entries(fh.lines).flatMap(([r, ls]) => ls.map((l) => ({ r, l }))).sort((a, b) => (a.l === 'path' ? 0 : a.l) - (b.l === 'path' ? 0 : b.l)).map(({ r, l }) => `${r}@${l}`); continue; }
  if (Object.keys(fh.counts).length) actual.set(path, fh);
}

// The planted arm: reached, outside the allowlist, and found to hold exactly what was planted.
if (!tracked.includes(PLANTED_ARM)) fail(`PLANTED ARM ${PLANTED_ARM} is not a tracked file, so nothing proves the walk reaches a real path`);
else if (allowed(PLANTED_ARM)) fail(`PLANTED ARM ${PLANTED_ARM} is allowlisted, so its hits are not counted and nothing proves a hit outside the allowlist is reported`);
else if (plantedSeen === null) fail(`PLANTED ARM ${PLANTED_ARM} is tracked but the walk did not read it`);
else {
  const want = PLANTED_EXPECT(hashRule(PLANTED_HASH), hashRule(PLANTED_ID_HASH)).join(', ');
  const got = (plantedSeen as string[]).join(', ');
  if (got !== want) fail(`PLANTED ARM ${PLANTED_ARM} should report ${want}; the scan found ${got || 'nothing'}`);
}
for (const [s, n] of surfaceCount) if (!n) fail(`SCANNED BLIND  ${s} contributed no scanned file — a narrowed walk would pass by seeing less`);

// ---- the rule: every hit outside the allowlist and the exemptions fails -------------------------------------
const at = (path: string, lines: (number | 'path')[]): string => lines.map((l) => (l === 'path' ? `${path} (path)` : `${path}:${l}`)).join(', ');
for (const fh of actual.values()) {
  for (const [rule, n] of Object.entries(fh.counts)) fail(`HIT   ${rule} × ${n} at ${at(fh.path, fh.lines[rule])} (not allowlisted, not exempted)`);
}

const totalHits = [...actual.values()].reduce((n, f) => n + Object.values(f.counts).reduce((a, b) => a + b, 0), 0);
const summary = `${tracked.length} tracked paths, ${scanned} text files read, ${binary} binary (path only), ${tracked.length - scanned - binary - foldInputs - foldBinary} allowlisted by ${ALLOWLIST.filter((a) => !a.rules && !a.scope).length} entries, ${foldInputs} fold inputs read for names and hashes only by ${ALLOWLIST.filter((a) => a.scope === 'ids').length} fold-input entries (${foldBinary} binary, path only); ${totalHits} hits in ${actual.size} files; kept on purpose: ${exemptedRules} by rule-scoped entries, ${exemptedLines} on ${LINE_EXEMPTIONS.length} exempted lines, ${maskedTerms} hits inside allowed terms; ${HASHES.length - PLANTED_COUNT} hashed names + ${PLANTED_COUNT} planted hashes; ${CLIENT_ID_SELF_CHECK.length} self-check samples; ${SURFACES.length} surfaces represented`;
if (failures.length) {
  console.error(`❌ ${TAG}: ${failures.length} failure(s)\n`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  console.error(`\n  ${summary}`);
  console.error(`  A HIT: rename the id or name. Only if it must stay, add the narrowest exemption (a line, a rule-scoped path) with its reason, and say why in the PR.`);
  process.exit(1);
}
console.log(`✅ ${TAG}: clean — ${summary}`);
