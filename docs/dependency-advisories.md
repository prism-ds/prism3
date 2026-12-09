# Dependency advisories: the register

Each `npm audit` advisory the repo carries on purpose, with the owner decision that keeps it and the day
it is reviewed. Nothing here ships: every package below is a build-time or dev dependency, and none
reaches a plugin or Studio bundle. Every row below is owner decision A on #3505 (2026-11-18): accept the
deepmerge and esbuild advisories as dev-only, and wait for upstream fixes to glob and minimatch. The
audit census for that decision, run the same day: `npm audit` reports 11 moderate (glob, minimatch,
esbuild and the packages that depend on them) and no longer lists deepmerge, which is still installed
at 4.3.1.

**Since #5032's security PR (2026-12-09)** esbuild is on `^0.25.0` (0.25.12), outside GHSA-67mh-4wv8-2f99's
range, so its row is gone (#4011); `test.ts` fails if any installed esbuild falls back into that range. The same
PR took `typescript-eslint` 8.75.0, whose `typescript-estree` takes `minimatch` 11.0.12, and `cross-spawn` 7.1.2.
`npm audit` now reports 2 moderate: glob and minimatch, both through `glob` 13.x below.

**The review date is enforced.** Each row's last cell reads "advisory until `<date>`", the form
`packages/engine/lint-advisory-expiry.ts` reads in every tracked file. On that day the gate fails and
names the row. `test.ts` (#3505) checks that the gate sees every row.

## How to review a row

1. Run `npm audit` and read the advisory's range against what the lockfile installs.
2. If a fix now exists inside the declared ranges (no `--force`, no major bump the owner has not
   approved), take it in its own PR and delete the row.
3. If not, ask the owner. A new date is a new decision: record it in the row with the decision's date
   and issue. Moving the date without one is what the gate exists to stop.

## Accepted: dev-only, no fix taken

| Advisory | Package | What reaches it | Why no fix | Review |
|---|---|---|---|---|
| GHSA-gcqx-w48m-w2h4 (prototype poisoning, low) | `deepmerge` 4.3.1, via `@bundled-es-modules/deepmerge` under `style-dictionary` (`@prism3/tokens`) | Style Dictionary merging the repo's own token JSON at build time. No untrusted input. | No patched release exists: 4.3.1 is the latest. | Accepted advisory until 2027-02-18 |

## Waiting on upstream

No override across a major version. The fix arrives when the parent package takes the patched major.

| Advisory | Package | What reaches it | What it waits for | Review |
|---|---|---|---|---|
| GHSA-3g3m-2fjr-6pw4 (traversal after a timeout, moderate) | `glob` 13.x, via `@bundled-es-modules/glob` under `style-dictionary` | Style Dictionary's file globbing over the repo's own token files at build time. | `style-dictionary` or `@bundled-es-modules/glob` to take `glob` 14.0.2+. Every 13.x is in range. | Waiting; advisory until 2027-02-18 |
| GHSA-g3hv-75wg-m249 (denial of service, moderate) | `minimatch` 10.x, via `glob` 13.x under `style-dictionary` | Style Dictionary's file globbing over the repo's own token files at build time. | `glob` to take a fixed `minimatch` (11.0.8+), the same wait as the glob row. Every 10.x is in range. `@typescript-eslint/typescript-estree` took `minimatch` 11.0.12 in 8.75.0. | Waiting; advisory until 2027-02-18 |
