/**
 * #4660 — the test for `registry-served.mjs`, the daily check that production serves every hosted shadcn registry item.
 *
 *   npx tsx .github/scripts/test-registry-served.ts
 *
 * The monitor reads production and so runs only on its schedule (`.github/workflows/deploy-freshness.yml`), never in
 * CI. This runs in CI with no network: a local HTTP server on 127.0.0.1 stands in for production, and a throwaway git
 * repository in $TMPDIR stands in for the history, so "the bytes the served commit holds" is read by real git.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is the checker. The cases type their own items and
 * their own server answers; the one tie to the repo, `hosted/…`, compares the checker's default list with the
 * committed `out/shadcn/` files read here with `readFileSync`, not with the checker's own git read.
 *
 * Cases, by name:
 *   judge/…    each failure reason by literal case: missing (404), wrong content type, invalid JSON, stale bytes.
 *   served/…   the whole loop against the local server: all good; one item dropped from the served set; one stale;
 *              one invalid JSON; an empty list. Each failure names the item.
 *   git/…      the expected bytes are the served commit's, not the tip's; a brand newer than the served commit is a
 *              notice, not a failure.
 *   hosted/…   the default list is the build's, and each item it names is committed.
 *   main/…     the script itself, spawned with bare node as the workflow runs it (SITE_URL = the local server, cwd = a
 *              throwaway repository), judged by its exit code and its `::error::` line: all served exits 0; a dropped
 *              item, `/build.json` answering 404 or not answering, SITE_URL unset, a marker naming no full SHA, and a
 *              served commit outside the history each exit 1, naming the item or the condition. The exit code is what
 *              turns the Actions step red: an `::error::` annotation alone does not.
 *   entry/…    (#4583) the same script spawned through a symlink to this directory, made in $TMPDIR: it runs and prints
 *              its own lines, one `is served as` line per hosted item (exit 0), and an `::error::` naming a dropped item
 *              (exit 1). Its old entry guard compared the typed `argv[1]` with the real loaded path, so through a
 *              symlink it skipped `main()` and exited 0 having printed nothing.
 * Mutations, each failing here by name (measured): `res.status !== 200` made `>= 500` → `judge/404 is missing`,
 * `served/a dropped item fails by name`; the byte comparison disabled → `judge/stale bytes`, `judge/re-serialized bytes
 * are stale …`, `served/a stale item fails by name`; the JSON.parse line removed → `judge/invalid JSON`, `served/invalid
 * JSON fails by name`; the content-type check disabled → `judge/HTML with a 200 is not an item`; `${served}:` made
 * `HEAD:` in `expectedItems` → `git/expected bytes are the served commit's, not the tip's` and two more `git/…`; the
 * empty-list failure disabled → `served/an empty list fails`; `if (failures.length) process.exit(1);` removed from
 * `main()` → `main/a dropped item exits 1, naming it`; the entry guard put back to `process.argv[1] ===
 * fileURLToPath(import.meta.url)` → `entry/through a symlink, all served prints a line per item and exits 0` and
 * `entry/through a symlink, a dropped item exits 1, naming it`.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-expect-error — a plain .mjs module with no type declarations; the workflow runs it with bare node.
import { checkServed, expectedItems, judge } from './registry-served.mjs';

let failed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  if (cond) console.log(`  ✓ ${label}`);
  else { failed += 1; console.log(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

const SERVED = 'a'.repeat(40);
const item = (brand: string, body: string) => ({ brand, path: `r/${brand}.json`, source: `packages/engine/out/shadcn/${brand}.registry-item.json`, want: Buffer.from(body) });
const GOOD = '{"name":"one"}\n';
const JSON_T = 'application/json; charset=utf-8';

console.log('\njudge');
ok(judge({ res: { status: 200, contentType: JSON_T, body: Buffer.from(GOOD) }, want: Buffer.from(GOOD) }) === null, 'judge/served as committed passes');
ok(/missing: production answered 404/.test(judge({ res: { status: 404, contentType: 'text/plain', body: Buffer.from('nope') }, want: Buffer.from(GOOD) }) ?? ''), 'judge/404 is missing');
ok(/not application\/json/.test(judge({ res: { status: 200, contentType: 'text/html; charset=utf-8', body: Buffer.from('<!doctype html>') }, want: Buffer.from(GOOD) }) ?? ''), 'judge/HTML with a 200 is not an item');
ok(judge({ res: { status: 200, contentType: JSON_T, body: Buffer.from('{"name":') }, want: Buffer.from(GOOD) }) === 'is not JSON', 'judge/invalid JSON');
ok(/is stale/.test(judge({ res: { status: 200, contentType: JSON_T, body: Buffer.from('{"name":"old"}\n') }, want: Buffer.from(GOOD) }) ?? ''), 'judge/stale bytes');
ok(/is stale/.test(judge({ res: { status: 200, contentType: JSON_T, body: Buffer.from(JSON.stringify(JSON.parse(GOOD))) }, want: Buffer.from(GOOD) }) ?? ''), 'judge/re-serialized bytes are stale (byte for byte, not by value)');
ok(/did not answer/.test(judge({ res: { error: 'ECONNREFUSED' }, want: Buffer.from(GOOD) }) ?? ''), 'judge/no answer');

// The stand-in production: path → { status, type, body }.
let routes: Record<string, { status: number; type: string; body: string }> = {};
const server = createServer((req, res) => {
  const r = routes[req.url ?? ''];
  if (!r) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return; }
  res.writeHead(r.status, { 'content-type': r.type }); res.end(r.body);
});
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
const site = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
const items = [item('aurora', '{"name":"aurora"}\n'), item('harbor', '{"name":"harbor"}\n'), item('prism3', '{"name":"prism3"}\n')];
const serveAll = () => Object.fromEntries(items.map((i) => [`/${i.path}`, { status: 200, type: JSON_T, body: i.want.toString() }]));
type Result = { failures: string[]; notices: string[]; passes: string[] };

try {
  console.log('\nserved');
  routes = serveAll();
  let r: Result = await checkServed({ site, served: SERVED, items });
  ok(r.failures.length === 0 && r.passes.length === 3, 'served/all good', r.failures.join(' | '));

  routes = serveAll(); delete routes['/r/harbor.json'];
  r = await checkServed({ site, served: SERVED, items });
  ok(r.failures.length === 1 && r.failures[0].startsWith('/r/harbor.json is missing: production answered 404'), 'served/a dropped item fails by name', r.failures.join(' | '));

  routes = serveAll(); routes['/r/aurora.json'].body = '{"name":"aurora","old":true}\n';
  r = await checkServed({ site, served: SERVED, items });
  ok(r.failures.length === 1 && r.failures[0].startsWith('/r/aurora.json is stale'), 'served/a stale item fails by name', r.failures.join(' | '));

  routes = serveAll(); routes['/r/prism3.json'].body = '{"name":"pri';
  r = await checkServed({ site, served: SERVED, items });
  ok(r.failures.length === 1 && r.failures[0].startsWith('/r/prism3.json is not JSON'), 'served/invalid JSON fails by name', r.failures.join(' | '));

  routes = serveAll();
  r = await checkServed({ site, served: SERVED, items: [] });
  ok(r.failures.length === 1 && /nothing to check/.test(r.failures[0]), 'served/an empty list fails', r.failures.join(' | '));

  console.log('\ngit');
  const repo = mkdtempSync(join(tmpdir(), 'p3-registry-served-test-'));
  const g = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' }).trim();
  const put = (brand: string, body: string) => {
    const p = join(repo, `packages/engine/out/shadcn/${brand}.registry-item.json`);
    mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, body);
  };
  try {
    g('init', '-q', '-b', 'main');
    put('aurora', '{"v":1}\n');
    g('add', '-A'); g('commit', '-q', '-m', 'served');
    const served = g('rev-parse', 'HEAD');
    put('aurora', '{"v":2}\n'); put('harbor', '{"v":1}\n');
    g('add', '-A'); g('commit', '-q', '-m', 'later');
    const exp = expectedItems(repo, served, ['aurora', 'harbor']) as { brand: string; path: string; want?: Buffer }[];
    ok(exp[0]?.want?.toString() === '{"v":1}\n', 'git/expected bytes are the served commit\'s, not the tip\'s', `got ${JSON.stringify(exp[0]?.want?.toString())}`);
    ok(exp[0]?.path === 'r/aurora.json', 'git/the served path is r/<brand>.json');
    ok(exp[1]?.want === undefined, 'git/a brand the served commit lacks has no expected bytes');
    routes = { '/r/aurora.json': { status: 200, type: JSON_T, body: '{"v":1}\n' } };
    r = await checkServed({ site, served, items: exp });
    ok(r.failures.length === 0 && r.notices.length === 1 && r.notices[0].startsWith('/r/harbor.json is not checked'), 'git/a brand newer than the served commit is a notice, not a failure', `${r.failures.join(' | ')} / ${r.notices.join(' | ')}`);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }

  console.log('\nmain');
  // The build's list, read as text (not through the checker's import): the spawned run checks every hosted brand.
  const hostedText = /export const HOSTED = (\[[^\]]*\])/.exec(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../apps/studio/registry-hosted.mjs'), 'utf8'))?.[1] ?? '[]';
  const hostedBrands: string[] = JSON.parse(hostedText.replace(/'/g, '"'));
  const script = join(dirname(fileURLToPath(import.meta.url)), 'registry-served.mjs');
  const mainRepo = mkdtempSync(join(tmpdir(), 'p3-registry-served-main-'));
  const gm = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: mainRepo, encoding: 'utf8' }).trim();
  // Async, not spawnSync: the stand-in production is served from this process's event loop.
  const run = (siteUrl: string | undefined, path = script) => new Promise<{ code: number | null; out: string }>((done) => {
    const env = { ...process.env };
    if (siteUrl === undefined) delete env.SITE_URL; else env.SITE_URL = siteUrl;
    const child = spawn(process.execPath, [path], { cwd: mainRepo, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => done({ code, out }));
  });
  try {
    gm('init', '-q', '-b', 'main');
    for (const b of hostedBrands) {
      const p = join(mainRepo, `packages/engine/out/shadcn/${b}.registry-item.json`);
      mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, `{"name":"${b}"}\n`);
    }
    gm('add', '-A'); gm('commit', '-q', '-m', 'served');
    const commit = gm('rev-parse', 'HEAD');
    const serveRepo = (): typeof routes => ({
      '/build.json': { status: 200, type: JSON_T, body: JSON.stringify({ commit }) },
      ...Object.fromEntries(hostedBrands.map((b) => [`/r/${b}.json`, { status: 200, type: JSON_T, body: `{"name":"${b}"}\n` }])),
    });
    const errorLine = (out: string, re: RegExp) => out.split('\n').some((l) => l.startsWith('::error::') && re.test(l));
    const dropped = hostedBrands[1] ?? hostedBrands[0];

    ok(hostedBrands.length > 0, 'main/the spawned run has hosted brands to check', hostedText);

    routes = serveRepo();
    let m = await run(site);
    ok(m.code === 0 && !m.out.includes('::error::'), 'main/all served exits 0', `exit ${m.code}: ${m.out}`);

    routes = serveRepo(); delete routes[`/r/${dropped}.json`];
    m = await run(site);
    ok(m.code === 1 && errorLine(m.out, new RegExp(`^::error::/r/${dropped}\\.json is missing: production answered 404`)), 'main/a dropped item exits 1, naming it', `exit ${m.code}: ${m.out}`);

    routes = serveRepo(); delete routes['/build.json'];
    m = await run(site);
    ok(m.code === 1 && errorLine(m.out, /\/build\.json answered 404/), 'main/build.json answering 404 exits 1', `exit ${m.code}: ${m.out}`);

    const dead = createServer();
    await new Promise<void>((done) => dead.listen(0, '127.0.0.1', done));
    const deadSite = `http://127.0.0.1:${(dead.address() as AddressInfo).port}/`;
    await new Promise<void>((done) => dead.close(() => done()));
    m = await run(deadSite);
    ok(m.code === 1 && errorLine(m.out, /\/build\.json did not answer/), 'main/build.json not answering exits 1', `exit ${m.code}: ${m.out}`);

    m = await run(undefined);
    ok(m.code === 1 && errorLine(m.out, /SITE_URL is not set/), 'main/SITE_URL unset exits 1', `exit ${m.code}: ${m.out}`);

    routes = serveRepo(); routes['/build.json'].body = JSON.stringify({ commit: commit.slice(0, 9) });
    m = await run(site);
    ok(m.code === 1 && errorLine(m.out, /names no full commit SHA/), 'main/a marker naming no full SHA exits 1', `exit ${m.code}: ${m.out}`);

    routes = serveRepo(); routes['/build.json'].body = JSON.stringify({ commit: SERVED });
    m = await run(site);
    ok(m.code === 1 && errorLine(m.out, new RegExp(`Production serves ${SERVED.slice(0, 9)}, which this repository's history does not hold`)), 'main/a served commit outside the history exits 1', `exit ${m.code}: ${m.out}`);

    // #4583 — the script run through a symlinked path, the link made in this test's own temp folder so Linux reproduces
    // what macOS's /var → /private/var does to every temp path. The expected lines are typed here (docs/34).
    console.log('\nentry');
    const links = mkdtempSync(join(tmpdir(), 'p3-registry-served-entry-'));
    try {
      symlinkSync(dirname(script), join(links, 'scripts'), 'dir');
      const viaLink = join(links, 'scripts', 'registry-served.mjs');
      // Without this the arm proves nothing: the path node is started with must not already be the real one.
      ok(viaLink !== realpathSync(viaLink), 'entry/the spawned path goes through a symlink', `${viaLink} is its own real path`);
      routes = serveRepo();
      m = await run(site, viaLink);
      const want = hostedBrands.map((b) => `/r/${b}.json is served as packages/engine/out/shadcn/${b}.registry-item.json at ${commit.slice(0, 9)}.`);
      ok(m.code === 0 && want.length > 0 && m.out.trim() === want.join('\n'),
        'entry/through a symlink, all served prints a line per item and exits 0', `exit ${m.code}: ${JSON.stringify(m.out)}; want ${JSON.stringify(want)}`);
      routes = serveRepo(); delete routes[`/r/${dropped}.json`];
      m = await run(site, viaLink);
      ok(m.code === 1 && errorLine(m.out, new RegExp(`^::error::/r/${dropped}\\.json is missing: production answered 404`)),
        'entry/through a symlink, a dropped item exits 1, naming it', `exit ${m.code}: ${JSON.stringify(m.out)}`);
    } finally {
      rmSync(links, { recursive: true, force: true });
    }
  } finally {
    rmSync(mainRepo, { recursive: true, force: true });
  }

  console.log('\nhosted');
  const here = dirname(fileURLToPath(import.meta.url));
  const root = resolve(here, '../..');
  const def = expectedItems(root, 'HEAD') as { brand: string; want?: Buffer; source: string }[];
  // The build's list, read as text so this does not share the checker's import.
  const built = /export const HOSTED = (\[[^\]]*\])/.exec(readFileSync(join(root, 'apps/studio/registry-hosted.mjs'), 'utf8'))?.[1];
  ok(!!built && JSON.stringify(def.map((d) => d.brand)) === JSON.stringify(JSON.parse(built.replace(/'/g, '"'))), 'hosted/the default list is the build\'s HOSTED', `checker [${def.map((d) => d.brand)}], build ${built}`);
  ok(def.length > 0 && def.every((d) => !!d.want && d.want.equals(readFileSync(join(root, d.source)))), 'hosted/each hosted item is committed, and read byte for byte');
} finally {
  server.close();
}

console.log(failed ? `\n${failed} case(s) failed` : '\nall cases hold');
process.exit(failed ? 1 : 0);
