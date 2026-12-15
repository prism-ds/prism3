## (2026-12-15) — Orchestration scripts as tested tools (#5397 C3)

The merge-queue and mechanical-refresh checks the orchestrator ran from private scripts are now `tools/orchestration/`,
with a third check, `stripcheck.sh`, that a push since the last MERGE verdict only removed DRAFT markers. No engine
behavior changes.

### What changed

- `enqueue.sh` and `mechcheck.sh` keep their decisions. The hold and skip lists come from `--holds` / `--qfail` (or
  `ORCH_HOLDS` / `ORCH_QFAIL`), the repo from `origin`, every call goes through `gh api`, and `--dry-run` prints a
  write instead of making it.
- **One deliberate change.** The private `mechcheck.sh` matched a verdict only as `... MERGE @ <sha>`, which is how our
  own `## Mechanical refresh: MERGE @` comment reads and not how a reviewer writes `## Review @ <sha> — MERGE`. Against a
  real PR it would have answered `NOT last verdict is not MERGE`. `lib.sh` matches both, as `enqueue.sh` already did.
- `stripcheck.sh` and `stripdiff.py` decide the strip case from the diff of each commit since the verdict, not the
  total, and accept only the three marker shapes the repo uses (found in #5354).
- `test.sh` runs every branch against a stub `gh` and a throwaway git repo; `test.sh --mutations` breaks one decision per
  copy and requires a named case to fail.

### Left alone

The tests are not in `ci.yml` or the CLAUDE.md gate list (a separate decision). A guide conflict resolved to exactly one
side's line stays `NOT` in `mechcheck.sh`, as before.
