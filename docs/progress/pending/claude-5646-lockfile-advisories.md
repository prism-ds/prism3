## (2026-12-22) — Both lockfiles are clear of npm advisories (#5646)

**What changed.** `semver` 6.3.1 becomes 6.3.2 in the two places the root lockfile nests it (GHSA-rfgr-cjwv-66j6), both under dev-only lint tooling. TokenPress's Style Dictionary 3 test is pinned to 3.9.0, which clears the two open Dependabot alerts on `apps/tokenpress/tests/sd/package-lock.json`.

**Why 3.9.0, which looks like a downgrade.** That folder has its own lockfile, so `npm audit` at the root never listed it. Style Dictionary 3.9.1 moved `glob` from 7 to 10 and every `glob` 10 is in range. No 3.x takes a patched one. Version 5 is patched, but the test exists to run version 3, whose collision figures `tests/sd-per-mode/README.md` records. 3.9.0 is inside the `^3.9.0` the folder already declared, and it builds the same CSS and JS as 3.9.2 from the committed tokens, apart from the timestamp. The pin is exact because a caret would resolve upward again. `glob` 7 is deprecated upstream; it has no open advisory.

**The check.** `test.ts`'s #5209 arms read only the root lockfile, and their `glob` range started at 13, so neither would have seen this. They now read both lockfiles, start at each advisory's real lower bound, and include `semver`.
