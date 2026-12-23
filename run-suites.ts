/**
 * run-suites.ts — runs an app's unit-test chain and holds each suite to an AUTHORED assertion floor
 * (#1066 M23, docs/34 shape 9: a printed count nothing asserts).
 *
 *   npx tsx ../../run-suites.ts            (cwd = the app; `npm run -w @prism3/<app> test` does this)
 *   npx tsx ../../run-suites.ts --self-test
 *
 * WHY THIS EXISTS. Each suite ends by printing how many assertions it executed, and nothing read the
 * number. Neutering a suite's `ok()` (an early return) left `✅ ALL PASS — 0 assertions executed` at
 * exit 0, and the `&&` chain in `package.json` — which trusts exit codes, by design — reported the
 * studio-test row PASS. The engine suites got floors in #659; the app suites never did. This runner is
 * the app half.
 *
 * THE TABLE is the app's `suites.json`. Its suites are listed there, or one file each in `suites/` beside it (#6148):
 * `suites/test-x.json` holds `{ "floor": 50, "shard": 2 }` for `test-x.ts`, so two PRs that each add a test, or raise a
 * floor, edit no shared line. Those run in name order.
 *
 * WHAT IT ASSERTS, per suite in the table:
 *   1. it exits 0;
 *   2. its LAST stdout line reports an executed-assertion count (a suite that prints none fails by
 *      name — a count it does not print is a count nothing can hold);
 *   3. that count is at or above the floor written beside its name.
 * And over the app directory:
 *   4. every `test-*.ts` file is REPRESENTED — listed as a suite, or listed under `elsewhere` with the
 *      place it runs instead — and every listed file exists. A suite dropped from the chain used to
 *      vanish silently; now it fails by name.
 *
 * SHARDS (#3039). A table may carry `shards: N` and, on each suite, `shard: 1..N`. With `SUITE_SHARD=k` in the
 * environment (an env value, not an argument, so the command is the one `verify.ts` runs whole, as `CHROME_SHARD` is for
 * the chrome suite) only shard k's suites run; without it every suite runs, in order, as before. Check 4 and the
 * shard check below run in EVERY shard over the whole directory, so a test file in no shard (no `shard` on its row, or a
 * `shard` beyond `shards`) fails every shard job by name, read from the directory and never from the shard map. A file
 * in two shards is not expressible (one `shard` per row; a row listed twice fails check 4). That `ci.yml` runs
 * exactly the shards 1..N is `lint-doc-gates.ts` arm 12's check, read from `ci.yml`.
 *
 * THE PARSER PROVES ITSELF FIRST (#4197). Every run starts with the self-test below, and a failure stops the run
 * before any suite: a `countOf` that read every count as 99999 certified a collapsed suite, and the self-test that
 * would have caught it ran only behind `--self-test`, which nothing passed. `lint-test-arms.ts` gates its scan the
 * same way.
 *
 * INDEPENDENCE (docs/34). The floor is a number a person wrote, in the table; the count is what the
 * suite measured at run time. Neither is derived from the other, and `--accept`-style regeneration is
 * deliberately absent: a gate allowed to rewrite what it reads has no memory (CLAUDE.md principle 5).
 * A floor moves only by hand, in the PR whose diff explains why the suite shrank.
 *
 * ITS LIMIT, stated because a misread scope is worse than none: a floor catches a COLLAPSE and a
 * shrink, never a swap — deleting one arm while adding another of equal size passes. It also trusts the
 * suite's own counter to be incremented where assertions happen; the mutation it was built for (#1066's
 * neutered `ok()`) is exactly that counter going to zero. Which NAMED arm still runs is #1834's
 * question, not this one's.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface SuiteTable {
  /** In run order. `floor` is the minimum executed-assertion count the suite must report. */
  readonly suites: ReadonlyArray<{ readonly file: string; readonly floor: number; readonly shard?: number }>;
  /** #3039: how many shards the suites are split into, each suite naming its own. Absent: one unsharded chain. */
  readonly shards?: number;
  /** `test-*.ts` files in the directory that run somewhere else, each with where. */
  readonly elsewhere: Readonly<Record<string, string>>;
}

/** The executed count a suite's summary line reports, or null when it reports none.
 *  Read from the LAST non-empty stdout line only, so an assertion label such as "3 of 29 reached"
 *  earlier in the output can never be mistaken for the total. */
export const countOf = (stdout: string): number | null => {
  const last = stdout.split('\n').map((l) => l.trim()).filter(Boolean).at(-1) ?? '';
  const m = /(\d+) assertions? executed/.exec(last) ?? /(?:^|\D)\d+\/(\d+)\b/.exec(last) ?? /\b\d+ of (\d+)\b/.exec(last);
  return m ? Number(m[1]) : null;
};

const NEW_SUITE = 'its own file in suites/ where the app has one, else a row in suites.json';

/** The suites one file each in `suites/` declares (#6148), in name order: `test-x.json` is `test-x.ts`'s row. */
export const suitesIn = (records: ReadonlyArray<readonly [name: string, text: string]>): SuiteTable['suites'] =>
  records.map(([name, text]) => {
    const { floor, shard } = JSON.parse(text) as { floor: number; shard?: number };
    return { file: name.replace(/\.json$/, '.ts'), floor, shard };
  }).sort((a, b) => (a.file < b.file ? -1 : 1));

/** Representation: every `test-*.ts` in the directory is listed exactly once, and every listed file exists. */
export const tableDefects = (table: SuiteTable, files: readonly string[]): string[] => {
  const out: string[] = [];
  const listed = [...table.suites.map((s) => s.file), ...Object.keys(table.elsewhere)];
  for (const f of files.filter((f) => /^test-.*\.ts$/.test(f))) {
    if (!listed.includes(f)) out.push(`${f}: a test file this table does not list — add it as a suite with a floor (${NEW_SUITE}), or under "elsewhere" with where it runs`);
  }
  const seen = new Set<string>();
  for (const f of listed) {
    if (seen.has(f)) out.push(`${f}: listed twice`);
    seen.add(f);
    if (!files.includes(f)) out.push(`${f}: listed, but no such file`);
  }
  for (const s of table.suites) {
    if (!Number.isInteger(s.floor) || s.floor < 1) out.push(`${s.file}: floor ${s.floor} — a floor below 1 certifies a suite that ran nothing`);
  }
  // #3039: a sharded table puts every suite in exactly one shard 1..N, and no shard is empty (an empty shard job is a
  // job that certifies nothing). An unsharded table carries no `shard` at all, so a stray one cannot read as a split.
  const n = table.shards;
  if (n === undefined) {
    for (const s of table.suites) if (s.shard !== undefined) out.push(`${s.file}: names shard ${s.shard}, but the table has no "shards" count`);
  } else {
    if (!Number.isInteger(n) || n < 2) out.push(`"shards" is ${n} — a split needs at least 2`);
    else {
      const used = new Set<number>();
      for (const s of table.suites) {
        if (!Number.isInteger(s.shard) || (s.shard as number) < 1 || (s.shard as number) > n) out.push(`${s.file}: shard ${s.shard} — a suite belongs to exactly one shard, 1 to ${n}, so this one runs in no CI job`);
        else used.add(s.shard as number);
      }
      for (let k = 1; k <= n; k++) if (!used.has(k)) out.push(`shard ${k} holds no suite`);
    }
  }
  return out;
};

/** One suite's verdict from its exit status and output. */
export const verdictOf = (file: string, floor: number, status: number | null, stdout: string): string | null => {
  if (status !== 0) return `${file}: exited ${status}`;
  const n = countOf(stdout);
  if (n === null) return `${file}: its last line reports no executed-assertion count, so nothing can hold it to its floor of ${floor}`;
  if (n < floor) return `${file}: ${n} assertions executed, below its floor of ${floor} — the suite shrank or collapsed. If deliberate, lower its floor and say why.`;
  return null;
};

const selfTest = (quiet = false): number => {
  let bad = 0;
  const expect = (cond: boolean, label: string): void => { if (!cond) { bad++; console.error(`  ✗ ${label}`); } else if (!quiet) console.log(`  ✓ ${label}`); };
  expect(countOf('x\n\n✅ ALL PASS — 33 assertions executed\n') === 33, 'reads "— N assertions executed"');
  expect(countOf('\n460/460 name cascade assertions passed.\n') === 460, 'reads "P/N … passed"');
  expect(countOf('\n✗ 2 of 41 failed') === 41, 'reads "F of N failed"');
  expect(countOf('  ✓ 3 of 29 reached\nall passed') === null, 'an earlier line\'s "3 of 29" is never the total');
  expect(countOf('') === null, 'no output, no count');
  expect(verdictOf('t.ts', 5, 0, '✅ ALL PASS — 0 assertions executed')?.includes('below its floor') === true, '#1066 M23: "ALL PASS — 0 assertions executed" at exit 0 fails by name');
  expect(verdictOf('t.ts', 5, 0, '✅ ALL PASS — 5 assertions executed') === null, 'a count at the floor passes');
  expect(verdictOf('t.ts', 5, 1, '✅ ALL PASS — 9 assertions executed')?.includes('exited 1') === true, 'a non-zero exit fails whatever it prints');
  expect(verdictOf('t.ts', 5, 0, 'all passed')?.includes('reports no') === true, 'a suite that prints no count fails');
  const t: SuiteTable = { suites: [{ file: 'test-a.ts', floor: 1 }], elsewhere: { 'test-b.ts': 'its own step' } };
  expect(tableDefects(t, ['test-a.ts', 'test-b.ts', 'other.ts']).length === 0, 'a table that lists every test file is clean');
  expect(tableDefects(t, ['test-a.ts', 'test-b.ts', 'test-c.ts'])[0]?.startsWith('test-c.ts: a test file this table does not list') === true, 'an unlisted test file fails by name');
  expect(tableDefects(t, ['test-a.ts'])[0]?.startsWith('test-b.ts: listed, but no such file') === true, 'a listed file that is gone fails by name');
  expect(tableDefects({ suites: [{ file: 'test-a.ts', floor: 0 }], elsewhere: {} }, ['test-a.ts']).length === 1, 'a floor of 0 is refused');
  const sh = (a: number | undefined, b: number | undefined): SuiteTable => ({ shards: 2, suites: [{ file: 'test-a.ts', floor: 1, shard: a }, { file: 'test-b.ts', floor: 1, shard: b }], elsewhere: {} });
  const two = ['test-a.ts', 'test-b.ts'];
  expect(tableDefects(sh(1, 2), two).length === 0, '#3039: a sharded table with every suite in one shard is clean');
  expect(tableDefects(sh(1, undefined), two).some((d) => d.startsWith('test-b.ts: shard undefined')) === true, '#3039: a suite in no shard fails by name');
  expect(tableDefects(sh(1, 3), two).some((d) => d.startsWith('test-b.ts: shard 3')) === true, '#3039: a suite in a shard past the count fails by name');
  expect(tableDefects(sh(1, 1), two).some((d) => d === 'shard 2 holds no suite') === true, '#3039: an empty shard fails by name');
  expect(tableDefects({ suites: [{ file: 'test-a.ts', floor: 1, shard: 1 }], elsewhere: {} }, ['test-a.ts']).some((d) => d.includes('no "shards" count')) === true, '#3039: a shard on an unsharded table is refused');
  const rec = suitesIn([['test-b.json', '{ "floor": 3, "shard": 2 }'], ['test-a.json', '{ "floor": 1, "shard": 1 }']]);
  expect(JSON.stringify(rec) === '[{"file":"test-a.ts","floor":1,"shard":1},{"file":"test-b.ts","floor":3,"shard":2}]', '#6148: each file in suites/ is one suite, in name order');
  expect(tableDefects({ ...sh(1, 2), suites: [...sh(1, 2).suites, ...rec] }, two).some((d) => d === 'test-a.ts: listed twice') === true, '#6148: a suite in both suites.json and suites/ fails by name');
  if (bad) console.error(`\n✗ run-suites self-test: ${bad} failed — the count parser or the table check is broken, so no suite was run`);
  else if (!quiet) console.log('\n✓ run-suites self-test: all passed');
  return bad ? 1 : 0;
};

if (process.argv.includes('--self-test')) process.exit(selfTest());
// #4197: every run proves its parser before it reads a count, so a broken `countOf` cannot certify a collapsed suite.
if (selfTest(true)) process.exit(1);

const dir = process.cwd();
const tablePath = join(dir, 'suites.json');
if (!existsSync(tablePath)) { console.error(`✗ no suites.json in ${dir}`); process.exit(1); }
const written = JSON.parse(readFileSync(tablePath, 'utf8')) as Omit<SuiteTable, 'suites'> & Partial<Pick<SuiteTable, 'suites'>>;
const recordDir = join(dir, 'suites');
const records = existsSync(recordDir) ? readdirSync(recordDir).map((f) => [f, readFileSync(join(recordDir, f), 'utf8')] as const) : [];
const table: SuiteTable = { ...written, suites: [...(written.suites ?? []), ...suitesIn(records)] };
const failures = tableDefects(table, readdirSync(dir));
// "Runs elsewhere" is a claim too: each such file must be named by another script of this package, or
// the `elsewhere` list is just a quieter way to drop a suite.
const scripts = (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }).scripts ?? {};
for (const f of Object.keys(table.elsewhere)) {
  if (!Object.entries(scripts).some(([k, v]) => k !== 'test' && v.includes(f))) failures.push(`${f}: listed as running elsewhere, but no other script in package.json names it`);
}
// #3039: `SUITE_SHARD=k` runs only shard k's suites. The table above was checked whole, so a shard can never narrow it.
const shardEnv = process.env.SUITE_SHARD;
let only: number | null = null;
if (shardEnv !== undefined && shardEnv !== '') {
  only = Number(shardEnv);
  if (table.shards === undefined || !Number.isInteger(only) || only < 1 || only > table.shards) {
    failures.push(`SUITE_SHARD=${shardEnv}: ${table.shards === undefined ? 'this table has no "shards"' : `not a shard from 1 to ${table.shards}`}`);
    only = null;
  }
}
// A shard job with a defective table stops here, before it spends minutes running suites it will then fail.
if (only !== null && failures.length) {
  console.error(`\n✗ ${failures.length} suite defect(s), found before any suite ran:\n${failures.map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
const rows: string[] = [];
const run = only === null ? table.suites : table.suites.filter((s) => s.shard === only);
if (only !== null) console.log(`shard ${only} of ${table.shards}: ${run.length} of ${table.suites.length} suites`);
for (const { file, floor } of run) {
  if (!existsSync(resolve(dir, file))) continue; // already named by tableDefects
  console.log(`\n▶ ${file}`);
  const r = spawnSync('npx', ['tsx', file], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 30 });
  process.stdout.write(r.stdout ?? '');
  process.stderr.write(r.stderr ?? '');
  const v = verdictOf(file, floor, r.status, r.stdout ?? '');
  rows.push(`  ${v ? '✗' : '✓'} ${file.padEnd(34)} ${String(countOf(r.stdout ?? '') ?? '—').padStart(5)} ≥ ${floor}`);
  if (v) failures.push(v);
}
console.log(`\n=== suites (${dir.split('/').at(-1)}): executed vs floor ===\n${rows.join('\n')}`);
if (failures.length) {
  console.error(`\n✗ ${failures.length} suite defect(s):\n${failures.map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`\n✓ ${run.length} suites${only === null ? '' : ` (shard ${only} of ${table.shards})`}, each at or above its floor; every test-*.ts accounted for`);
