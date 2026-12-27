/**
 * THE ROUND'S PIN (#6288): every file a round reads, at one commit, each checked against a recorded sha256.
 *
 *   npx tsx tools/agent-adherence/round-pin.ts <commit>     # write round.pin.json
 *
 * Separate from `pin.json`, which belongs to run 1's two arms. A round needs a second brand, both briefs and every file
 * of the split skill, and moving run 1's pin would leave its recorded runs with no oracle to score against.
 *
 * `readRound` is for the packet builder. The scorer reads only `ORACLE_FILES`, through `readOracle`, which refuses any
 * other path by name (`docs/34`: nothing under `skills/` may reach the scorer).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENTS, REPO, sha256 } from './oracle';
import { isEntry } from '../../packages/engine/entry-point';

export const ROUND_PIN = resolve(dirname(fileURLToPath(import.meta.url)), 'round.pin.json');
export const BRANDS = ['prism3', 'harbor'] as const;
export const OVERLAY_MODES = ['dark', 'hc-light', 'hc-dark'] as const;
const OUT = 'packages/engine/out/';
export const treePath = (b: string): string => `${OUT}${b}.tokens.json`;
/** The base tree with each font's fallbacks, as a web page gets it. */
export const basePath = (b: string): string => `${OUT}${b}.web.base.tokens.json`;
export const overlayPath = (b: string, m: string): string => `${OUT}${b}.${m}.overlay.tokens.json`;
export const briefPath = (b: string): string => `packages/engine/examples/${b}.design.md`;
export const SKILL_DIR = 'skills/prism3-build-ui/';
/** Every file the scorer may open. */
export const ORACLE_FILES = [...BRANDS.flatMap((b) => [treePath(b), basePath(b), ...OVERLAY_MODES.map((m) => overlayPath(b, m))]), COMPONENTS];

export type RoundPin = { commit: string; files: Record<string, string> };
export const loadRoundPin = (): RoundPin => JSON.parse(readFileSync(ROUND_PIN, 'utf8'));
const git = (...a: string[]): string => execFileSync('git', a, { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const cache = new Map<string, string>();
export const readRound = (path: string): string => {
  const hit = cache.get(path);
  if (hit !== undefined) return hit;
  const pin = loadRoundPin(), want = pin.files[path];
  if (!want) throw new Error(`${path} is not in the round's pin`);
  const text = git('show', `${pin.commit}:${path}`);
  if (sha256(text) !== want) throw new Error(`${path} at ${pin.commit.slice(0, 8)} is not the pinned file`);
  cache.set(path, text);
  return text;
};
export const readOracle = (path: string): string => {
  if (!ORACLE_FILES.includes(path)) throw new Error(`${path} is not an oracle file`);
  return readRound(path);
};

if (isEntry(import.meta.url)) {
  const commit = git('rev-parse', `${process.argv[2] ?? 'HEAD'}^{commit}`).trim();
  const skill = git('ls-tree', '-r', '--name-only', commit, SKILL_DIR).trim().split('\n').filter((f) => f.endsWith('.md'));
  const files = [...ORACLE_FILES, ...BRANDS.map(briefPath), ...skill];
  writeFileSync(ROUND_PIN, JSON.stringify({ commit, files: Object.fromEntries(files.map((f) => [f, sha256(git('show', `${commit}:${f}`))])) }, null, 1) + '\n');
  console.log(`pinned ${files.length} files at ${commit}`);
}
