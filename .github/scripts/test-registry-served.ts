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
 * Mutations, each failing here by name (measured): `res.status !== 200` made `>= 500` → `judge/404 is missing`,
 * `served/a dropped item fails by name`; the byte comparison disabled → `judge/stale bytes`, `judge/re-serialized bytes
 * are stale …`, `served/a stale item fails by name`; the JSON.parse line removed → `judge/invalid JSON`, `served/invalid
 * JSON fails by name`; the content-type check disabled → `judge/HTML with a 200 is not an item`; `${served}:` made
 * `HEAD:` in `expectedItems` → `git/expected bytes are the served commit's, not the tip's` and two more `git/…`; the
 * empty-list failure disabled → `served/an empty list fails`.
 */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
