## (2026-12-21) — Plugin provenance follow-ups: two arms and a comment fix (#1910)

Tests and comments only: no behavior change, no `EXECUTOR_REVISION` move.

- **Re-apply writes nothing new** (item 3). `test-write-preflight.ts` counts `set` calls on every style's own data store across a second apply over a marked file and wants zero. Removing the already-marked early return in `markOwned` fails it by name: `#1910 re-apply: … makes 97 setSharedPluginData writes on styles (want 0)`.
- **Older wording end to end** (coverage note). A file whose styles carry no mark and whose descriptions use the pre-#1623 words (frozen literals) re-applies with 0 conflicts and gets every style marked. Dropping the legacy effect pattern in `prune-figma.ts` fails `#1910 older wording`.
- **Stale comment** (item 2). `OWNED_KEY` is not imported by any test; the comment now says the tests type the literal on purpose.
- **Ledger-mode styles** (item 1) is documented in `provenance.ts` as the limit it is, and stays open on #1910: marking through the ledger is a behavior change, so it is not made here. The suites floor for `test-write-preflight.ts` moves 119 → 121.
- **Guide fingerprints re-stamped.** `apply-a-theme.md` and `update-a-file-safely.md` cite the `provenance.ts` header by hash. The claims (every collection and style Prism3 writes carries a mark; later runs read it) still hold on the plugin path, so only the two fingerprints moved.
- **Test-arm registry.** `lint-test-arms.ts --accept` added two registry files (`#1910`, and `#1623` from the older-wording arm's label). Additive only; nothing removed.
