/**
 * RELEASE-NOTES GATE (#2650, owner decision Q308.1 A) — every release's notes say exactly what git says
 * changed between the fold before it and its own fold, and classify each change by docs/30's rule.
 *
 *   npx tsx packages/engine/lint-release-notes.ts
 *
 * It fails BY NAME when:
 *
 *   BREAKING CHANGE MISSING   a breaking change in the computed diff is not among a release's items.
 *   MISSING                   a new or fix change in the computed diff is not among them.
 *   CLAIMED, NOT IN THE DIFF  an item names a change the diff does not show.
 *   MISCLASSIFIED             an item's class is not the class the rule gives its kind (a removal is
 *                             breaking whatever the notes call it).
 *   TEXT                      an item's sentence does not name the set, property, value or token it is about,
 *                             or does not say what its kind says happened (SAYS, below): a sentence that
 *                             reverses its item, names kept, fails here.
 *   DATE                      a release's date is not a day git allows: before the fold that set the version
 *                             before it, or after its own fold (the working tree: after today, UTC).
 *   READER SUMMARY            a line a folded change note wrote for readers (#2875) is dropped or reworded
 *                             between the note and the release: the set builds differently, and its item is
 *                             not that sentence.
 *   MARKDOWN                  the `.md` page's list lines are not exactly the `.json` items' sentences (sets
 *                             that share a reader summary share a line), or
 *                             its title or header line (date, `from` version, the three counts) disagrees
 *                             with the `.json` and its items (#2692).
 *   NOTES                     the folded change notes are not exactly the ones that version's fold deleted.
 *   INDEX                     `index.json` and the release files disagree, in either direction, or an index
 *                             entry's counts, highlights or items (what the plugin shows) are not the release's.
 *   REPRESENTED               a version assigned at or after FLOOR has no release.
 *
 * A shallow clone CANNOT RUN rather than reporting its missing history as notes that disagree with git.
 *
 * ── WHERE THE TWO SIDES COME FROM (docs/34) ─────────────────────────────────────────────────────────
 *
 * SUBJECT: the committed `docs/public/releases/*`, written by `release-notes.ts` (called from `fold.ts`).
 * ORACLE: git. For a version V, HEAD is the single-parent commit in HEAD's history (on a PR into a branch
 * other than `main`, the history of the `main` HEAD carries, #3863) that set
 * `ENGINE_VERSION` to V (its fold), or the working tree when no commit has yet (a fold being written).
 * BASE is the commit that set the version before it. At each, this file reads the same five committed
 * records the generator reads and the rename ledger, and derives the changes with ITS OWN CODE.
 *
 * It never imports `release-notes.ts` (docs/34 shape 2): a gate that called the generator would agree
 * with it at every commit, including the one that drops a breaking line. The shared inputs are the
 * committed records and the ledger, which are what shipped (shape 17's acceptable ancestor), and the item
 * shape, which is the data contract between the two. The classification table below is restated, not
 * shared, so a generator that moves a kind to another class fails here.
 *
 * WHERE A CHANGE HAS TWO RECORDS, this file reads the one the generator doesn't (#6620), because both once skipped the
 * same three kinds of change and so agreed:
 *
 *   change                                 the generator reads                 this file reads
 *   a set or component renamed whole       the ledger, old name to new         the ledger, new name back to its old ones
 *   a coded component's name, a default,   `components.ai.json`                `component-contract.json`, once both sides have it
 *   a prop that is required
 *   a prop left out means something else   the ledger's `combine` entry        the ids: `<id>-<value>` became `<id>`
 *   a token name given to another step     the contract's `reassigned` list    the emitted values: every brand's old value
 *                                                                              under the name now sits under a new sibling
 *   a prop's value that reads one (#6644)  the definition, loaded, and        the definition's text, and the size its token
 *                                          the `reassigned` list               has in every brand's emitted values
 *   a file no longer written               `payload-manifest.json`             the files under `out/`, and `regen.ts`'s
 *                                                                              list of those it doesn't commit
 *
 * ── LIMITS ───────────────────────────────────────────────────────────────────────────────────────────
 *
 * 1. It checks WHAT each item says changed, its class, that its sentence names its subject and that it
 *    carries its kind's phrase (SAYS) and no phrase of another class. It does not judge the wording;
 *    `lint-voice.ts` and `lint-us-english.ts` scan `docs/public/**` for that. SAYS restates the
 *    generator's sentence templates as phrases, so a reworded template moves SAYS in the same PR.
 * 2. A merge is never a fold (`main` is squash-only), so a feature branch that merges `main` across a
 *    fold is checked against the fold on `main`'s side, and sees the same releases CI does.
 * 3. A fold PR that merges `main` sees `main`'s record changes in its own range and fails until
 *    `release-notes.ts --refresh` rewrites its notes. That is the gate working: the squash would ship
 *    those changes under this version.
 *
 * 4. A PROP'S VALUE THAT MOVED is seen where the definition binds the value itself, as `<prop>.<value>`. No other record says
 *    which token a value reads, so one bound under another key is outside both files. Here the binding is also read as text,
 *    under the `  id:` line above it: one a definition builds in code is missed here alone, and fails as CLAIMED.
 *
 * ── MUTATION REGISTER ────────────────────────────────────────────────────────────────────────────────
 *
 * Run over a fold committed in a throwaway worktree that removes a Figma value and a coded prop value
 * (so the release carries breaking items), each fault applied to the committed notes:
 *
 *   M1  one breaking item dropped from the `.json` and its line from the `.md` → BREAKING CHANGE MISSING.
 *   M2  a fake breaking item added to both → CLAIMED, NOT IN THE DIFF.
 *   M3  a removal's class set to `fix`, in both → MISCLASSIFIED.
 *   M4  one breaking line dropped from the `.md` only → MARKDOWN.
 *   M5  the newest release's files deleted → REPRESENTED and INDEX.
 *
 * Run over the committed releases:
 *
 *   M6  a `value-added` sentence inverted to "lost its value", names kept, in the `.json`, `.md` and
 *       `index.json` → TEXT.
 *   M7  a release's date set to 2026-01-01 in its `.json` and `index.json` → DATE.
 *   M8  the gate run in a `--depth 50` clone → CANNOT RUN, naming `git fetch --unshallow`.
 *   M9  the fold walk back on `--first-parent` with merges kept, on a branch that merged `main` across the
 *       0.237.0 fold → NOTES: the merge is read as the fold, and the notes carry change notes it did not fold.
 *   M10 a `token-added` sentence's type word changed (dimension → color) in the `.json` and `.md` → TEXT.
 *   M11 0.237.0.md's header date changed to 2026-10-09 in the `.md` only → MARKDOWN (dated).
 *   M12 its `29 new` changed to `28 new` in the `.md` only → MARKDOWN (counts 28 new).
 *   M13 its `0 breaking changes` changed to `3 breaking changes` in the `.md` only → MARKDOWN (counts 3 breaking).
 *   M14 its `from 0.236.0` changed to `from 0.235.0` in the `.md` only → MARKDOWN (follows).
 *
 * Run over a fold of what was pending for 0.241.0 (#6620), each a change to `release-notes.ts` and a fresh fold, where
 * `lint-folded-tree.ts` runs this gate:
 *
 *   M20 the `def` entries not read (`renamedIds` returns nothing) → BREAKING CHANGE MISSING, `set-renamed`, and
 *       CLAIMED, `set-removed` and `set-added`.
 *   M21 a renamed set also listed as added → CLAIMED, `set-added`.
 *   M22 `reassigned` not read → BREAKING CHANGE MISSING, `token-reassigned`.
 *   M23 a moved default classed `fix` → MISCLASSIFIED.
 *   M24 the `combine` entry not read → BREAKING CHANGE MISSING, `prop-unset`.
 *   M25 the files not compared → BREAKING CHANGE MISSING, `file-removed`.
 *   M26 a component's name not compared → BREAKING CHANGE MISSING, `component-renamed`.
 *   M27 a rename's sentence with its two names swapped → TEXT.
 *   M28 a new prop that is required listed as any new prop → BREAKING CHANGE MISSING, `prop-required`, and CLAIMED,
 *       `prop-added`, here and on the committed 0.238.0.
 *   M29 a prop that stays and becomes required not read, in a fold where one does → BREAKING CHANGE MISSING, `prop-required`.
 *
 *   M30 a value that stays and reads a token given to another step not read (#6644) → BREAKING CHANGE MISSING,
 *       `prop-value-reassigned`, for `icon` and `spinner`.
 *   M31 its sentence with the two sizes swapped → TEXT.
 *   M32 it classed `new` → MISCLASSIFIED.
 *
 * Run by `test.ts`'s #2875 arms, over a fold replayed in a clone:
 *
 *   M18 the release's reader summary put back to "builds differently" → READER SUMMARY, naming the note.
 *   M19 `release-notes.ts` ignoring the notes' lines (`summaries.get(id)` → undefined) → the same, from the fold itself.
 *
 * Run by `test.ts`'s #3863 replay (an integration branch refreshed from `main` by a squash, then by a real merge):
 *
 *   M15 the walk on HEAD again on a PR into another base → NOTES on the refresh: the squash is read as the fold.
 *   M16 `integrationBase` in place of `carriedMain` → NOTES on an ordinary PR into the branch after the refresh.
 *   M17 `carriedMain` not returning null for `main` → the PR-to-main case reads its folds from `origin/main`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { carriedMain } from './comparison-base';
import { readReaderSummary } from './reader-summary-audit';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = 'docs/public/releases';
/** The oldest version with every record on both sides of its diff (#2265 added the axes baseline after
 *  the 0.232.0 fold). Every version from here on carries a release. */
const FLOOR = '0.234.0';

const git = (...args: string[]): { ok: boolean; out: string; err: string } => {
  const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr ?? '').trim() };
};
const cannotRun = (why: string): never => {
  console.error(`\n❌ lint-release-notes CANNOT RUN — ${why}`);
  console.error('  In CI, `ci.yml` sets `fetch-depth: 0`; locally, `git fetch --unshallow`.');
  process.exit(1);
};
/** `null` = the working tree. */
const fileAt = (at: string | null, rel: string): string | null => {
  if (at === null) { const p = join(repo, rel); return existsSync(p) ? readFileSync(p, 'utf8') : null; }
  const r = git('show', `${at}:${rel}`);
  return r.ok ? r.out : null;
};
if (git('rev-parse', '--is-shallow-repository').out.trim() !== 'false') cannotRun('this clone is shallow (or not a git work tree), so the fold history the notes are checked against is not all here');
const versionIn = (src: string | null): string | null => (src ? /ENGINE_VERSION = '(\d+\.\d+\.\d+)'/.exec(src)?.[1] ?? null : null);
const cmpVersion = (a: string, b: string): number => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

// ---- THE RULE, restated (docs/30 "Change classification", one layer wider) -------------------------
const CLASS_OF: Record<string, 'breaking' | 'new' | 'fix'> = {
  'set-removed': 'breaking', 'axis-removed': 'breaking', 'axis-renamed': 'breaking', 'value-removed': 'breaking', 'value-renamed': 'breaking',
  'component-removed': 'breaking', 'prop-removed': 'breaking', 'prop-value-removed': 'breaking', 'prop-retyped': 'breaking',
  'token-removed': 'breaking', 'token-retyped': 'breaking',
  // #6620: a whole rename, and what moves or stops arriving under a name that stays.
  'set-renamed': 'breaking', 'component-renamed': 'breaking', 'prop-default': 'breaking', 'prop-unset': 'breaking', 'token-reassigned': 'breaking', 'file-removed': 'breaking', 'prop-required': 'breaking', 'prop-value-reassigned': 'breaking',
  'set-added': 'new', 'axis-added': 'new', 'value-added': 'new', 'component-added': 'new', 'prop-added': 'new', 'prop-value-added': 'new', 'token-added': 'new',
  'set-rebuilt': 'fix', 'set-summary': 'fix',
};

/** What each kind's sentence must say happened, restated from the rule rather than read from the
 *  generator. Code spans are stripped first, so a name never supplies the phrase. */
const SAYS: Record<string, RegExp> = {
  'set-added': /is a new (component set|building block)/, 'set-removed': /no longer builds/,
  'axis-added': /has a new property/, 'axis-removed': /the +property is gone/, 'axis-renamed': /the +property is now called/,
  'value-added': /has (a new value,|new values:)/, 'value-removed': /no longer has the values?/, 'value-renamed': /the +value +is now called/,
  'set-rebuilt': /builds differently/,
  'component-added': /is a new component/, 'component-removed': /is gone/,
  'prop-added': /has a new prop/, 'prop-removed': /no longer has the +prop/, 'prop-retyped': /changes type, from/,
  'prop-value-added': /takes (a new value,|new values:)/, 'prop-value-removed': /no longer takes/, 'prop-default': /now defaults to/,
  'token-added': /is a new .*token/, 'token-removed': /is gone/, 'token-retyped': /changes type, from/,
  'set-renamed': /^ +is now called/, 'component-renamed': /^ +is now called/, 'prop-unset': /with no +is now +, not/,
  'token-reassigned': /is now \d+px, not \d+px\. The \d+px step is/, 'file-removed': /is no longer written/, 'prop-required': /^ +now needs +\.$/,
  'prop-value-reassigned': /: the +value +is now \d+px, not \d+px\.( The \d+px size is +\.)?$/,
};
/** A phrase that belongs to another class: a new or fix sentence that says something went away, or a
 *  breaking one that says something arrived. */
const NOT_IN: Record<string, RegExp> = {
  breaking: /\bnew\b|builds differently/,
  new: /no longer|is gone|is now called|now needs|changes type|lost|removed/,
  fix: /no longer|is gone|is now called|now needs|changes type|lost|removed|\bnew\b/,
};
const prose = (t: string): string => t.replace(/`[^`]*`/g, '');

type Item = { class?: string; area: string; kind: string; component?: string; property?: string; value?: string; values?: string[]; token?: string; file?: string; from?: string; to?: string; text?: string };
const identity = (i: Item): string =>
  [i.area, i.kind, i.component ?? '', i.property ?? '', i.value ?? '', i.token ?? '', i.file ?? '', i.from ?? '', i.to ?? '', [...(i.values ?? [])].sort().join(',')].join(' | ');

// ---- the oracle: the changes between two trees, derived here ------------------------------------
type Recs = {
  axes: Record<string, { axes: Record<string, string[]>; members: number }>;
  surface: Record<string, unknown>;
  comps: Record<string, { name: string; props?: { name: string; type?: string; required?: boolean; default?: unknown; values?: string[] }[] }>;
  guaranteed: Record<string, string>;
  deprecated: Map<string, string>;
  /** Each component's name, and its props' defaults and which are required, as `component-contract.json` holds them; null
   *  before that file existed. */
  contract: Record<string, { name: string; props: Record<string, { required?: boolean; default?: unknown }> }> | null;
  /** The files the engine writes for a consumer, `{brand}` and `{mode}` standing for theirs. */
  files: Set<string>;
  /** Each emitted brand's tokens, by path without the root, their values as text without the root. */
  brands: Map<string, Map<string, string>>;
  /** What each definition's source binds, `<def id> <prop>.<value>` to a token: read as text, so nothing here runs it. */
  bound: Map<string, string>;
  ledger: { def: string; kind: string; axis?: string; from?: string; to?: string }[];
};
const recordsAt = async (at: string | null): Promise<Recs> => {
  const need = (rel: string): unknown => {
    const s = fileAt(at, rel);
    if (s === null) cannotRun(`${rel} is missing at ${at ?? 'the working tree'}`);
    return JSON.parse(s!);
  };
  const componentContract = fileAt(at, 'packages/engine/schema/component-contract.json');
  const contract = need('packages/engine/schema/token-contract.json') as { guaranteed: Record<string, string>; deprecations?: { path: string; replacedBy: string }[] };
  let ledger: Recs['ledger'] = [];
  const src = fileAt(at, 'packages/engine/component-renames.ts');
  if (src) {
    const d = mkdtempSync(join(realpathSync(tmpdir()), 'p3-lint-release-'));
    try {
      const f = join(d, 'ledger.ts'); writeFileSync(f, src);
      // The files the ledger imports, beside it (each absent at a commit older than it). Named here, not read from `release-notes.ts`.
      for (const name of ['rtl-source-id.ts', 'def-renames.ts']) {
        const dep = fileAt(at, `packages/engine/${name}`);
        if (dep !== null) writeFileSync(join(d, name), dep);
      }
      ledger = [...(((await import(pathToFileURL(f).href)) as { COMPONENT_RENAMES?: Recs['ledger'] }).COMPONENT_RENAMES ?? [])]; }
    finally { rmSync(d, { recursive: true, force: true }); }
  }
  return {
    axes: need('packages/engine/schema/component-axes.json') as Recs['axes'],
    surface: (need('packages/engine/schema/component-surface.json') as { defs: Record<string, unknown> }).defs,
    comps: (need('packages/engine/out/components/components.ai.json') as { components: Recs['comps'] }).components,
    guaranteed: contract.guaranteed,
    deprecated: new Map((contract.deprecations ?? []).map((x) => [x.path, x.replacedBy])),
    contract: componentContract ? (JSON.parse(componentContract) as { components: NonNullable<Recs['contract']> }).components : null,
    files: filesAt(at),
    brands: brandsAt(at),
    bound: boundAt(at),
    ledger,
  };
};

const OUT = 'packages/engine/out';
const listAt = (at: string | null, dir: string): string[] => {
  // The working tree's committed set is the index's, so a gitignored export is not read as one.
  const r = at === null ? git('ls-files', '--', dir) : git('ls-tree', '-r', '--name-only', at, '--', dir);
  if (!r.ok || !r.out.trim()) cannotRun(`cannot list ${dir} at ${at ?? 'the working tree'}`);
  return r.out.trim().split('\n').filter((p) => at !== null || existsSync(join(repo, p)));
};
/** The kinds of file under `out/`: the committed ones by name, and the ones `regen.ts` says it writes and doesn't commit.
 *  Left out: `figma/` (the plugin's input, not a file handed to anyone), the per-component pages (one per component, so a
 *  removed component would read as a removed file) and what the manifest calls ours. */
const filesAt = (at: string | null): Set<string> => {
  const ours = new Set(((JSON.parse(fileAt(at, 'packages/engine/schema/payload-manifest.json') ?? '{}') as { ours?: { pattern: string }[] }).ours ?? []).map((o) => o.pattern));
  const paths = listAt(at, OUT).map((p) => p.slice(OUT.length + 1)).filter((p) => !p.startsWith('figma/') && !p.endsWith('.md') && !ours.has(`out/${p}`));
  const modes = new Set(paths.map((p) => /^[^./]+\.([^.]+)\.overlay\.tokens\.json$/.exec(p)?.[1]).filter(Boolean));
  const kinds = new Set(paths.map((p) => {
    if (p.startsWith('components/')) return p;
    const cut = p.lastIndexOf('/') + 1, [, ...rest] = p.slice(cut).split('.');
    return `${p.slice(0, cut)}${[p.startsWith('specs/') ? '{file}' : '{brand}', ...rest.map((x) => (modes.has(x) ? '{mode}' : x))].join('.')}`;
  }));
  const uncommitted = /UNCOMMITTED_OUT = \[([^\]]*)\]/.exec(fileAt(at, 'packages/engine/regen.ts') ?? '')?.[1] ?? '';
  for (const m of uncommitted.matchAll(/'([^']+)'/g)) kinds.add(m[1]);
  return kinds;
};
const boundAt = (at: string | null): Recs['bound'] => {
  const out: Recs['bound'] = new Map();
  const r = git('grep', '--no-color', '-h', '-E', "^  id: '|^    '[A-Za-z]+\\.[a-z0-9-]+': '", ...(at === null ? [] : [at]), '--', 'packages/engine/components/*.ts');
  let id = '';
  for (const l of r.out.split('\n')) {
    const def = /^  id: '([^']+)'/.exec(l)?.[1];
    if (def) { id = def; continue; }
    const m = /^    '([^']+)': '([^']+)'/.exec(l);
    if (m) out.set(`${id} ${m[1]}`, m[2]);
  }
  if (!out.size) cannotRun(`no definition's tokens can be read at ${at ?? 'the working tree'}, so a value that moved with its token cannot be seen`);
  return out;
};
const brandsAt = (at: string | null): Recs['brands'] => {
  const out: Recs['brands'] = new Map();
  for (const p of listAt(at, OUT)) {
    const brand = /\/out\/([^./]+)\.tokens\.json$/.exec(p)?.[1];
    if (!brand) continue;
    const flat = new Map<string, string>();
    const tree = JSON.parse(fileAt(at, p)!) as Record<string, unknown>;
    const walk = (n: Record<string, unknown>, path: string[]): void => {
      if ('$value' in n) { flat.set(path.slice(1).join('.'), JSON.stringify(n.$value).split(`{${path[0]}.`).join('{')); return; }
      for (const [k, v] of Object.entries(n)) if (!k.startsWith('$') && v && typeof v === 'object') walk(v as Record<string, unknown>, [...path, k]);
    };
    walk(tree, []);
    out.set(brand, flat);
  }
  if (!out.size) cannotRun(`no brand's tokens at ${at ?? 'the working tree'}`);
  return out;
};

/** `summaries`: what the folded notes say to readers, by set. */
const changes = (b: Recs, h: Recs, summaries: ReadonlyMap<string, string>): Item[] => {
  const got: Item[] = [], seen = new Set<string>();
  // Two old sets combined into one can show the same change twice; it is one change.
  const add = (i: Item): void => { const k = identity(i); if (!seen.has(k)) { seen.add(k); got.push(i); } };
  /** Every name the ledger says `id` had, `id` first: walked back from the new name (#6620). */
  const formerly = (id: string): string[] => {
    const names = [id];
    for (const at of names) for (const r of h.ledger) if (r.kind === 'def' && r.to === at && !names.includes(r.def)) names.push(r.def);
    return names;
  };
  /** Each pair of an old id and the id it is now, null where there is none on one side. */
  const pairs = (was: Record<string, unknown>, now: Record<string, unknown>): [string | null, string | null][] => {
    const out: [string | null, string | null][] = [], paired = new Set<string>();
    for (const id of Object.keys(now)) {
      const from = formerly(id).filter((x) => x in was && (x === id || !(x in now)));
      for (const x of from) { out.push([x, id]); paired.add(x); }
      if (!from.length) out.push([null, id]);
    }
    for (const id of Object.keys(was)) if (!paired.has(id)) out.push([id, null]);
    return out;
  };
  // Figma sets.
  const setPairs = pairs(b.axes, h.axes);
  for (const [old, next] of setPairs) {
    if (old === null) { add({ area: 'figma', kind: 'set-added', component: next! }); continue; }
    if (next === null) { add({ area: 'figma', kind: 'set-removed', component: old }); continue; }
    const id = next, was = b.axes[old], now = h.axes[id], names = formerly(id);
    if (old !== id) add({ area: 'figma', kind: 'set-renamed', component: id, from: old, to: id });
    const rename = (kind: string, name: string, axis?: string): string => {
      let at = name; const seen = new Set<string>();
      while (!seen.has(at)) {
        seen.add(at);
        const r = h.ledger.find((x) => (old === id ? x.def === id : names.includes(x.def)) && x.kind === kind && x.from === at && (axis === undefined || x.axis === axis));
        if (!r?.to) break;
        at = r.to;
      }
      return at;
    };
    const landed = new Set<string>();
    for (const axis of Object.keys(was.axes)) {
      const to = rename('axis', axis);
      if (!(to in now.axes)) { add({ area: 'figma', kind: 'axis-removed', component: id, property: axis }); continue; }
      landed.add(to);
      if (to !== axis) add({ area: 'figma', kind: 'axis-renamed', component: id, from: axis, to });
      const kept = new Set<string>(); const gone: string[] = [];
      for (const v of was.axes[axis]) {
        const w = rename('value', v, to);
        if (now.axes[to].includes(w)) { kept.add(w); if (w !== v) add({ area: 'figma', kind: 'value-renamed', component: id, property: to, from: v, to: w }); }
        else gone.push(v);
      }
      if (gone.length) add({ area: 'figma', kind: 'value-removed', component: id, property: to, values: gone });
      const fresh = now.axes[to].filter((w) => !kept.has(w));
      if (fresh.length) add({ area: 'figma', kind: 'value-added', component: id, property: to, values: fresh });
    }
    for (const axis of Object.keys(now.axes)) if (!landed.has(axis)) add({ area: 'figma', kind: 'axis-added', component: id, property: axis });
  }
  const said = new Set(got.map((i) => i.component));
  // A set's digests, one per brand scenario (`<id>@<scenario>`), read on each side under the name it had there. Where two old
  // sets became one, the one that already held the name is compared.
  const digests = (at: Recs, id: string): string => JSON.stringify(Object.entries(at.surface)
    .filter(([k, v]) => k.split('@')[0] === id && v !== null).map(([k, v]) => [k.split('@')[1] ?? '', v]).sort());
  const digestMoved = setPairs.filter(([o, n]) => o !== null && n !== null && (o === n || !(n in b.axes)) && digests(b, o) !== digests(h, n)).map(([, n]) => n!);
  for (const id of digestMoved) {
    if (summaries.has(id)) add({ area: 'figma', kind: 'set-summary', component: id, text: `\`${id}\`: ${summaries.get(id)}` });
    else if (!said.has(id)) add({ area: 'figma', kind: 'set-rebuilt', component: id });
  }
  // Coded components.
  const contracts = b.contract && h.contract ? { b: b.contract, h: h.contract } : null;
  const shown = (x: unknown): string | null => (x === undefined || x === null ? null : String(x));
  const compPairs = pairs(b.comps, h.comps);
  for (const [old, next] of compPairs) {
    if (old === null) { add({ area: 'code', kind: 'component-added', component: next! }); continue; }
    if (next === null) { add({ area: 'code', kind: 'component-removed', component: old }); continue; }
    const id = next, was = b.comps[old], now = h.comps[id];
    const from = contracts?.b[old]?.name ?? was.name, to = contracts?.h[id]?.name ?? now.name;
    if (from !== to) add({ area: 'code', kind: 'component-renamed', component: id, from, to });
    const p0 = new Map((was.props ?? []).map((p) => [p.name, p])), p1 = new Map((now.props ?? []).map((p) => [p.name, p]));
    for (const name of new Set([...p0.keys(), ...p1.keys()])) {
      const p = p0.get(name), q = p1.get(name);
      // Calls that were valid without the prop, and no longer are.
      const optional = !(contracts ? contracts.b[old]?.props[name] : p)?.required, needed = !!(contracts ? contracts.h[id]?.props[name] : q)?.required;
      if (optional && needed) add({ area: 'code', kind: 'prop-required', component: id, property: name });
      if (!p) { if (!needed) add({ area: 'code', kind: 'prop-added', component: id, property: name }); continue; }
      if (!q) { add({ area: 'code', kind: 'prop-removed', component: id, property: name }); continue; }
      const out = (p.values ?? []).filter((v) => !(q.values ?? []).includes(v));
      const inn = (q.values ?? []).filter((v) => !(p.values ?? []).includes(v));
      if (out.length) add({ area: 'code', kind: 'prop-value-removed', component: id, property: name, values: out });
      if (inn.length) add({ area: 'code', kind: 'prop-value-added', component: id, property: name, values: inn });
      if (p.values === undefined && q.values === undefined && (p.type ?? '') !== (q.type ?? '')) add({ area: 'code', kind: 'prop-retyped', component: id, property: name, from: p.type ?? '', to: q.type ?? '' });
      const d0 = shown((contracts?.b[old]?.props[name] ?? p).default), d1 = shown((contracts?.h[id]?.props[name] ?? q).default);
      if (d0 !== d1) add({ area: 'code', kind: 'prop-default', component: id, property: name, from: d0 ?? '', to: d1 ?? '' });
    }
    // `<id>-<value>` became `<id>`, which was there already, and `<id>` gained a prop that is `<value>` when left out: so what
    // `<id>` was before is the prop's other value. With several others the ids can't say which, and the value is left blank.
    if (old !== id && id in b.comps) for (const q of now.props ?? []) {
      if ((b.comps[id].props ?? []).some((p) => p.name === q.name) || old !== `${id}-${shown(q.default)}`) continue;
      const others = (q.values ?? []).filter((v) => v !== shown(q.default));
      add({ area: 'code', kind: 'prop-unset', component: id, property: q.name, from: others.length === 1 ? others[0] : '', to: shown(q.default)! });
    }
  }
  // Files.
  for (const f of b.files) if (!h.files.has(f)) add({ area: 'code', kind: 'file-removed', file: f.split('/').at(-1) });
  // Guaranteed tokens.
  for (const path of new Set([...Object.keys(b.guaranteed), ...Object.keys(h.guaranteed)])) {
    const t0 = b.guaranteed[path], t1 = h.guaranteed[path];
    if (t0 === undefined) add({ area: 'tokens', kind: 'token-added', token: path });
    else if (t1 === undefined) add({ area: 'tokens', kind: 'token-removed', token: path, ...(h.deprecated.has(path) ? { to: h.deprecated.get(path) } : {}) });
    else if (t0 !== t1) add({ area: 'tokens', kind: 'token-retyped', token: path, from: t0, to: t1 });
  }
  // A name given to another step: in every brand on both sides, a sibling the contract didn't have now holds the value this
  // name had, and this name holds another. A value a brand merely moved has no such sibling.
  const both = [...b.brands.keys()].filter((x) => h.brands.has(x)).map((x) => [b.brands.get(x)!, h.brands.get(x)!] as const);
  if (!both.length) cannotRun('no brand is emitted on both sides, so a token name given to another value cannot be seen');
  const group = (p: string): string => p.slice(0, p.lastIndexOf('.'));
  const px = (v: string | undefined): string => `${/(\d+)(?:px|\})?"?$/.exec(v ?? '')?.[1] ?? '?'}px`;
  const fresh = Object.keys(h.guaranteed).filter((p) => !(p in b.guaranteed));
  for (const path of Object.keys(b.guaranteed)) {
    if (!(path in h.guaranteed) || !both.every(([t0, t1]) => t0.has(path) && t1.has(path) && t0.get(path) !== t1.get(path))) continue;
    const to = fresh.find((q) => group(q) === group(path) && both.every(([t0, t1]) => t1.get(q) === t0.get(path)));
    if (to) add({ area: 'tokens', kind: 'token-reassigned', token: path, from: px(both[0][0].get(path)), to, values: [px(both[0][1].get(path))] });
  }
  // A prop's value that stays and is another size (#6644): in every brand, the token it is bound to held one value and holds
  // another. It is the name that moved, not a brand's size, when the value is still bound to a name given to another step, or
  // when a value the prop didn't have now holds the old size.
  const given = new Set(got.filter((i) => i.kind === 'token-reassigned').map((i) => i.token));
  for (const [old, id] of compPairs) if (old !== null && id !== null) for (const q of h.comps[id].props ?? []) {
    const had = b.comps[old].props?.find((p) => p.name === q.name)?.values ?? [];
    for (const v of had.filter((x) => q.values?.includes(x))) {
      const t0 = b.bound.get(`${old} ${q.name}.${v}`), t1 = h.bound.get(`${id} ${q.name}.${v}`);
      if (!t0 || !t1 || !both.every(([x, y]) => x.has(t0) && y.has(t1) && x.get(t0) !== y.get(t1))) continue;
      const instead = q.values!.find((w) => { const t = h.bound.get(`${id} ${q.name}.${w}`); return !had.includes(w) && !!t && both.every(([x, y]) => y.get(t) === x.get(t0)); });
      if (instead || (t0 === t1 && given.has(t0))) add({ area: 'code', kind: 'prop-value-reassigned', component: id, property: q.name, value: v, from: px(both[0][0].get(t0)), ...(instead ? { to: instead } : {}), values: [px(both[0][1].get(t1))] });
    }
  }
  return got.map((i) => ({ ...i, class: CLASS_OF[i.kind] }));
};

// ---- the history ---------------------------------------------------------------------------------
// A fold is a commit with ONE parent that sets the version. `main` is squash-only, so a commit with two
// parents is a feature branch merging `main`; read against its first parent (the branch) it moves the
// version, and `--first-parent` took it for the fold, so a branch that merged `main` across a fold was
// checked against a diff holding the branch's own changes. So: the whole history, each record's parents
// printed, and any record with more than one parent skipped here rather than trusted to a git flag.
//
// A PR into a branch other than `main` walks from the `main` its tree carries instead (#3863, `carriedMain` in
// `comparison-base.ts`). `main` is the only branch that folds, and an integration branch refreshed by a squash
// (#3833, a96bdd6a on `poc/arm-1`) holds a single-parent commit setting `main`'s version, spanning everything
// `main` merged since the branch last met it. Walked from HEAD, that squash is the newest commit setting the
// version, so it was read as the fold, on every later PR into the branch: 0.238.0 judged over `be03a0dc..a96bdd6a`,
// 86 problems in notes `main`'s own run had passed. `GITHUB_BASE_REF` names the base, as in every git-history gate;
// unset (a push run, a merge-group run, a local run) or `main`, the walk is HEAD's, exactly as before.
const prBase = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : null;
if (prBase && !git('rev-parse', '--verify', '--quiet', `${prBase}^{commit}`).ok) cannotRun(`GITHUB_BASE_REF names ${prBase}, which does not resolve, so which history holds the folds is unknown`);
const carried = prBase ? carriedMain(git, prBase) : null;
const walkFrom = carried?.point ?? 'HEAD';
const folds = new Map<string, string>();
{
  const r = git('log', '-U0', '--format=%x00%H %P', '-G', 'ENGINE_VERSION = ', walkFrom, '--', 'packages/engine/version.ts');
  if (!r.ok) cannotRun('git log failed');
  for (const rec of r.out.split('\0')) {
    const [sha, ...parents] = rec.split('\n')[0].trim().split(/\s+/);
    if (!sha || parents.length !== 1) continue;
    const v = /^\+export const ENGINE_VERSION = '(\d+\.\d+\.\d+)'/m.exec(rec)?.[1];
    if (v && !folds.has(v)) folds.set(v, sha);
  }
}
if (!folds.size) cannotRun(`no single-parent commit in ${carried ? `the history of ${carried.mainRef} at ${carried.point.slice(0, 8)}` : 'HEAD\'s history'} sets ENGINE_VERSION`);
const working = versionIn(fileAt(null, 'packages/engine/version.ts'));
if (!working) cannotRun('cannot read ENGINE_VERSION in the working tree');
/** Where a version's tree is: its fold commit, or the working tree for a fold not yet committed. */
const headOf = (v: string): string | null | undefined => folds.has(v) ? folds.get(v)! : v === working ? null : undefined;

const fails: string[] = [];
const fail = (arm: string, line: string): void => { fails.push(`${arm} — ${line}`); };

// ---- SCOPE: the files, the index and the assigned versions agree ----------------------------------
const files = existsSync(join(repo, DIR)) ? readdirSync(join(repo, DIR)) : [];
const onDisk = files.filter((f) => /^\d+\.\d+\.\d+\.json$/.test(f)).map((f) => f.slice(0, -'.json'.length));
const index = existsSync(join(repo, DIR, 'index.json')) ? JSON.parse(readFileSync(join(repo, DIR, 'index.json'), 'utf8')) as { releases: { version: string; from: string; date: string; md: string; json: string; counts: Record<string, number>; highlights: { component: string; class: string; text: string }[]; items?: { class: string; area: string; kind: string; component?: string; text: string }[] }[] } : { releases: [] };
const indexed = index.releases.map((e) => e.version);
for (const v of onDisk) if (!indexed.includes(v)) fail('INDEX', `${DIR}/${v}.json is not in index.json`);
for (const v of indexed) if (!onDisk.includes(v)) fail('INDEX', `index.json lists ${v}, and ${DIR}/${v}.json does not exist`);
for (const v of onDisk) if (!files.includes(`${v}.md`)) fail('INDEX', `${DIR}/${v}.json has no ${v}.md beside it`);
if (!files.includes('index.md')) fail('INDEX', `${DIR}/index.md is missing`);
else for (const v of indexed) if (!readFileSync(join(repo, DIR, 'index.md'), 'utf8').includes(`[${v}](${v}.md)`)) fail('INDEX', `index.md has no link to ${v}.md`);
const assigned = new Set([...folds.keys(), working!].filter((v) => cmpVersion(v, FLOOR) >= 0));
for (const v of assigned) if (!onDisk.includes(v)) fail('REPRESENTED', `ENGINE_VERSION ${v} is assigned (${folds.has(v) ? `fold ${folds.get(v)!.slice(0, 8)}` : 'the working tree'}) and has no release notes — the fold writes them; for a version already folded, \`npx tsx packages/engine/release-notes.ts --version ${v}\``);

// ---- each release against git ---------------------------------------------------------------------
const report: string[] = [];
for (const v of onDisk.sort(cmpVersion)) {
  const rel = JSON.parse(readFileSync(join(repo, DIR, `${v}.json`), 'utf8')) as { version: string; from: string; base: string; date: string; counts: Record<string, number>; items: Item[]; notes: { slug: string; level: string; prose: string }[] };
  const at = headOf(v);
  if (at === undefined) { fail('CLAIMED, NOT IN THE DIFF', `${v}: no single-parent commit in ${carried ? `${carried.mainRef}'s history at ${carried.point.slice(0, 8)}` : 'HEAD\'s history'} sets ENGINE_VERSION to ${v}, and the working tree is ${working}`); continue; }
  const from = versionIn(fileAt(at === null ? 'HEAD' : `${at}^1`, 'packages/engine/version.ts'));
  if (rel.version !== v) fail('INDEX', `${v}.json says it is ${rel.version}`);
  if (!from || rel.from !== from) { fail('NOTES', `${v}: the notes say they follow ${rel.from}; git says ${from ?? '(unreadable)'}`); continue; }
  const base = folds.get(from);
  if (!base) { fail('NOTES', `${v}: no fold commit sets ${from}`); continue; }
  // The date: no earlier than the fold this one follows, no later than its own fold (UTC days, as the
  // fold writes them). A fold not yet committed is bounded by today.
  const day = (sha: string): string => new Date(git('show', '-s', '--format=%cI', sha).out.trim()).toISOString().slice(0, 10);
  const lo = day(base), hi = at === null ? new Date().toISOString().slice(0, 10) : day(at);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rel.date ?? '') || rel.date < lo || rel.date > hi) fail('DATE', `${v}: the notes are dated ${rel.date}; git puts this fold between ${lo} (${from}'s fold, ${base.slice(0, 8)}) and ${hi} (${at === null ? 'today, the working tree' : `its own fold, ${at.slice(0, 8)}`})`);
  if (rel.base !== base) fail('NOTES', `${v}: the notes start from ${rel.base?.slice(0, 8)}; the fold that set ${from} is ${base.slice(0, 8)}`);

  // The folded notes: the ones this version's fold deleted, as they read before it.
  const before = at === null ? 'HEAD' : `${at}^1`;
  const del = at === null ? git('diff', '--name-only', '--no-renames', '--diff-filter=D', 'HEAD', '--', 'packages/engine/changes') : git('diff', '--name-only', '--no-renames', '--diff-filter=D', before, at, '--', 'packages/engine/changes');
  const folded = new Map(del.out.split('\n').map((p) => p.trim()).filter((p) => p.endsWith('.md') && !p.endsWith('README.md')).map((p) => {
    const m = /^---\nengine:[ \t]*(\S+)[ \t]*\n(?:(?:token|component)-contract:[^\n]*\n)*---\n([\s\S]*)$/.exec((fileAt(before, p) ?? '').replace(/\r\n/g, '\n'));
    return [p.slice(p.lastIndexOf('/') + 1, -3), { level: m?.[1] ?? '?', prose: (m?.[2] ?? '').trim().split('{{ENGINE_VERSION}}').join(v) }];
  }));
  // Their reader summaries (#2875), read with the audit's parser; a set several notes name joins them in note order.
  const summaries = new Map<string, string>(), summedBy = new Map<string, string[]>();
  const fold = (s: string): string => s.toLowerCase();
  for (const slug of [...folded.keys()].sort((x, y) => (fold(x) === fold(y) ? (x < y ? -1 : 1) : fold(x) < fold(y) ? -1 : 1)))
    for (const l of readReaderSummary(folded.get(slug)!.prose).lines) for (const id of l.ids) {
      summaries.set(id, [summaries.get(id), l.text].filter(Boolean).join(' '));
      summedBy.set(id, [...(summedBy.get(id) ?? []), slug]);
    }

  const expected = changes(await recordsAt(base), await recordsAt(at), summaries);
  const want = new Map(expected.map((i) => [identity(i), i]));
  const have = new Map(rel.items.map((i) => [identity(i), i]));
  for (const [k, i] of want) {
    const h = have.get(k);
    if (i.kind === 'set-summary') {
      if (h?.text !== i.text) fail('READER SUMMARY', `${v}: ${summedBy.get(i.component!)!.join(', ')} tells readers "${i.text}", and the release ${h ? `says "${h.text}"` : 'drops it'}`);
      if (h && h.class !== i.class) fail('MISCLASSIFIED', `${v}: ${k} is ${i.class} by the rule; the notes call it ${h.class}`);
    } else if (!h) fail(i.class === 'breaking' ? 'BREAKING CHANGE MISSING' : 'MISSING', `${v}: ${i.class} ${k}`);
    else if (h.class !== i.class) fail('MISCLASSIFIED', `${v}: ${k} is ${i.class} by the rule; the notes call it ${h.class}`);
  }
  for (const [k, h] of have) if (!want.has(k)) fail('CLAIMED, NOT IN THE DIFF', `${v}: ${h.class} ${k}`);
  // The sentence names what it is about: the set or the coded component's name, the property, each value, the token.
  const headRecs = await recordsAt(at);
  const names = headRecs.comps;
  const baseNames = (await recordsAt(base)).comps;
  for (const i of rel.items) {
    const subject = i.area === 'code' ? (names[i.component!] ?? baseNames[i.component!])?.name : i.component;
    const must = [subject, i.property, i.value, i.token, i.file, i.kind === 'prop-value-reassigned' || i.kind === 'token-reassigned' || i.kind.endsWith('renamed') || i.kind === 'token-removed' ? i.to : undefined, ...(i.values ?? [])].filter((x): x is string => !!x);
    for (const m of must) if (!(i.text ?? '').includes(m)) fail('TEXT', `${v}: "${i.text}" does not name ${m}`);
    if (i.kind === 'set-summary') continue; // an author's sentence, held word for word to its note above
    const said = prose(i.text ?? ''), cls = CLASS_OF[i.kind];
    if (!SAYS[i.kind]?.test(said)) fail('TEXT', `${v}: "${i.text}" does not say what ${i.kind} says happened (${SAYS[i.kind] ?? 'no such kind'})`);
    else if (cls && NOT_IN[cls].test(said)) fail('TEXT', `${v}: "${i.text}" is ${i.kind}, ${cls}, and says ${NOT_IN[cls].exec(said)![0]}`);
    // A token's type, read from the contract at the fold rather than from the item: `is a new .*token`
    // accepted any type word, so a dimension token called a color token passed.
    const typed = i.kind === 'token-added' ? [`is a new ${headRecs.guaranteed[i.token!]} token`]
      : i.kind.endsWith('-retyped') ? [`from ${i.from}`, `to ${i.to}`]
      // Which way round: a rename or a new default told backwards names the same two things.
      : i.kind === 'axis-renamed' ? [`${i.from} property is now called ${i.to}`]
      : i.kind.endsWith('-renamed') ? [`${i.from} is now called ${i.to}`]
      : i.kind === 'prop-default' ? [`defaults to ${i.to || 'no default'}, not ${i.from || 'no default'}.`]
      : i.kind === 'prop-unset' ? [`is now ${i.to}, not ${i.from}.`]
      : i.kind === 'prop-value-reassigned' ? [`the ${i.property} value ${i.value} is now ${i.values?.[0]}, not ${i.from}.${i.to ? ` The ${i.from} size is ${i.to}.` : ''}`]
      : i.kind === 'token-reassigned' ? [`is now ${i.values?.[0]}, not ${i.from}. The ${i.from} step is ${i.to}.`] : [];
    for (const t of typed) if (!(i.text ?? '').replace(/`/g, '').includes(t)) fail('TEXT', `${v}: "${i.text}" does not say "${t}"`);
  }
  const counts = { breaking: 0, new: 0, fix: 0 } as Record<string, number>;
  for (const i of rel.items) counts[i.class!] = (counts[i.class!] ?? 0) + 1;
  for (const c of ['breaking', 'new', 'fix']) if (rel.counts[c] !== counts[c]) fail('INDEX', `${v}.json counts ${rel.counts[c]} ${c}; its items hold ${counts[c]}`);

  // The page: its list lines, before "In detail", are the items' sentences, no more and no fewer.
  const md = readFileSync(join(repo, DIR, `${v}.md`), 'utf8');
  const top = md.split('\n## In detail')[0];
  const lines = top.split('\n').filter((l) => l.startsWith('- ') && !/^- \*\*(Breaking|New|Fix):\*\*/.test(l)).map((l) => l.slice(2));
  const texts = rel.items.filter((i) => i.kind !== 'set-summary').map((i) => i.text ?? '');
  // A shared reader summary is one line naming every set it is about, in the items' order.
  const shared = new Map<string, string[]>();
  for (const i of rel.items) if (i.kind === 'set-summary') {
    const sentence = (i.text ?? '').replace(`\`${i.component}\`: `, '');
    shared.set(sentence, [...(shared.get(sentence) ?? []), `\`${i.component}\``]);
  }
  for (const [sentence, ids] of shared) texts.push(`${ids.join(', ')}: ${sentence}`);
  for (const t of texts) if (!lines.includes(t)) fail('MARKDOWN', `${v}.md does not list "${t}"`);
  for (const l of lines) if (!texts.includes(l)) fail('MARKDOWN', `${v}.md lists "${l}", which is not an item in ${v}.json`);
  for (const n of rel.notes) if (!md.includes(n.prose)) fail('MARKDOWN', `${v}.md does not carry the change note ${n.slug}`);
  // The page's title and header line (#2692), the first thing a reader sees: `# What changed in <v>`, then
  // `<date> · from <version> · <n> breaking change(s), <n> new, <n> fix(es)`. The shape is restated here,
  // never read from `release-notes.ts`. Each field is held to the `.json` that DATE and NOTES hold to git,
  // and each count to the classes of the items, not to the `.json`'s own `counts`.
  const head = md.split('\n').slice(0, 6);
  if (head[0] !== `# What changed in ${v}`) fail('MARKDOWN', `${v}.md's title is "${head[0]}", not "# What changed in ${v}"`);
  const hm = head.map((l) => /^(\d{4}-\d{2}-\d{2}) · from (\d+\.\d+\.\d+) · (\d+) breaking (changes?), (\d+) new, (\d+) (fix(?:es)?)$/.exec(l)).find(Boolean);
  if (!hm) fail('MARKDOWN', `${v}.md has no header line of the shape "<date> · from <version> · <n> breaking changes, <n> new, <n> fixes" under its title`);
  else {
    const [, date, fromV, nb, wb, nn, nf, wf] = hm;
    if (date !== rel.date) fail('MARKDOWN', `${v}.md's header is dated ${date}; ${v}.json says ${rel.date}`);
    if (fromV !== rel.from) fail('MARKDOWN', `${v}.md's header says it follows ${fromV}; ${v}.json says ${rel.from}`);
    for (const [c, n] of [['breaking', nb], ['new', nn], ['fix', nf]] as const) {
      if (Number(n) !== counts[c]) fail('MARKDOWN', `${v}.md's header counts ${n} ${c}; ${v}.json's items hold ${counts[c]}`);
    }
    if ((wb === 'change') !== (Number(nb) === 1) || (wf === 'fix') !== (Number(nf) === 1)) fail('MARKDOWN', `${v}.md's header "${hm[0]}" does not agree in number`);
  }

  // The folded notes: exactly the ones this version's fold deleted.
  for (const [slug, n] of folded) {
    const got = rel.notes.find((x) => x.slug === slug);
    if (!got) fail('NOTES', `${v}: its fold folded ${slug}, and the notes do not carry it`);
    else if (got.level !== n.level || got.prose !== n.prose) fail('NOTES', `${v}: ${slug} does not read as the note its fold folded`);
  }
  for (const n of rel.notes) if (!folded.has(n.slug)) fail('NOTES', `${v}: the notes carry ${n.slug}, which its fold did not fold`);

  // The index entry, which the plugin reads: the release's own counts, and its breaking and new Figma items.
  const e = index.releases.find((x) => x.version === v);
  if (e) {
    if (e.from !== rel.from || e.date !== rel.date || e.md !== `${v}.md` || e.json !== `${v}.json`) fail('INDEX', `index.json's entry for ${v} does not match ${v}.json`);
    for (const c of ['breaking', 'new', 'fix']) if (e.counts?.[c] !== counts[c]) fail('INDEX', `index.json counts ${e.counts?.[c]} ${c} for ${v}; its items hold ${counts[c]}`);
    const hl = rel.items.filter((i) => i.area === 'figma' && i.class !== 'fix').map((i) => `${i.class}|${i.component}|${i.text}`);
    const got = (e.highlights ?? []).map((x) => `${x.class}|${x.component}|${x.text}`);
    if (JSON.stringify([...hl].sort()) !== JSON.stringify([...got].sort())) fail('INDEX', `index.json's highlights for ${v} are not its breaking and new Figma items (${got.length} listed, ${hl.length} owed)`);
    // #2858: the Figma and token items, every class, in the release's order. The plugin bundles these for the About frame,
    // the publish description and each set's last change, so a dropped fix is a set that reads unchanged.
    const owed = rel.items.filter((i) => i.area !== 'code').map((i) => `${i.class}|${i.area}|${i.kind}|${i.component ?? ''}|${i.text}`);
    const listed = (e.items ?? []).map((x) => `${x.class}|${x.area}|${x.kind}|${x.component ?? ''}|${x.text}`);
    if (JSON.stringify(owed) !== JSON.stringify(listed)) fail('INDEX', `index.json's items for ${v} are not its Figma and token items, in order (${listed.length} listed, ${owed.length} owed)`);
  }
  report.push(`  ${v}: ${expected.length} change(s) in ${base.slice(0, 8)}..${at === null ? 'the working tree' : at.slice(0, 8)} — ${counts.breaking} breaking, ${counts.new} new, ${counts.fix} fix; ${rel.notes.length} change note(s)`);
}

console.log(`release notes (#2650): ${onDisk.length} release(s) in ${DIR}/, checked against git from ${FLOOR}`);
console.log(carried
  ? `  folds read from ${carried.mainRef} at ${carried.point.slice(0, 8)}, the main HEAD carries — the base is ${prBase}, and only main folds (#3863)`
  : '  folds read from HEAD\'s own history');
for (const l of report) console.log(l);
if (fails.length) {
  console.error(`\n❌ lint-release-notes — ${fails.length} problem(s):`);
  for (const f of fails) console.error(`  ${f}`);
  console.error('\n  The notes are generated: rewrite them with `npx tsx packages/engine/release-notes.ts --version <v>` for a folded');
  console.error('  version, or `--refresh` in a fold PR, rather than by hand. A change the notes miss is a change the reader is not told about.');
  process.exit(1);
}
console.log('  ✓ every release lists exactly the changes git shows, classified by the rule');
