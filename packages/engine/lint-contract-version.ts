/**
 * A PUBLISHED VERSION MOVES AGAINST THE BASE, NOT ONLY AGAINST ITS OWN BASELINE (#2334, #3978, #5520, #4512).
 *
 *   npx tsx packages/engine/lint-contract-version.ts
 *
 * `token-contract.ts --check` compares the live surface with the committed baseline, and the constant
 * with the baseline's recorded `contractVersion` (#1768). Both of its sides live in the tree under check.
 * So after an `--accept`, writing the previous number back into `version.ts` AND into the baseline's
 * `contractVersion` leaves the tree agreeing with itself: the surface matches the baseline, the constant
 * matches the number the baseline records, and every gate passes. `--accept`'s refusal guards only the
 * accept. A consumer pinned to the old number then gets a moved surface under it.
 *
 * This gate takes the expected number from git instead (docs/34: the expected value comes from the base,
 * never from the tree under check). It reads the committed baseline and `CONTRACT_VERSION` at the base,
 * and the committed baseline and `CONTRACT_VERSION` in the tree, and requires:
 *
 *   - a guaranteed path REMOVED or RETYPED since the base → a MAJOR increment over the base's number;
 *   - a guaranteed path ADDED, and none removed or retyped → at least a MINOR increment;
 *   - no guaranteed path moved → the base's number, exactly. Raised with nothing to record is refused,
 *     as `token-contract.ts` refuses it in-tree (#1768); lowered is refused at every level.
 *
 * "At least": a larger increment than the diff needs passes, the policy `docs/30` and `satisfiesBump`
 * state. A demotion (guaranteed → brand-dependent) leaves the guaranteed set, so it counts as a removal,
 * which is how `classify` levels it too.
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
 * The path diff and the increment rule are written out here rather than taken from `classify` and
 * `satisfiesBump` in `version.ts`, or from `classifyContract` and `classifySchema` in `component-contract.ts`. Those are what `--accept` decides with, so a gate that called them would
 * agree with an accept by construction (docs/34 shape 2). Both are a few lines; the duplication is the gate.
 * The self-check below holds this file's copy to literal expectations before the real run.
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
 * A branch that moved the surface is also held to the base branch's CURRENT number, not only the merge
 * base's: two PRs that each raise 14.7.0 to 15.0.0 make the identical edit, merge with no conflict, and
 * each passed against 14.7.0. In CI on a pull request the base branch is fetched again at run time first
 * (a failed fetch fails); locally the check reads whatever `origin/main` already says.
 *
 * The tree side is the files on disk, not HEAD, so an uncommitted edit to either is seen on the run after
 * the edit, the same reading `token-contract.ts --check` takes.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comparisonBase, mergeGroupBase } from './comparison-base';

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
}
const SURFACES: Surface[] = [
  { constant: 'CONTRACT_VERSION', file: BASELINE, noun: 'the guaranteed surface', gate: 'token-contract.ts', changedIs: 'major', changed: 'RETYPED', read: (j) => j.guaranteed },
  { constant: 'COMPONENT_CONTRACT_VERSION', file: COMPONENTS, noun: 'the component contract', gate: 'component-contract.ts', changedIs: 'patch', changed: 'CHANGED', read: (j) => j.components && componentNames(j.components) },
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
interface Side { version: string; surface: Record<string, string> }
/** One side of one surface: null only when it has neither the constant nor the file (a commit before it began). */
const side = (s: Surface, versionSrc: string | null, json: string | null, whence: string): Side | null => {
  const version = versionSrc === null ? null : constantIn(versionSrc, s.constant);
  if (version === null && json === null) return null;
  if (version === null)
    return die([`cannot find ${s.constant} in ${VERSION} (${whence}) — this check CANNOT RUN.`,
      `  It must read \`export const ${s.constant} = '<MAJOR.MINOR.PATCH>';\`. A reworded declaration is updated here in the same PR.`]);
  if (json === null) return die([`${VERSION} (${whence}) has ${s.constant} and there is no ${s.file} — this check CANNOT RUN.`]);
  const surface = s.read(parsed(json, s.file, whence));
  if (!surface || !Object.keys(surface).length)
    return die([`${s.file} (${whence}) records nothing for ${s.constant} — this check CANNOT RUN.`, '  Every claim here is "every name that …", and each is vacuously true of none.']);
  return { version, surface };
};
const sideAt = (s: Surface, rev: string): Side | null => side(s, atRev(rev, VERSION), atRev(rev, s.file), `at ${rev.slice(0, 8)}`);
const inTree = (p: string): string => {
  try { return readFileSync(resolve(REPO, p), 'utf8'); } catch (e) { return die([`cannot read ${p} in the tree — this check CANNOT RUN.`, `    ${(e as Error).message}`]); }
};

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
console.log(`Published versions against the base (#2334, #3978, #4512) — ${where}`);

// A branch that moved a surface is also held to the base branch's CURRENT number. Two PRs that each raise 14.7.0 to
// 15.0.0 for different removals make the identical edit to the number, so git merges them without a conflict, and
// each passed against a merge base at 14.7.0. Off the base branch only, and only when the surface moved here; on
// main's push run the parent comparison is the same question.
const tip = git('rev-parse', `${baseRef}^{commit}`).out.trim();

for (const s of SURFACES) {
  const now = side(s, inTree(VERSION), inTree(s.file), 'in the tree')!;
  const was = sideAt(s, base);
  if (!was) { console.log(`  ${s.constant}: ${now.version}; the base has neither the constant nor its baseline, so this is its first record`); continue; }
  const m = moves(was.surface, now.surface, s.changedIs);
  const wrong = verdict(semver(was.version, `${VERSION} at ${base.slice(0, 8)}`), semver(now.version, `${VERSION} in the tree`), m.level);
  const moved = [...listing('REMOVED', m.removed), ...listing(s.changed, m.changed), ...listing('ADDED', m.added)];
  const increment = m.level.toUpperCase();

  console.log(`  ${s.constant}: ${was.version} at the base → ${now.version} in the tree`);
  console.log(`    ${s.noun} since the base: ${m.added.length} added, ${m.removed.length} removed, ${m.changed.length} ${s.changed.toLowerCase()} — ${m.level === 'none' ? 'no change' : `a ${increment} change`}`);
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
        ...steps(s, baseRef!, `raise ${s.constant} by at least a ${m.level} increment over ${there.version}`),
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
