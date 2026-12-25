/**
 * REMAP'S SAVED MATCHES (#5563, question 8 A): what a run matched, kept in the file, so the next frame starts from it and
 * teammates get it too. The panel fills a match in when the same value turns up; here it is only read and written.
 *
 * WHERE. Shared plugin data on the document under `SAVED_KEY` (`file-record.ts`), so both plugin builds read one record. It is
 * written at the end of a run that changed something, inside that run's undo step: undoing the run takes its matches back too.
 *
 * WHAT A MATCH IS. The value, the group it was listed in, and the role, by name: a name outlives a variable that is removed and
 * applied again. `answer` is what the brand had for the value there (`MatchRow.key`), because one value can take one role on a
 * light screen and another on a dark one. `gave` is what the role was there: elsewhere, or once the brand has changed, the same
 * name can be another color, which nobody agreed to. A match made again replaces the one before; with the same role, it adds
 * what that role gave this time.
 *
 * BOUNDED: the newest `MATCHES_MAX`, and the whole record under Figma's limit on one entry; the oldest go first. A record that
 * does not read as one is empty, and the next run replaces it.
 *
 * Pure: no `figma`. `test-remap-saved.ts` drives it.
 */
import { PART_BUDGET, bytesOf } from './as-built-ledger';
import type { RemapSaved, SavedMatch } from './layer-scan-types';

export const SAVED_KEY = 'remap-matches';
export const SAVED_FORMAT = 1;
export const MATCHES_MAX = 400;
/** How many runs are listed; `count` says how many there have been. */
export const RUNS_KEPT = 3;
const NAME_MAX = 120;

type Run = RemapSaved['runs'][number];
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === 'string';
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const isMatch = (x: unknown): x is SavedMatch => isObj(x) && str(x.group) && str(x.answer) && str(x.role) && x.role !== '' && Array.isArray(x.gave) && x.gave.length > 0 && x.gave.every(str) && (str(x.value) || typeof x.value === 'number' || (!!x.value && typeof x.value === 'object'));
const isRun = (x: unknown): x is Run => isObj(x) && str(x.name) && Number.isInteger(x.changed) && str(x.at) && !Number.isNaN(Date.parse(x.at));
const plain = ({ group, value, answer, role, gave }: SavedMatch): SavedMatch => ({ group, value, answer, role, gave });
const keyOf = (m: SavedMatch): string => JSON.stringify([m.group, m.value, m.answer]);

const NONE: RemapSaved = { matches: [], runs: [], count: 0 };
export const readMatches = (raw: string): RemapSaved => {
  let x: unknown;
  try { x = JSON.parse(raw); } catch { return NONE; }
  if (!isObj(x) || x.format !== SAVED_FORMAT) return NONE;
  const runs = list(x.runs).filter(isRun).map(({ name, changed, at }) => ({ name, changed, at }));
  return {
    matches: list(x.matches).filter(isMatch).map(plain),
    runs, count: Number.isInteger(x.count) ? Math.max(x.count as number, runs.length) : runs.length,
  };
};

/** The record with this run's matches in it, the newest first. */
export const keepMatches = (raw: string, run: Run, matches: readonly SavedMatch[]): string => {
  const was = readMatches(raw);
  const made = new Map(matches.filter(isMatch).map((m) => [keyOf(m), plain(m)]));
  for (const m of was.matches) { const now = made.get(keyOf(m)); if (now?.role === m.role) now.gave = [...new Set([...now.gave, ...m.gave])]; }
  let kept = [...made.values(), ...was.matches.filter((m) => !made.has(keyOf(m)))].slice(0, MATCHES_MAX);
  const text = (): string => JSON.stringify({ format: SAVED_FORMAT, count: was.count + 1, runs: [{ ...run, name: run.name.slice(0, NAME_MAX) }, ...was.runs].slice(0, RUNS_KEPT), matches: kept });
  while (kept.length && bytesOf(text()) > PART_BUDGET) kept = kept.slice(0, Math.floor(kept.length * 0.9));
  return text();
};
