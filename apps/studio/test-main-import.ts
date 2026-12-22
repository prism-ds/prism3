/**
 * `main.ts` loads with no page, on both hosts (#5013; the rule is #896's).
 *
 *   npx tsx apps/studio/test-main-import.ts
 *
 * `src/main.ts` defines the pages and runs nothing while it loads; `src/entry.ts` runs them. #4014 broke that on the web
 * host only, by reading `window` at module scope for the leave-page prompt, and no Node suite imported `main.ts`, so
 * nothing failed. This imports it in a fresh process per host, with `PRISM3_HOST` as the only define and no `window` or
 * `document`, then hands the web one a recorder for `window` and drives the prompt's real wiring.
 *
 * INDEPENDENT (docs/34): the expected listener calls are typed below, never read from the guard.
 *
 * Mutations that fail here by name (each after a `wip:` commit):
 *   · the guard made at load again (`let leaving = commit.isFigma ? null : leaveGuard(window)`)
 *     → `#5013 web: main.ts imports with no window or document`;
 *   · `!commit.isFigma` dropped from `syncLeaving` → `#5013 figma: an edit adds no leave prompt`.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MARK = 'RESULT ';
const host = process.argv[2];

if (host) {
  // ── the child: one host, one import ───────────────────────────────────────────────────────────────
  const g = globalThis as Record<string, unknown>;
  const bare = typeof g.window === 'undefined' && typeof g.document === 'undefined';
  g.PRISM3_HOST = host;
  const main = await import('./src/main');
  const store = await import('./src/state/store');
  const { EXAMPLE_BRANDS_JSON } = await import('@prism3/engine');
  const calls: string[] = [];
  g.window = {
    addEventListener: (type: string) => { calls.push(`add ${type}`); },
    removeEventListener: (type: string) => { calls.push(`remove ${type}`); },
  };
  const [id, brand] = Object.entries(EXAMPLE_BRANDS_JSON)[0]!;
  store.initSession(structuredClone(brand) as Parameters<typeof store.initSession>[0], { kind: 'example', id });
  main.syncLeaving();
  const clean = [...calls];
  store.setPath(store.brandState, 'id', 'edited-in-test');
  main.syncLeaving();
  main.syncLeaving();
  console.log(MARK + JSON.stringify({ bare, build: typeof main.build, clean, edited: calls }));
  process.exit(0);
}

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

type Result = { bare: boolean; build: string; clean: string[]; edited: string[] };
const run = (h: string): { r: Result | null; why: string } => {
  const p = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), h], { encoding: 'utf8' });
  const line = p.stdout.split('\n').find((l) => l.startsWith(MARK));
  return { r: line ? JSON.parse(line.slice(MARK.length)) as Result : null, why: p.stderr.split('\n').find((l) => /Error/.test(l)) ?? `exit ${p.status}` };
};

const want: Record<string, string[]> = { web: ['add beforeunload'], figma: [] };
for (const h of ['web', 'figma']) {
  const { r, why } = run(h);
  ok(!!r?.bare && r.build === 'function', `#5013 ${h}: main.ts imports with no window or document (${r ? `bare ${r.bare}, build ${r.build}` : why})`);
  ok(!!r && r.clean.length === 0, `#5013 ${h}: an untouched brand adds no leave prompt (${JSON.stringify(r?.clean)})`);
  ok(!!r && JSON.stringify(r.edited) === JSON.stringify(want[h]),
    `#5013 ${h}: an edit adds ${h === 'web' ? 'one leave prompt' : 'no leave prompt'} (${JSON.stringify(r?.edited)})`);
}

console.log(`\n${failed ? '✗' : '✓'} main.ts import (#5013): ${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
