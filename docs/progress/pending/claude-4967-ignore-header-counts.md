## (2026-12-05) — `vercel-ignore.sh` header names its lists instead of counting them (#4967)

The header comment of `apps/studio/vercel-ignore.sh` explained why the script lists excluded files
rather than bundled ones, and quoted sizes while doing it: "Only 26 of the engine's 52 `.ts` files"
and "Listing the 26 excluded". `EXCLUDED` holds 27 now, and #4925 added the `EXCLUDED_PATHS` classes,
so the reasoning that guards against a stale deploy had gone stale itself. Found in the review of
#4965, which removed the same count from `docs/inventory/surfaces.md` (#4937).

The paragraph now names the lists, `EXCLUDED` and `EXCLUDED_PATHS`, and says it states no size for
either. The argument never depended on the numbers: the asymmetry is that a missing entry in an
include list skips a deploy, while a missing entry in an exclude list costs one build.

No gate was added. The alternative in the issue was to have `check:ignore` hold any number the
header quotes; with no number quoted there is nothing for it to hold, and `vercel-ignore-check.mjs`
already holds both lists against the site-build inputs. Comment-only: no behavior change, so no
engine change note.
