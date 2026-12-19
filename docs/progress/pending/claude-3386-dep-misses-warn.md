## (2026-12-18) — A set built first with misses makes the build a warning (#3386)

**What changed.** If a build makes a set first as a dependency (`alsoBuilt`, #1633) and that set has misses, the run is
now a warning. The verdict is `ok: false`, the headline counts those misses (`⚠ 363 misses`), and the set gets its own
`warn` cause, "built with problems", with its misses counted in the one line a build's own misses use. This is the
owner's decision A on #3386 (2026-11-17). Before, `buildComponents` (`apps/plugin/src/main.ts`) set `ok` from the
requested set alone. The panel read `✓ built 3 variants` above "Also built: tag (363 misses)", while the agent link's
`activity` already listed Tag as a problem.

**No new copy.** The cause's wording is `CAUSE_WHAT.built`, its reason is `missesLine`, and the headline is
`componentHeadline` with the dependency's count added. A panel queue run follows from `ok` and now counts the set
among those "with problems".

**Test.** `test-build-completed.ts`, `#3386 dep misses`: Tag is taken off its page and Tag Group is built, so Tag is
built first and misses its label style, while Tag Group itself is clean. The arm gives the file's sets a key, as
Figma's have, because without one Tag Group's slot preference is a miss of its own (a shim gap, not the case under
test). On main it fails `/verdict` (`✓ built 3 variants`, ok true) and `/cause` (no Tag cause).
