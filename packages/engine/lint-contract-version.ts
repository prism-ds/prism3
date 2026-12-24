/**
 * A CONTRACT CHANGE IS DECLARED AT ITS TRUE CLASS, AND ONE RELEASE TAKES ONE NUMBER (#2334, #3978, #5520, #4512, #5976).
 *
 *   npx tsx packages/engine/lint-contract-version.ts
 *
 * Owner decision, 2026-12-23 (#5976, choice 2 B). A PR that moves the token contract or the component contract doesn't
 * take a number. Its change note declares the class, `token-contract: fix | additive | breaking` or
 * `component-contract:` the same, and records the surface with `--accept`. `fold.ts` raises `CONTRACT_VERSION` and
 * `COMPONENT_CONTRACT_VERSION` once per release, by the highest class the folded notes declare. Before, two PRs that took
 * one number merged with no conflict (#5520), and the later one had to take a new number each time.
 *
 * This gate reads both sides from git (docs/34: the expected value comes from the base, never from the tree under check):
 *
 *   A PR   · the class is at least what the change is: a name removed or retyped is breaking, one added is additive, an
 *            attribute moved under a kept name is a fix. TOO LOW fails by name. Higher passes, the policy docs/30 states.
 *          · a class declared for a contract that didn't move fails: it would raise a number with nothing under it.
 *          · the number is the base's. A PR that raises it fails, except the ones in `TOOK_A_NUMBER`.
 *          · a new token deprecation's `since` is the placeholder; an old one never changes.
 *   A FOLD · (it deletes notes) each number is exactly the next one at the highest class those notes declare;
 *          · every pending `since` is that number;
 *          · from the last fold to this one, each number rose by at least what moved: a second reading of the whole
 *            release, which no single note is trusted for.
 *
 * The class of a change is read twice, and the higher reading holds: by this file's own diff of names, below, and by the
 * classifiers the `--check` gates print (`classify`, `classifyContract`), which know the finer cases, such as a prop that
 * becomes required. The subject is a line a person typed in a note, so neither reading derives from it.
 *
 * ── THE COMPONENT NUMBERS (#3978, #5520) ─────────────────────────────────────────────────────────────
 *
 * `COMPONENT_CONTRACT_VERSION` and `COMPONENT_SCHEMA_VERSION` are held the same way, from
 * `schema/component-contract.json`. #5520 is the defect: #5489 and #5517 each raised the component contract from
 * 5.3.0 to 5.4.0, the identical line, so git merges them with no conflict and one number names two surfaces.
 *
 *   - a NAME gone since the base → MAJOR. A name is a component, its display name, a prop with its type, a prop or
 *     axis value, a slot's allowed id, a state, an axis, a slot, a standalone component, or an alias with its target;
 *   - a name ADDED, and none gone → at least MINOR;
 *   - only an attribute moved (a default, a status, `required`, `deprecated`, a bound, a required choice) → at least
 *     PATCH. `component-contract.ts` classes some of these higher, and its `--accept` holds that; here the floor is
 *     that a moved surface never keeps the base's number;
 *   - for the schema, a shape fact gone → MAJOR, one added → at least MINOR.
 *
 * A base with no `component-contract.json` is the first run: it passes only if the base has no constant either.
 *
 * ── THE FORMAT ROWS (#4512) ───────────────────────────────────────────────────────────────────────────
 *
 * `lint-format-history.ts` reads only the tree, so a conflict resolved by hand that overwrites a merged row's `shape`
 * passes it, and the version then names two shapes over time. So every row `schema/format-history.json` holds at the
 * base must be in the tree unchanged. Rows are only ever appended.
 *
 * ── RESTATED, NOT IMPORTED ────────────────────────────────────────────────────────────────────────────
 *
 * The name diff, the increment rule, the note's lines and the next number are written out here rather than taken from
 * `satisfiesBump`, or from `fold.ts`, which is this gate's subject on a fold. The self-check below holds this file's copy to
 * literal expectations before the real run. The two imported classifiers can only raise a class, never lower it.
 *
 * ── THE BASE ──────────────────────────────────────────────────────────────────────────────────────────
 *
 * `GITHUB_BASE_REF` when set (authoritative, no fall through), else `origin/main`, else `main`; then the
 * merge base with HEAD (`lint-materialization-renames.ts` has the ladder and why each step fails rather
 * than falls back). On main's push run the merge base is HEAD itself, so there `comparison-base.ts` takes
 * the first parent instead: compared with itself, a squash that lowered the number would pass (#2551,
 * #2556). `lint-push-base.ts` replays that run against this gate, so the step cannot be lost silently. No
 * base ref, no merge base, or no first parent on the base branch is a failure, never a pass. Needs
 * history: `ci.yml`'s `fetch-depth: 0` provides it.
 *
 * A branch that took its own number (`TOOK_A_NUMBER`, and the component schema's, which a PR still raises) is also held to
 * the base branch's CURRENT number, not only the merge base's: two PRs that each raise 14.7.0 to 15.0.0 make the identical edit, merge with no conflict, and
 * each passed against 14.7.0. In CI on a pull request the base branch is fetched again at run time first
 * (a failed fetch fails); locally the check reads whatever `origin/main` already says.
 *
 * The tree side is the files on disk, not HEAD, so an uncommitted edit to either is seen on the run after
 * the edit, the same reading `token-contract.ts --check` takes.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comparisonBase, mergeGroupBase } from './comparison-base';
import { classifyContract } from './component-contract';
import { classify } from './version';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');
const BASELINE = 'packages/engine/schema/token-contract.json';
const COMPONENTS = 'packages/engine/schema/component-contract.json';
const FORMATS = 'packages/engine/schema/format-history.json';
const VERSION = 'packages/engine/version.ts';

const git = (...args: string[]): { ok: boolean; out: string; err: string } => {
  const r = spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr ?? '').trim() };
};

const die = (lines: string[]): never => {
  console.error(`\n❌ ${lines[0]}`);
  for (const l of lines.slice(1)) console.error(l);
  process.exit(1);
};

// ---- the rule, restated ----------------------------------------------------------------------------------

type Level = 'none' | 'patch' | 'minor' | 'major';
type Semver = [number, number, number];

const semver = (v: string, whence: string): Semver => {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return die([`${whence}: the version "${v}" is not MAJOR.MINOR.PATCH — this check CANNOT RUN.`]);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
};

interface Moves { added: string[]; removed: string[]; changed: string[]; level: Level }

/** What moved in a key → value map between the base and the tree. A key gone is MAJOR and one added is MINOR;
 *  `changedIs` is what a kept key with a new value costs. */
const moves = (before: Record<string, string>, after: Record<string, string>, changedIs: 'major' | 'patch' = 'major'): Moves => {
  const removed = Object.keys(before).filter((p) => !(p in after)).sort();
  const added = Object.keys(after).filter((p) => !(p in before)).sort();
  const changed = Object.keys(before).filter((p) => p in after && after[p] !== before[p]).sort();
  return { added, removed, changed, level: removed.length || (changed.length && changedIs === 'major') ? 'major' : added.length ? 'minor' : changed.length ? 'patch' : 'none' };
};

/** One component entry of `schema/component-contract.json`, as far as this gate reads it. */
interface Entry {
  name: string; status: string; states?: string[]; slots?: string[]; components?: string[];
  aliases?: Record<string, string>; variants?: Record<string, string[]>;
  props?: Record<string, { type: string; values?: string[]; anyOf?: string[]; required?: boolean; default?: unknown; deprecated?: boolean; minItems?: number; maxItems?: number; requiredOneOf?: string }>;
}
/** Every name a file or code can hold, as a key; an attribute that can move under a kept name, as its value. */
const componentNames = (components: Record<string, Entry>): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [id, e] of Object.entries(components)) {
    out[id] = `status ${e.status}`;
    out[`${id} name ${JSON.stringify(e.name)}`] = '';
    for (const [p, d] of Object.entries(e.props ?? {})) {
      out[`${id} prop ${p}: ${d.type}`] = JSON.stringify([d.required, d.default, d.deprecated, d.minItems, d.maxItems, d.requiredOneOf]);
      for (const v of d.values ?? []) out[`${id} prop ${p} value ${JSON.stringify(v)}`] = '';
      for (const v of d.anyOf ?? []) out[`${id} prop ${p} allows ${v}`] = '';
    }
    for (const [axis, values] of Object.entries(e.variants ?? {})) {
      out[`${id} axis ${axis}`] = '';
      for (const v of values) out[`${id} axis ${axis} value ${JSON.stringify(v)}`] = '';
    }
    for (const v of e.states ?? []) out[`${id} state ${v}`] = '';
    for (const v of e.slots ?? []) out[`${id} slot ${v}`] = '';
    for (const v of e.components ?? []) out[`${id} component ${v}`] = '';
    for (const [k, v] of Object.entries(e.aliases ?? {})) out[`${id} alias ${k} → ${v}`] = '';
  }
  return out;
};

type Rows = Record<string, { version: string }[]>;
/** The base's format rows the tree no longer holds as they were. */
const rewrittenRows = (before: Rows, after: Rows): string[] =>
  Object.entries(before).flatMap(([family, rows]) => rows.flatMap((r) => {
    const same = (after[family] ?? []).some((x) => JSON.stringify(x) === JSON.stringify(r));
    return same ? [] : [`${family} ${r.version} ${(after[family] ?? []).some((x) => x.version === r.version) ? 'is rewritten' : 'is gone'}`];
  }));

/** Null when `now` is right for `level` over `was`; otherwise what is wrong with it. */
const verdict = (was: Semver, now: Semver, level: Level): string | null => {
  const [wa, wi, wp] = was;
  const [na, ni, np] = now;
  const order = na !== wa ? na - wa : ni !== wi ? ni - wi : np - wp;
  if (order < 0) return 'is BELOW the base\'s';
  if (level === 'none') return order > 0 ? 'was raised over the base\'s' : null;
  if (level === 'patch') return order > 0 ? null : 'needs at least a PATCH increment over the base\'s';
  if (level === 'major') return na > wa ? null : 'needs a MAJOR increment over the base\'s';
  return na > wa || (na === wa && ni > wi) ? null : 'needs at least a MINOR increment over the base\'s';
};

// ---- the declared class (#5976) --------------------------------------------------------------------------

/** The words a note uses, each with the increment it stands for. */
const CLASS_LEVEL: Record<string, Level> = { fix: 'patch', additive: 'minor', breaking: 'major' };
const RANK: Level[] = ['none', 'patch', 'minor', 'major'];
const wordFor = (l: Level): string => Object.keys(CLASS_LEVEL).find((w) => CLASS_LEVEL[w] === l) ?? 'none';
const highest = (ls: Level[]): Level => ls.reduce((hi, l) => (RANK.indexOf(l) > RANK.indexOf(hi) ? l : hi), 'none' as Level);
/** What one note declares for `key`: `none` without a line. A word this gate doesn't know is null, never `none`. */
const declaredIn = (note: string, key: string): Level | null => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(note.replace(/\r\n/g, '\n'))?.[1] ?? '';
  const lines = front.split('\n').filter((l) => l.startsWith(`${key}:`));
  return lines.length ? (lines.length === 1 ? CLASS_LEVEL[lines[0].slice(key.length + 1).trim()] ?? null : null) : 'none';
};
/** The one number a fold may assign over `was` at `level`. */
const exactNext = ([a, b, c]: Semver, level: Level): string =>
  level === 'major' ? `${a + 1}.0.0` : level === 'minor' ? `${a}.${b + 1}.0` : level === 'patch' ? `${a}.${b}.${c + 1}` : `${a}.${b}.${c}`;
/** What is wrong with a PR's declaration for a contract whose change is `moved`, or null. */
const declarationGap = (declared: Level, moved: Level): string | null =>
  moved === 'none' ? (declared === 'none' ? null : 'DECLARED FOR NOTHING')
    : RANK.indexOf(declared) < RANK.indexOf(moved) ? 'DECLARED TOO LOW' : null;

/** A PR that raised a number itself before the fold took that over, by the name of its change note. It lands as it is: the
 *  number it took is checked as it always was, and the next fold counts on from it. One that has to take a new number
 *  goes back to the base's number and declares its class instead, which is what the refusal prints. Nothing joins this
 *  list, and it is deleted when these have merged. */
const TOOK_A_NUMBER: readonly string[] = [
  'claude-choice-tile-3102',              // #5905
  'claude-number-input-2606',             // #5935
  'claude-brand-buttons-hug-4556',        // #5854
  'claude-4525-breadcrumb-display-names', // #5856
  'claude-group-description-5843',        // #5864
  'claude-5629-flush-tone',               // #5871
];

/** The placeholder a new token deprecation carries until the fold (`PENDING_CONTRACT` in version.ts, restated). */
const PENDING_SINCE = '{{CONTRACT' + '_VERSION}}';
type SinceRow = { path: string; since: string };
/** Every `since` that is not what this diff may write. `filled` is the number a fold assigns, null outside a fold. */
const sinceGaps = (before: SinceRow[], after: SinceRow[], filled: string | null): string[] => {
  const had = new Set(before.map((r) => `${r.path}@${r.since}`));
  return after.filter((r) => !had.has(`${r.path}@${r.since}`) || (filled !== null && r.since === PENDING_SINCE)).flatMap((r) => {
    if (filled === null) return r.since === PENDING_SINCE ? [] : [`${r.path} reads '${r.since}'. Write '${PENDING_SINCE}': the fold fills in the number, and a recorded one never changes`];
    if (had.has(`${r.path}@${PENDING_SINCE}`) && r.since === filled) return [];
    return [`${r.path} reads '${r.since}'; this fold assigns ${filled}, and fills only what was pending`];
  });
};

// ---- the self-check: the rule's own copy against literal expectations ------------------------------------

const SELF_CHECK: { label: string; before: Record<string, string>; after: Record<string, string>; was: string; now: string; ok: boolean }[] = [
  { label: 'an addition at the base\'s number', before: { a: 'color' }, after: { a: 'color', b: 'color' }, was: '14.7.0', now: '14.7.0', ok: false },
  { label: 'an addition with a patch increment', before: { a: 'color' }, after: { a: 'color', b: 'color' }, was: '14.7.0', now: '14.7.1', ok: false },
  { label: 'an addition with a minor increment', before: { a: 'color' }, after: { a: 'color', b: 'color' }, was: '14.7.0', now: '14.8.0', ok: true },
  { label: 'an addition with a major increment', before: { a: 'color' }, after: { a: 'color', b: 'color' }, was: '14.7.0', now: '15.0.0', ok: true },
  { label: 'a removal with a minor increment', before: { a: 'color', b: 'color' }, after: { a: 'color' }, was: '14.7.0', now: '14.8.0', ok: false },
  { label: 'a removal with a major increment', before: { a: 'color', b: 'color' }, after: { a: 'color' }, was: '14.7.0', now: '15.0.0', ok: true },
  { label: 'a retype with a minor increment', before: { a: 'color' }, after: { a: 'dimension' }, was: '14.7.0', now: '14.8.0', ok: false },
  { label: 'nothing moved, the base\'s number', before: { a: 'color' }, after: { a: 'color' }, was: '14.7.0', now: '14.7.0', ok: true },
  { label: 'nothing moved, raised', before: { a: 'color' }, after: { a: 'color' }, was: '14.7.0', now: '14.7.1', ok: false },
  { label: 'nothing moved, lowered', before: { a: 'color' }, after: { a: 'color' }, was: '14.7.0', now: '14.6.0', ok: false },
  { label: 'a minor compared numerically, not as text', before: { a: 'color' }, after: { a: 'color', b: 'color' }, was: '9.9.0', now: '9.10.0', ok: true },
];
/** Hand-counted, not derived: a self-check that lost a case would otherwise report its smaller count as whole. */
const SELF_CHECK_CASES = 11;
const selfFails = SELF_CHECK.filter((c) => (verdict(semver(c.was, c.label), semver(c.now, c.label), moves(c.before, c.after).level) === null) !== c.ok)
  .map((c) => `${c.label} (${c.was} → ${c.now}): expected ${c.ok ? 'a pass' : 'a refusal'}`);
if (SELF_CHECK.length !== SELF_CHECK_CASES) selfFails.push(`the self-check has ${SELF_CHECK.length} case(s), not ${SELF_CHECK_CASES}`);
// #3978: each kind of component-contract move against the least increment it owes, typed here.
const BUTTON: Entry = { name: 'Button', status: 'draft', props: { size: { type: 'enum', values: ['small', 'large'], default: 'small' } }, states: ['hover'], variants: { tone: ['a', 'b'] }, slots: ['icon'] };
const COMPONENT_CHECK: [string, Record<string, Entry>, Level][] = [
  ['nothing moved', { button: BUTTON }, 'none'],
  ['a component added', { button: BUTTON, tag: { name: 'Tag', status: 'draft' } }, 'minor'],
  ['a component removed', { tag: { name: 'Tag', status: 'draft' } }, 'major'],
  ['a component renamed', { button: { ...BUTTON, name: 'Action' } }, 'major'],
  ['a prop added', { button: { ...BUTTON, props: { ...BUTTON.props, label: { type: 'string' } } } }, 'minor'],
  ['a prop retyped', { button: { ...BUTTON, props: { size: { ...BUTTON.props!.size, type: 'string' } } } }, 'major'],
  ['a prop value removed', { button: { ...BUTTON, props: { size: { ...BUTTON.props!.size, values: ['small'] } } } }, 'major'],
  ['a default moved', { button: { ...BUTTON, props: { size: { ...BUTTON.props!.size, default: 'large' } } } }, 'patch'],
  ['a status moved', { button: { ...BUTTON, status: 'stable' } }, 'patch'],
  ['a state removed', { button: { ...BUTTON, states: [] } }, 'major'],
  ['an axis value added', { button: { ...BUTTON, variants: { tone: ['a', 'b', 'c'] } } }, 'minor'],
  ['a slot removed', { button: { ...BUTTON, slots: [] } }, 'major'],
];
const COMPONENT_CASES = 12;
if (COMPONENT_CHECK.length !== COMPONENT_CASES) selfFails.push(`the component self-check has ${COMPONENT_CHECK.length} case(s), not ${COMPONENT_CASES}`);
for (const [label, after, want] of COMPONENT_CHECK) {
  const got = moves(componentNames({ button: BUTTON }), componentNames(after), 'patch').level;
  if (got !== want) selfFails.push(`component contract, ${label}: read as ${got}, not ${want}`);
}
if (verdict([5, 4, 0], [5, 4, 0], 'patch') === null || verdict([5, 4, 0], [5, 4, 1], 'patch') !== null)
  selfFails.push('a PATCH change must refuse the base\'s number and take the next patch');
// #5976: the declared class against what moved, typed here. [declared, moved, the refusal or null]
const DECLARED_CHECK: [Level, Level, string | null][] = [
  ['none', 'none', null], ['minor', 'none', 'DECLARED FOR NOTHING'], ['none', 'patch', 'DECLARED TOO LOW'],
  ['patch', 'patch', null], ['none', 'minor', 'DECLARED TOO LOW'], ['patch', 'minor', 'DECLARED TOO LOW'],
  ['minor', 'minor', null], ['minor', 'major', 'DECLARED TOO LOW'], ['major', 'major', null], ['major', 'minor', null],
];
for (const [d, m, want] of DECLARED_CHECK) if (declarationGap(d, m) !== want) selfFails.push(`a ${wordFor(d)} note over a ${wordFor(m)} change: ${declarationGap(d, m)}, not ${want}`);
const NOTE = (lines: string): string => `---\nengine: minor\n${lines}---\ntoken-contract: breaking, says the prose.\n`;
const READ_CHECK: [string, Level | null][] = [['', 'none'], ['token-contract: additive\n', 'minor'], ['component-contract: breaking\n', 'none'],
  ['token-contract: fix\ncomponent-contract: breaking\n', 'patch'], ['token-contract: minor\n', null], ['token-contract: fix\ntoken-contract: breaking\n', null]];
for (const [lines, want] of READ_CHECK) if (declaredIn(NOTE(lines), 'token-contract') !== want) selfFails.push(`a note with ${JSON.stringify(lines)} reads as ${declaredIn(NOTE(lines), 'token-contract')}, not ${want}`);
for (const [level, want] of [['none', '8.1.3'], ['patch', '8.1.4'], ['minor', '8.2.0'], ['major', '9.0.0']] as [Level, string][])
  if (exactNext([8, 1, 3], level) !== want) selfFails.push(`the next number after 8.1.3 at ${level} is ${exactNext([8, 1, 3], level)}, not ${want}`);
const OLD = { path: 'a', since: '1.0.0' }, PEND = { path: 'b', since: PENDING_SINCE };
const SINCE_CHECK: [string, SinceRow[], SinceRow[], string | null, number][] = [
  ['a pending entry added', [OLD], [OLD, PEND], null, 0], ['a number typed by hand', [OLD], [OLD, { path: 'b', since: '2.0.0' }], null, 1],
  ['a recorded number changed', [OLD], [{ path: 'a', since: '2.0.0' }], null, 1], ['a fold filling one', [OLD, PEND], [OLD, { path: 'b', since: '2.0.0' }], '2.0.0', 0],
  ['a fold leaving one', [OLD, PEND], [OLD, PEND], '2.0.0', 1], ['a fold filling one wrong', [PEND], [{ path: 'b', since: '3.0.0' }], '2.0.0', 1],
];
for (const [label, before, after, filled, want] of SINCE_CHECK) if (sinceGaps(before, after, filled).length !== want) selfFails.push(`${label}: ${sinceGaps(before, after, filled).length} refusal(s), not ${want}`);
if (selfFails.length)
  die(['the self-check answered wrongly — the rule in this gate cannot be trusted on the real tree (#2334).', ...selfFails.map((f) => `    ✗ ${f}`)]);

// ---- the base --------------------------------------------------------------------------------------------

const prBase = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : null;
let baseRef: string | null = null;
const tried: string[] = [];
const mg = mergeGroupBase(git);
if (mg) {
  // A merge-queue run (#4106): the group's parent commit, authoritative (`comparison-base.ts`).
  tried.push(mg.tried);
  baseRef = mg.ref;
} else if (prBase) {
  if (process.env.GITHUB_ACTIONS === 'true') {
    // The checkout's `origin/<base>` is as old as the run's start, and a PR that landed since may hold the
    // number this one claims (#2551's shape). Fetched again, and a failed fetch does not fall back.
    const f = git('fetch', '--no-tags', '--quiet', 'origin', `+refs/heads/${process.env.GITHUB_BASE_REF}:refs/remotes/${prBase}`);
    if (!f.ok)
      die([`could not refresh ${prBase} from origin — this check CANNOT RUN against the current base.`, `    ${f.err || '(git printed nothing)'}`,
        '  The stale ref is not a fallback: a number taken on the base branch since the checkout would read as free.']);
  }
  const r = git('rev-parse', '--verify', '--quiet', `${prBase}^{commit}`);
  tried.push(`${prBase} (GITHUB_BASE_REF, authoritative) — ${r.ok ? 'resolves' : 'does not resolve'}`);
  if (r.ok) baseRef = prBase;
} else {
  for (const cand of ['origin/main', 'main']) {
    const r = git('rev-parse', '--verify', '--quiet', `${cand}^{commit}`);
    tried.push(`${cand} — ${r.ok ? 'resolves' : 'does not resolve'}`);
    if (r.ok) { baseRef = cand; break; }
  }
}
if (!baseRef)
  die(['no base ref — this check CANNOT RUN, which is not the same as finding the number right.', `    tried: ${tried.join(' · ')}`,
    '  In CI, `ci.yml` sets `fetch-depth: 0`; locally, `git fetch origin main`.']);
const mb = git('merge-base', 'HEAD', baseRef!);
if (!mb.ok || !mb.out.trim())
  die([`no merge base between HEAD and ${baseRef} — this check CANNOT RUN.`, `    ${mb.err || '(git printed nothing)'}`, '  A shallow clone is the usual cause: `git fetch --unshallow`.']);
// Main's push run: the merge base is HEAD, and a comparison with it compares a squash with itself, so the
// shared step compares with the first parent there (#2556). `lint-push-base.ts` replays that run against this gate.
const { base, onBase, label: how } = comparisonBase(git, mb.out.trim(), die);
const where = `base ${base.slice(0, 8)} (${baseRef}, ${how})`;

// ---- the two sides ---------------------------------------------------------------------------------------

/** One published number and what it answers for. `read` returns the surface at one side, or null where the file has none. */
interface Surface {
  constant: string; file: string; noun: string; gate: string; changedIs: 'major' | 'patch'; changed: string;
  read: (json: any) => Record<string, string> | undefined;
  /** The note line that declares its class, and the shipped classifier over the two baselines. Absent for the component
   *  schema, whose number is the published `format` and stays with the PR that changes the shape. */
  fold?: { key: string; field: string; classed: (was: any, now: any) => Level };
}
/** A row's pending `since` read as `version`, so a fold that fills one is not read as a new row. */
const filledRows = (rows: any[] | undefined, version: string): any[] => (rows ?? []).map((r) => (r.since === PENDING_SINCE ? { ...r, since: version } : r));
const SURFACES: Surface[] = [
  { constant: 'CONTRACT_VERSION', file: BASELINE, noun: 'the guaranteed surface', gate: 'token-contract.ts', changedIs: 'major', changed: 'RETYPED', read: (j) => j.guaranteed,
    fold: { key: 'token-contract', field: 'contractVersion', classed: (was, now) => classify({ ...was, reassigned: filledRows(was.reassigned, now.contractVersion) }, now.guaranteed, now.deprecations, now.brandDependent, filledRows(now.reassigned, now.contractVersion)).level } },
  { constant: 'COMPONENT_CONTRACT_VERSION', file: COMPONENTS, noun: 'the component contract', gate: 'component-contract.ts', changedIs: 'patch', changed: 'CHANGED', read: (j) => j.components && componentNames(j.components),
    fold: { key: 'component-contract', field: 'componentContractVersion', classed: (was, now) => classifyContract(was.components, now.components).level } },
  { constant: 'COMPONENT_SCHEMA_VERSION', file: COMPONENTS, noun: 'the component schema', gate: 'component-contract.ts', changedIs: 'major', changed: 'CHANGED', read: (j) => j.schema?.shape && Object.fromEntries(j.schema.shape.map((f: string) => [f, ''])) },
];

const constantIn = (src: string, name: string): string | null =>
  new RegExp(`^export const ${name}\\s*=\\s*'([^']+)';`, 'm').exec(src)?.[1] ?? null;
const parsed = (src: string, file: string, whence: string): any => {
  try { return JSON.parse(src); } catch (e) { return die([`${file} (${whence}) does not parse — this check CANNOT RUN.`, `    ${(e as Error).message}`]); }
};
/** A file at `rev`, or null when that commit has no such file. */
const atRev = (rev: string, p: string): string | null => {
  const listed = git('ls-tree', '--name-only', rev, '--', p);
  if (!listed.ok) return die([`cannot list ${p} at ${rev.slice(0, 8)} — this check CANNOT RUN.`, `    ${listed.err}`]);
  if (!listed.out.trim()) return null;
  const r = git('show', `${rev}:${p}`);
  if (!r.ok) return die([`cannot read ${p} at ${rev.slice(0, 8)} — this check CANNOT RUN.`, `    ${r.err}`]);
  return r.out;
};
interface Side { version: string; surface: Record<string, string>; json: any }
/** One side of one surface: null only when it has neither the constant nor the file (a commit before it began). */
const side = (s: Surface, versionSrc: string | null, json: string | null, whence: string): Side | null => {
  const version = versionSrc === null ? null : constantIn(versionSrc, s.constant);
  if (version === null && json === null) return null;
  if (version === null)
    return die([`cannot find ${s.constant} in ${VERSION} (${whence}) — this check CANNOT RUN.`,
      `  It must read \`export const ${s.constant} = '<MAJOR.MINOR.PATCH>';\`. A reworded declaration is updated here in the same PR.`]);
  if (json === null) return die([`${VERSION} (${whence}) has ${s.constant} and there is no ${s.file} — this check CANNOT RUN.`]);
  const file = parsed(json, s.file, whence);
  const surface = s.read(file);
  if (!surface || !Object.keys(surface).length)
    return die([`${s.file} (${whence}) records nothing for ${s.constant} — this check CANNOT RUN.`, '  Every claim here is "every name that …", and each is vacuously true of none.']);
  return { version, surface, json: file };
};
const sideAt = (s: Surface, rev: string): Side | null => side(s, atRev(rev, VERSION), atRev(rev, s.file), `at ${rev.slice(0, 8)}`);
const inTree = (p: string): string => {
  try { return readFileSync(resolve(REPO, p), 'utf8'); } catch (e) { return die([`cannot read ${p} in the tree — this check CANNOT RUN.`, `    ${(e as Error).message}`]); }
};

// ---- the notes this diff adds and folds (#5976) ----------------------------------------------------------

const NOTES = 'packages/engine/changes';
const isNote = (f: string): boolean => f.endsWith('.md') && f !== 'README.md';
const listedNotes = git('ls-tree', '--name-only', base, '--', `${NOTES}/`);
if (!listedNotes.ok) die([`cannot list ${NOTES} at ${base.slice(0, 8)} — this check CANNOT RUN.`, `    ${listedNotes.err}`]);
const baseNotes = listedNotes.out.split('\n').map((p) => p.slice(NOTES.length + 1)).filter(isNote);
const treeNotes = readdirSync(resolve(REPO, NOTES)).filter(isNote);
const addedNotes = treeNotes.filter((f) => !baseNotes.includes(f)).map((f) => ({ slug: f.slice(0, -3), text: inTree(`${NOTES}/${f}`) }));
const foldedNotes = baseNotes.filter((f) => !treeNotes.includes(f)).map((f) => ({ slug: f.slice(0, -3), text: atRev(base, `${NOTES}/${f}`)! }));
/** A fold deletes notes AND moves `ENGINE_VERSION`. Notes deleted without it are `lint-emission-version.ts`'s to refuse. */
const isFold = foldedNotes.length > 0 && constantIn(inTree(VERSION), 'ENGINE_VERSION') !== constantIn(atRev(base, VERSION) ?? '', 'ENGINE_VERSION');
const declaredBy = (notes: { slug: string; text: string }[], key: string): Level => highest(notes.map((n) => {
  const l = declaredIn(n.text, key);
  return l ?? die([`NOTE CLASS — ${NOTES}/${n.slug}.md: \`${key}:\` is one of ${Object.keys(CLASS_LEVEL).join(' | ')}, on one line (#5976).`]);
}));
const tookANumber = addedNotes.some((n) => TOOK_A_NUMBER.includes(n.slug));
/** The commit that set the version before this fold: the start of the release this fold numbers. */
const lastFold = (): string => {
  const now = constantIn(atRev(base, VERSION) ?? '', 'ENGINE_VERSION');
  const log = git('log', '--first-parent', '--format=%H', `-Gexport const ENGINE_VERSION = `, base, '--', VERSION).out.split('\n').filter(Boolean);
  const at = log.find((sha) => constantIn(atRev(sha, VERSION) ?? '', 'ENGINE_VERSION') === now);
  return at ?? die([`no commit on the base's first-parent history sets ENGINE_VERSION to ${now} — this check CANNOT RUN.`]);
};

/** The steps that clear a refusal for a number the fold assigns: the base's number and baseline back, the surface
 *  recorded again, and the class in the PR's own note. `lint-push-base.ts` runs them as printed. */
const foldSteps = (s: Surface, ref: string, version: string, level: Level): string[] => [
  '  In this order:',
  `    1. put that baseline back: git show ${ref}:${s.file} > ${s.file}`,
  `    2. set ${s.constant} to ${version} in ${VERSION}`,
  `    3. record the surface: npx tsx packages/engine/${s.gate} --accept`,
  level === 'none' ? `    4. leave \`${s.fold!.key}:\` out of your change note` : `    4. declare it in your change note, under \`engine:\`: \`${s.fold!.key}: ${wordFor(level)}\``,
];

/** The steps that clear a refusal, against the baseline `ref` holds. The baseline goes back first: after a clean merge of
 *  two PRs that took one number, or a plain revert, the tree's baseline already matches the live surface, so `--accept`
 *  on its own reads the raised number as AHEAD with nothing to record, or the lowered one as BACKWARDS, and refuses it.
 *  `lint-push-base.ts` runs these steps as printed. */
const steps = (s: Surface, ref: string, then: string): string[] => [
  '  In this order:',
  `    1. put that baseline back: git show ${ref}:${s.file} > ${s.file}`,
  `    2. ${then} in ${VERSION}`,
  `    3. record it: npx tsx packages/engine/${s.gate} --accept`,
];

const PRINT = 12;
const listing = (label: string, xs: string[]): string[] =>
  xs.length ? [`    ${label} (${xs.length}): ${xs.slice(0, PRINT).join(', ')}${xs.length > PRINT ? `, … and ${xs.length - PRINT} more` : ''}`] : [];

console.log(`self-check (#2334, #3978): ${SELF_CHECK.length}/${SELF_CHECK_CASES} cases of the increment rule and ${COMPONENT_CHECK.length}/${COMPONENT_CASES} component moves answered as expected`);
console.log(`Published versions against the base (#2334, #3978, #4512, #5976) — ${where}${isFold ? ` — a fold of ${foldedNotes.length} note(s)` : ''}`);

// A branch that moved a surface is also held to the base branch's CURRENT number. Two PRs that each raise 14.7.0 to
// 15.0.0 for different removals make the identical edit to the number, so git merges them without a conflict, and
// each passed against a merge base at 14.7.0. Off the base branch only, and only when the surface moved here; on
// main's push run the parent comparison is the same question.
const tip = git('rev-parse', `${baseRef}^{commit}`).out.trim();

/** A contract the fold numbers, on a PR or a fold. False when this PR took its own number, which the rule below checks. */
const foldNumbered = (s: Surface, was: Side, now: Side, m: Moves): boolean => {
  const f = s.fold!;
  const wasV = semver(was.version, `${VERSION} at ${base.slice(0, 8)}`), nowV = semver(now.version, `${VERSION} in the tree`);
  const raised = verdict(wasV, nowV, 'none') === 'was raised over the base\'s';
  if (!isFold && tookANumber && raised) return false;
  const rows = (j: any): SinceRow[] => [...(j.deprecations ?? []), ...(j.reassigned ?? [])];
  const gaps = f.key === 'token-contract' ? sinceGaps(rows(was.json), rows(now.json), isFold ? now.version : null) : [];
  const newRow = !isFold && rows(now.json).some((r) => r.since === PENDING_SINCE && !rows(was.json).some((x) => x.path === r.path && x.since === r.since));
  const moved = highest([m.level, f.classed(was.json, now.json), newRow ? 'patch' : 'none']);
  const moves = [...listing('REMOVED', m.removed), ...listing(s.changed, m.changed), ...listing('ADDED', m.added)];
  if (now.json[f.field] !== now.version && (isFold || now.version === was.version))
    die([`${s.constant} is ${now.version} in ${VERSION}, and ${s.file} records ${now.json[f.field]} (#5976).`, `    ${where}`, '', ...foldSteps(s, base.slice(0, 12), was.version, moved)]);

  if (isFold) {
    const top = declaredBy(foldedNotes, f.key);
    const want = exactNext(wasV, top);
    if (now.version !== want)
      die([`FOLD NUMBER — ${s.constant} is ${now.version}; ${foldedNotes.length} folded note(s) with a highest class of ${wordFor(top)} over ${was.version} make it exactly ${want} (#5976).`,
        `    ${where}`, '', '  Rerun `fold.ts` on a clean tree at origin/main rather than repairing its output by hand.']);
    if (RANK.indexOf(moved) > RANK.indexOf(top))
      die([`FOLD NUMBER — this fold itself moves ${s.noun} (${wordFor(moved)}), and its notes declare ${wordFor(top)} (#5976).`, `    ${where}`, ...moves]);
    const from = sideAt(s, lastFold());
    if (from) {
      const all = highest([movesOf(s, from, now).level, f.classed(from.json, now.json)]);
      const short = verdict(semver(from.version, `${VERSION} at the last fold`), nowV, all);
      if (short && all !== 'none')
        die([`RELEASE TOO LOW — ${s.constant} ${now.version} ${short.replace('the base\'s', `the last release's ${from.version}`)}: since then ${s.noun} made a ${wordFor(all)} change (#5976).`, `    ${where}`]);
      console.log(`    the whole release: ${from.version} → ${now.version}, over a ${wordFor(all)} change`);
    }
  } else {
    if (now.version !== was.version)
      die([
        raised ? `${s.constant} was raised, ${was.version} → ${now.version}. The fold assigns this number, one per release (#5976).` : `${s.constant} ${now.version} is BELOW the base's ${was.version} (#2334, #3978).`,
        `    ${where}`, ...moves, '',
        raised ? '  A PR declares what kind of change it makes, so two PRs never take one number.' : '  The base\'s number is read from git, so writing an old one into version.ts and the baseline together does not satisfy this.',
        ...foldSteps(s, base.slice(0, 12), was.version, moved),
      ]);
    const declared = declaredBy(addedNotes, f.key);
    const gap = declarationGap(declared, moved);
    if (gap)
      die([
        `${gap} — ${s.noun} ${moved === 'none' ? 'did not move' : `made ${moved === 'minor' ? 'an' : 'a'} ${wordFor(moved)} change`} since the base, and this PR's change note declares ${declared === 'none' ? 'none' : `\`${f.key}: ${wordFor(declared)}\``} (#5976).`,
        `    ${where}`, ...moves, '',
        moved === 'none' ? `  Take the \`${f.key}:\` line out of ${addedNotes.map((n) => `${NOTES}/${n.slug}.md`).join(', ')}.`
          : `  Add \`${f.key}: ${wordFor(moved)}\` under \`engine:\` in ${addedNotes.map((n) => `${NOTES}/${n.slug}.md`).join(', ') || `your change note, ${NOTES}/<slug>.md`}. The fold turns it into a number.`,
      ]);
  }
  if (gaps.length)
    die([`CONTRACT STAMP — ${gaps.length} token deprecation(s) carry a \`since\` this diff may not write (#5976).`, ...gaps.map((g) => `      ${g}`), `    ${where}`]);
  console.log(`    ✓ ${isFold ? `the fold's number, exactly` : moved === 'none' ? 'the number is the base\'s, and nothing moved' : `declared ${wordFor(declaredBy(addedNotes, f.key))}, which covers a ${wordFor(moved)} change; the fold numbers it`}`);
  return true;
};
const movesOf = (s: Surface, was: Side, now: Side): Moves => moves(was.surface, now.surface, s.changedIs);

for (const s of SURFACES) {
  const now = side(s, inTree(VERSION), inTree(s.file), 'in the tree')!;
  const was = sideAt(s, base);
  if (!was) { console.log(`  ${s.constant}: ${now.version}; the base has neither the constant nor its baseline, so this is its first record`); continue; }
  const m = movesOf(s, was, now);
  const wrong = verdict(semver(was.version, `${VERSION} at ${base.slice(0, 8)}`), semver(now.version, `${VERSION} in the tree`), m.level);
  const moved = [...listing('REMOVED', m.removed), ...listing(s.changed, m.changed), ...listing('ADDED', m.added)];
  const increment = m.level.toUpperCase();

  console.log(`  ${s.constant}: ${was.version} at the base → ${now.version} in the tree`);
  console.log(`    ${s.noun} since the base: ${m.added.length} added, ${m.removed.length} removed, ${m.changed.length} ${s.changed.toLowerCase()} — ${m.level === 'none' ? 'no change' : `a ${increment} change`}`);
  if (s.fold && foldNumbered(s, was, now, m)) continue;
  if (wrong)
    die([
      `${s.constant} ${now.version} ${wrong} ${was.version} — ${s.noun} ${m.level === 'none' ? 'did not move' : `made a ${increment} change`} since the base (#2334, #3978).`,
      `    ${where}`, ...moved, '',
      '  The base\'s number is read from git, so writing an old number back into version.ts and the baseline',
      '  together does not satisfy this: both of those are in the tree under check.',
      ...steps(s, base.slice(0, 12), m.level === 'none' ? `restore ${s.constant} to ${was.version}` : `raise ${s.constant} by at least a ${m.level} increment over ${was.version}`),
    ]);

  const there = !onBase && m.level !== 'none' && tip && tip !== base ? sideAt(s, tip) : null;
  if (there) {
    console.log(`    ${baseRef} now ${tip.slice(0, 8)}: ${s.constant} ${there.version}`);
    const taken = verdict(semver(there.version, `${VERSION} at ${tip.slice(0, 8)}`), semver(now.version, `${VERSION} in the tree`), m.level);
    if (taken)
      die([
        `${s.constant} ${now.version} ${taken} ${there.version}: ${baseRef} moved the number after this branch left it (#2334, #5520).`,
        `    set by: ${git('log', '-1', '--format=%h %s', tip, '--', VERSION).out.trim() || '(no commit found)'}`, ...moved, '',
        '  Two changes under one number read as one surface to a consumer pinned to it.',
        `  Merge ${baseRef} into this branch first.`,
        ...(s.fold ? foldSteps(s, baseRef!, there.version, m.level) : steps(s, baseRef!, `raise ${s.constant} by at least a ${m.level} increment over ${there.version}`)),
      ]);
  }
  console.log(`    ✓ the number ${m.level === 'none' ? 'is the base\'s, and nothing moved' : `rose by at least the ${m.level} increment the change needs`}`);
}

// ---- the format rows (#4512) -----------------------------------------------------------------------------

const rowsIn = (json: string, whence: string): Rows => {
  const formats = parsed(json, FORMATS, whence).formats as Rows | undefined;
  if (!formats || !Object.values(formats).flat().length) return die([`${FORMATS} (${whence}) holds no rows — this check CANNOT RUN.`]);
  return formats;
};
const nowRows = rowsIn(inTree(FORMATS), 'in the tree');
const baseRows = atRev(base, FORMATS);
if (baseRows === null) console.log(`  ${FORMATS}: the base has no record, so this is its first`);
else {
  const held = rowsIn(baseRows, `at ${base.slice(0, 8)}`);
  const bad = rewrittenRows(held, nowRows);
  if (bad.length)
    die([`FORMAT ROW MOVED: ${bad.length} row(s) the base records are not in this tree as they were (#4512).`, `    ${where}`, ...bad.map((b) => `    ${b}`), '',
      '  A recorded version names one shape for good. Restore the row, raise the format above it,',
      '  then `npx tsx packages/engine/lint-format-history.ts --accept --note "<what it adds>"` appends a new one.']);
  console.log(`  ✓ ${FORMATS}: all ${Object.values(held).flat().length} rows the base records are unchanged (${Object.values(nowRows).flat().length} in the tree)`);
}
