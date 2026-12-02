## (2026-12-02) — The entry-guard scan reads every tracked script, and more ways of reading argv[1] (#4780)

**What was left.** The #4583 entry-guard scan in `packages/engine/test.ts` read a list of folders: `packages/`, `apps/`, `tools/`, `.github/` and `verify.ts`. That list is how `.github/`'s two daily monitors landed with the old guard unread. The root-level scripts (`fold.ts`, `fold-stamps.ts`, `run-suites.ts`), anything under `skills/`, and any new top-level folder were still outside it. The scan also matched only the spelling `process.argv[1]`. A guard written `process.argv.at(1)` or `const [, entry] = process.argv` would have passed. No such guard exists today. Both gaps were found in the #4778 review.

**The fix.**
- The scan reads every script git tracks (`git ls-files`). It leaves out `.claude/hooks/` and `docs/superpowers/` by name. Build output needs no exclusion, because every build folder is gitignored. The review found that the old build-output pattern, any `release/` segment, hid `tools/release/prepare.ts`, a tracked script. The pattern is gone.
- The scan now counts any of these as reading `argv[1]`:
  - the index written out, spaces allowed;
  - `process.argv.at(1)`;
  - a slice that keeps it, `process.argv.slice(1)` or `.slice(0)`;
  - the whole array taken at once: destructured, aliased, spread, or pulled off `process` by name (`const { argv } = process`, `import { argv } from 'node:process'`, `process['argv']`).
- A CLI that reads its arguments as `process.argv.slice(2)`, `.includes(…)` or `.length` is not flagged, and neither is `process.argv0`. No tracked script matches the wider patterns today.

**Known gaps.** These spellings still escape the line rule. No tracked script uses one today, and none is built here:
- `process?.argv[1]`;
- a `process` imported under a name (`import proc from 'node:process'; proc.argv[1]`);
- `require('node:process').argv[1]`;
- a destructure split over lines.

**Held by.**
- Eleven new fixtures, each typed by hand (`docs/34`): ten of the new spellings must be named as a guard, and a CLI's argument reads and `process.argv0` must pass.
- The represented check still names both monitors. A second check names the three root-level scripts, a skill's script and `tools/release/prepare.ts` as read.

**Mutations (measured, each restored with `git reset --hard`).**
- An old-style guard appended to `fold.ts`, and a `process.argv.at(1)` guard appended to `run-suites.ts`, in one run: `test.ts` fails `#4583: every entry guard compares real paths` and names `fold.ts:408` and `run-suites.ts:143`. Its other failures in that run come from the planted lines themselves, which break those two scripts when a replay runs them.
- The scan reading nothing (`git ls-files` pointed at a folder that does not exist): `test.ts` fails both represented checks by name, `#4583: the guard scan reads .github/'s two daily monitors` and `#4780: the guard scan reads every tracked script`, and the `#4583/#4586` floor reports 0 scripts.
- The pattern put back to `process.argv[1]` alone: `test.ts` fails `#4602: the scan names each planted old shape`, and names all nine new guard fixtures.
