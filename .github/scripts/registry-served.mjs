#!/usr/bin/env node
/**
 * #4660 — DOES PRODUCTION SERVE EVERY HOSTED SHADCN REGISTRY ITEM? A monitor, not a merge gate.
 *
 *   SITE_URL=https://<site> node .github/scripts/registry-served.mjs
 *
 * Run daily by `.github/workflows/deploy-freshness.yml`, as the step after the freshness check. Exits 0 when every
 * hosted item is served as committed, 1 with one `::error::` line per item that is not (naming it), or when it cannot
 * tell which commit production serves.
 *
 * WHY IT EXISTS. The #4634 outage showed itself as `/r/<brand>.json` answering 404 while the build produced every item
 * correctly. The build side is held by `apps/studio/test-shadcn-registry.ts`; nothing read the items back from the
 * site. `npx shadcn add https://<site>/r/<brand>.json` is a public install address, so this reads each one daily.
 *
 * WHERE THE EXPECTED SET COMES FROM (docs/34). Never from the site. The list is `HOSTED` in
 * `apps/studio/registry-hosted.mjs`, the allow-list the site build copies from, read from this checkout (main). The
 * bytes are the committed regen artifact, `packages/engine/out/shadcn/<brand>.registry-item.json`, read from git AT THE
 * COMMIT PRODUCTION SERVES (`/build.json`, the marker #4634 added, parsed by `deploy-freshness.mjs`'s `parseMarker`).
 * At that commit, not at main's tip: production may lag main by up to a day within the freshness allowance, and an
 * item regenerated on main since then is not stale on a site that has not redeployed yet. Lag is the freshness
 * check's question; this one asks whether the deploy that IS live serves what its own commit holds.
 *
 * WHAT FAILS, PER ITEM, BY NAME: no answer; any status but 200; a content type that is not `application/json` (a 200
 * with the page's HTML is the classic rewrite-fallback failure); a body that is not JSON; a body that is not the
 * committed bytes. A brand on main's list whose item the served commit does not hold yet (a brand added since the last
 * deploy) is not expected of production: it prints a `::notice::` naming it and is not counted. An empty list fails:
 * a check over nothing is not a pass.
 *
 * The per-item verdict is `judge` (pure), the expected set is `expectedItems` (git), the fetch loop is `checkServed`;
 * `test-registry-served.ts` beside this file tests all three with a local server and a throwaway repository.
 */
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MARKER_PATH, parseMarker } from './deploy-freshness.mjs';
import { HOSTED, registryPath, registrySource } from '../../apps/studio/registry-hosted.mjs';

const short = (sha) => sha.slice(0, 9);

/**
 * One item's verdict: `null` when served as committed, else the reason. `res` is `{ status, contentType, body }`
 * (body a Buffer) or `{ error }` when the request did not complete; `want` is the committed bytes.
 */
export const judge = ({ res, want }) => {
  if (res.error) return `did not answer (${res.error})`;
  if (res.status !== 200) return `is missing: production answered ${res.status}`;
  if (!/^application\/json\b/i.test(res.contentType ?? '')) return `is served as ${JSON.stringify(res.contentType ?? null)}, not application/json`;
  try { JSON.parse(res.body.toString('utf8')); } catch { return 'is not JSON'; }
  if (!res.body.equals(want)) return `is stale: production serves ${res.body.length} bytes that are not the committed ${want.length}`;
  return null;
};

/**
 * Every hosted item with the bytes the served commit holds for it. `want` is undefined when that commit holds no such
 * file (the brand is newer than the deploy). `hosted` defaults to the build's own list.
 */
export const expectedItems = (repo, served, hosted = HOSTED) => hosted.map((brand) => {
  const source = registrySource(brand);
  let want;
  try { want = execFileSync('git', ['cat-file', 'blob', `${served}:${source}`], { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { want = undefined; }
  return { brand, path: registryPath(brand), source, want };
});

/** Fetch each expected item from `site` and judge it. Returns `{ failures, notices, passes }`, each a list of lines. */
export const checkServed = async ({ site, served, items, fetchImpl = fetch }) => {
  const failures = [], notices = [], passes = [];
  if (!items.length) failures.push('No hosted registry item is listed, so there is nothing to check (registry-hosted.mjs HOSTED is empty).');
  for (const item of items) {
    const url = new URL(item.path, site).href;
    const where = `${item.source} at ${short(served)}`;
    if (!item.want) { notices.push(`/${item.path} is not checked: ${where} does not exist (a brand newer than the deploy).`); continue; }
    let res;
    try {
      const r = await fetchImpl(url, { headers: { 'cache-control': 'no-cache' } });
      res = { status: r.status, contentType: r.headers.get('content-type'), body: Buffer.from(await r.arrayBuffer()) };
    } catch (e) { res = { error: e.message }; }
    const why = judge({ res, want: item.want });
    if (why) failures.push(`/${item.path} ${why} (${url}; expected ${where}).`);
    else passes.push(`/${item.path} is served as ${where}.`);
  }
  return { failures, notices, passes };
};

const main = async () => {
  const site = process.env.SITE_URL;
  const fail = (msg) => { console.log(`::error::${msg}`); process.exit(1); };
  if (!site) fail('SITE_URL is not set, so there is no production to read.');
  const markerUrl = new URL(MARKER_PATH, site).href;
  let res;
  try { res = await fetch(markerUrl, { headers: { 'cache-control': 'no-cache' } }); } catch (e) { fail(`Cannot tell which commit production serves: ${markerUrl} did not answer (${e.message}).`); }
  if (!res.ok) fail(`Cannot tell which commit production serves: ${markerUrl} answered ${res.status}.`);
  const marker = parseMarker(await res.text());
  if (marker.error) fail(`Cannot tell which commit production serves: ${marker.error}.`);
  const repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  try { execFileSync('git', ['cat-file', '-e', `${marker.commit}^{commit}`], { cwd: repo, stdio: 'ignore' }); } catch { fail(`Production serves ${short(marker.commit)}, which this repository's history does not hold, so there are no committed bytes to compare.`); }
  const { failures, notices, passes } = await checkServed({ site, served: marker.commit, items: expectedItems(repo, marker.commit) });
  for (const p of passes) console.log(p);
  for (const n of notices) console.log(`::notice::${n}`);
  for (const f of failures) console.log(`::error::${f}`);
  if (failures.length) process.exit(1);
};

/** #4583: is this file the one node was started with? Real paths on both sides, so a run through a symlinked path
 *  (macOS's /var and /tmp, a symlinked checkout) cannot read as an import, skip the check and exit 0. The engine's
 *  `isEntry` (entry-point.ts), inline for plain node, as in `packages/tokens/sd.ship.mjs`. */
const isEntry = () => {
  try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
};

if (isEntry()) await main();
