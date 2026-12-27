/**
 * THE BUNDLE SIZE CHECK (#4233; owner decision 2026-12-26 on #5041). Two rules over each shipped file:
 *
 *   · OVER ITS NUMBER in `size-budget.json`: a warning, in this run, on the pull request and in the job's summary. It
 *     never fails the PR.
 *   · MORE THAN 50,000 BYTES ADDED BY THIS PR ITSELF, against main built again: a failure, by name, unless the owner
 *     approved that jump (`jump`, below).
 *
 *   npx tsx apps/plugin/test-size-budget.ts
 *
 * WHAT IT MEASURES. Each shipped artifact, from its real build, run here so the reading can never be a file left by an
 * earlier build: `apps/studio/build-site.mjs` (what Vercel deploys), `apps/plugin/build.mjs --release` and `--release
 * --offline` (what is published to Figma; run with `CI=1` so a working tree with changes builds), and the chrome
 * stylesheet from `buildChromeCss()`. This tree's files are deleted before their builds and main's are built in a new
 * folder (`base-tree.ts`), so a build that fails is a missing file, never an old one or 0 bytes. Raw bytes for the
 * plugin, because Figma reads the files uncompressed; gzip -9 for the web page, because that is what crosses the network.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The files are typed here, in `PROMISED`, not read from the budget
 * file: an entry deleted from it fails as unrepresented. 50,000 is typed here. The two sides of the growth are two
 * builds of two commits, each by its own tree's build script. Main not found, or main not built, is `cannot run`, a
 * failure. A file main doesn't promise yet counts from 0. The comparison proves it can fail first.
 *
 * THE WAY PAST 50,000 BYTES. The owner says yes in a comment, and the PR adds `"jump": { "bytes", "decision" }` to the
 * file's entry: the most it may add, and the comment's link. It's a line in the PR's diff, so the review reads it and opens
 * the link. It works once: a link main's `size-budget.json` already holds is spent. This check can hold the shape, the
 * bytes and the once; whether the comment says yes is the review's to read.
 *
 * Mutation this fails by name: a 60 KB string constant exported from a module the panel renders →
 * `plugin-release-ui: apps/plugin/release/ui.html adds no more than 50,000 B by itself` (and the offline row).
 */
import { appendFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { CannotRun, gitIn, mainCommit, run, treeAt } from './base-tree';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');

type Measure = 'raw' | 'gzip';
interface Jump { bytes: number; decision: string }
interface Entry { id: string; file: string | null; measure: Measure; warnAt: number; why: string; jump?: Jump }

/** What the check promises to hold, typed here (not read from the file under check). */
const PROMISED: Record<string, { file: string | null; measure: Measure }> = {
  'studio-site-main': { file: 'apps/studio/public/dist/main.js', measure: 'gzip' },
  'plugin-release-main': { file: 'apps/plugin/release/main.js', measure: 'raw' },
  'plugin-release-ui': { file: 'apps/plugin/release/ui.html', measure: 'raw' },
  'plugin-offline-ui': { file: 'apps/plugin/release-offline/ui.html', measure: 'raw' },
  'chrome-css': { file: null, measure: 'raw' },
};
/** The most one PR may add to one file by itself (owner decision 2026-12-26, #5041). */
const MOST_ADDED = 50_000;
const DECISION = /^https:\/\/github\.com\/prism-ds\/prism3\/(issues|pull)\/\d+#issuecomment-\d+$/;

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};
const n = (v: number): string => v.toLocaleString('en-US');

const measure = (bytes: Buffer, m: Measure): number => (m === 'gzip' ? gzipSync(bytes, { level: 9 }).length : bytes.length);
/** The warning for one reading, or null at or under its number. */
const warning = (file: string, size: number, warnAt: number): string | null =>
  size <= warnAt ? null : `${file} is ${n(size)} B, ${n(size - warnAt)} B over its ${n(warnAt)} B number`;
/** Why this PR may not add what it adds, or null when it may. `spent` holds the decision links main already has. */
const refusal = (added: number, jump: Jump | undefined, spent: string[]): string | null => {
  if (added <= MOST_ADDED) return null;
  const over = `it adds ${n(added)} B, over the ${n(MOST_ADDED)} B one PR may add`;
  if (!jump) return `${over}. Make it smaller, or ask the owner and record the yes as this file's \`jump\` in apps/plugin/size-budget.json`;
  if (!Number.isInteger(jump.bytes) || !DECISION.test(jump.decision ?? '')) return `${over}, and its \`jump\` isn't { bytes, decision: a link to the owner's comment in this repo }`;
  if (spent.includes(jump.decision)) return `${over}, and its \`jump\` was already used: main holds the same decision link`;
  return added <= jump.bytes ? null : `${over}, and more than the ${n(jump.bytes)} B its \`jump\` allows`;
};

// 1. Each rule can fail, and the gzip measure is a real one.
const link = 'https://github.com/prism-ds/prism3/issues/1#issuecomment-1';
ok(warning('canary', 1001, 1000)?.startsWith('canary is 1,001 B, 1 B over') === true && warning('canary', 1000, 1000) === null,
  'self-check: a file one byte over its number is warned about, and one at it is not');
ok(refusal(50_001, undefined, []) !== null && refusal(50_000, undefined, []) === null && refusal(-90_000, undefined, []) === null,
  'self-check: adding 50,001 B fails, and adding 50,000 B or removing any passes');
ok(refusal(60_000, { bytes: 60_000, decision: link }, []) === null && refusal(60_001, { bytes: 60_000, decision: link }, []) !== null
  && refusal(60_000, { bytes: 60_000, decision: link }, [link]) !== null && refusal(60_000, { bytes: 60_000, decision: 'the owner said yes' }, []) !== null,
  'self-check: a jump lets its own bytes through, and one that is too small, already used or without a comment link does not');
{
  const text = Buffer.from('a'.repeat(10_000));
  ok(measure(text, 'raw') === 10_000 && measure(text, 'gzip') < 200, 'self-check: raw counts bytes, and gzip compresses');
}

// 2. The budget file holds exactly the promised artifacts, each with a usable number.
const readBudget = (tree: string): Entry[] => (JSON.parse(readFileSync(join(tree, 'apps/plugin/size-budget.json'), 'utf8')) as { artifacts: Entry[] }).artifacts;
const budget = readBudget(REPO);
const byId = new Map(budget.map((a) => [a.id, a]));
for (const [id, want] of Object.entries(PROMISED)) {
  const e = byId.get(id);
  ok(!!e && e.file === want.file && e.measure === want.measure && Number.isInteger(e.warnAt) && e.warnAt > 0,
    `${id}: size-budget.json gives it a number, measured ${want.measure}${want.file ? ` on ${want.file}` : ''}`, JSON.stringify(e));
}
const extra = budget.map((a) => a.id).filter((id) => !(id in PROMISED));
ok(extra.length === 0, 'size-budget.json lists no artifact this check does not measure', extra.join(', '));

// 3. The real builds: this tree's here, main's in a folder of its own, side by side.
const CHROME_CSS = `import { buildChromeCss } from './apps/studio/chrome/esbuild-plugin.mjs';
const { css, errors } = buildChromeCss(); if (css === null) { console.error(errors.join('; ')); process.exit(1); } process.stdout.write(css);`;
const BUILDS: Array<[string, string[], NodeJS.ProcessEnv]> = [
  ['apps/studio/build-site.mjs', [], { VERCEL_GIT_COMMIT_SHA: '' }],
  ['apps/plugin/build.mjs', ['--release'], { CI: '1' }],
  ['apps/plugin/build.mjs', ['--release', '--offline'], { CI: '1' }],
];
/** Build everything in `tree`: the chrome stylesheet, and what went wrong with each step that failed. */
const buildAll = async (tree: string): Promise<{ css: Buffer | null; problems: string[] }> => {
  const problems: string[] = [];
  for (const [script, args, env] of BUILDS) {
    const r = await run(process.execPath, [join(tree, script), ...args], dirname(join(tree, script)), env);
    if (r.code !== 0) problems.push(`${script} ${args.join(' ')}`.trimEnd() + ` exits ${r.code}: ${(r.err || r.out).slice(-800)}`);
  }
  const css = await run(process.execPath, ['--input-type=module', '-e', CHROME_CSS], tree);
  if (css.code !== 0) problems.push(`buildChromeCss() returns no stylesheet: ${css.err.slice(-800)}`);
  return { css: css.code === 0 ? Buffer.from(css.out, 'utf8') : null, problems };
};
for (const want of Object.values(PROMISED)) if (want.file) rmSync(join(REPO, want.file), { force: true });

/** Main's size for each file (0 for one main doesn't promise yet), and the decision links it already holds. */
const mainSizes = async (): Promise<{ label: string; size: Map<string, number>; spent: string[] }> => {
  const { sha, label } = mainCommit(gitIn(REPO));
  const tree = await treeAt(REPO, sha);
  const { css, problems } = await buildAll(tree);
  if (problems.length) throw new CannotRun(`cannot run: main at ${sha.slice(0, 8)} doesn't build: ${problems.join('\n')}`);
  let entries: Entry[];
  try { entries = readBudget(tree); } catch (e) { throw new CannotRun(`cannot run: main at ${sha.slice(0, 8)} has no size-budget.json this check can read: ${(e as Error).message}`); }
  const size = new Map<string, number>();
  for (const [id, want] of Object.entries(PROMISED)) {
    const was = entries.find((e) => e.id === id);
    if (was && was.file && !existsSync(join(tree, was.file))) throw new CannotRun(`cannot run: main at ${sha.slice(0, 8)} wrote no ${was.file}, so there is no size to compare ${id} with`);
    size.set(id, !was ? 0 : measure(was.file ? readFileSync(join(tree, was.file)) : css!, want.measure));
  }
  return { label: `${sha.slice(0, 8)} (${label})`, size, spent: entries.flatMap((e) => (e.jump ? [e.jump.decision] : [])) };
};

const [here, main] = await Promise.all([
  buildAll(REPO),
  mainSizes().catch((e: unknown) => { if (e instanceof CannotRun) return e; throw e; }),
]);
ok(here.problems.length === 0, 'every build of this tree exits 0', here.problems.join('\n'));
ok(!(main instanceof CannotRun), 'main was built, to compare this PR with', main instanceof CannotRun ? main.message : '');

// 4. Each artifact, as it was just built: against main, then against its number.
const rows: string[] = [];
const warnings: string[] = [];
for (const [id, want] of Object.entries(PROMISED)) {
  const e = byId.get(id);
  const name = want.file ?? 'the chrome CSS';
  const bytes = !want.file ? here.css : existsSync(join(REPO, want.file)) ? readFileSync(join(REPO, want.file)) : null;
  ok(bytes !== null, `${id}: ${name} was written by its build`);
  if (!bytes || !e) continue;   // failed above, by name
  const size = measure(bytes, want.measure);
  const was = main instanceof CannotRun ? null : main.size.get(id)!;
  if (was !== null) {
    const why = refusal(size - was, e.jump, (main as { spent: string[] }).spent);
    ok(why === null, `${id}: ${name} adds no more than ${n(MOST_ADDED)} B by itself${why === null && size - was > MOST_ADDED ? `, or the owner approved it (${e.jump!.decision})` : ''}`, why ?? '');
  }
  const over = warning(name, size, e.warnAt);
  if (over) warnings.push(over);
  const change = was === null ? 'unknown' : `${size >= was ? '+' : '−'}${n(Math.abs(size - was))}`;
  rows.push([id, want.measure, n(size), change, n(e.warnAt), over ? '⚠ over' : ''].join(' | '));
}

const cells = ['file | measure | bytes | this PR | warns at | ', ...rows].map((r) => r.split(' | '));
const wide = cells[0]!.map((_, i) => Math.max(...cells.map((r) => (r[i] ?? '').length)));
console.log(`\n  compared with ${main instanceof CannotRun ? 'nothing: main could not be built' : `main at ${main.label}`}\n`);
for (const r of cells) console.log(`    ${r.map((c, i) => (i > 1 && i < 5 ? c.padStart(wide[i]!) : c.padEnd(wide[i]!))).join('  ')}`.trimEnd());
const NOTE = 'This is a warning and does not block the PR (owner decision, 2026-12-26, #5041).';
if (warnings.length) console.log(`\n  ⚠ ${warnings.length} over ${warnings.length === 1 ? 'its number' : 'their numbers'}. ${NOTE}`);
for (const w of warnings) {
  console.log(`    ⚠ ${w}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::warning file=apps/plugin/size-budget.json,title=A shipped file is over its size number::${w}. ${NOTE}`);
}
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Shipped file sizes\n\n| ${cells[0]!.join(' | ')} |\n|---|---|---:|---:|---:|---|\n${rows.map((r) => `| ${r} |`).join('\n')}\n\n${warnings.length ? NOTE : ''}\n`);

console.log(failed ? `\n${failed} of ${executed} failed` : `\nsize budget: ${executed}/${executed} pass`);
process.exit(failed ? 1 : 0);
