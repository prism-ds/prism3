# tools/orchestration/

Three scripts and a test that let a fresh, unattended session run a check instead of re-deriving the
rule (#5397 C3). Each answers one question for each PR number it is given and prints one line.

| Script | Question | Prints |
|---|---|---|
| `enqueue.sh N...` | Is it safe to add this PR to the merge queue now? | `ENQUEUE`, or `SKIP <why>`, `MERGED`, `already queued`, `in merge queue` |
| `mechcheck.sh [--post] N...` | Is every push since the last MERGE verdict a mechanical refresh? | `MECH` or `NOT <why>` |
| `stripcheck.sh [--post] N...` | Is every push since the last MERGE verdict a pure DRAFT-marker strip? | `STRIP` or `NOT <why>` |

`enqueue.sh` queues only when `gates` is `success` at the exact head, the PR is not conflicting, and the last
verdict comment says MERGE at that head. A PR in the hold list, or whose head failed in the queue, is never
queued.

`mechcheck.sh` is the owner decision of 2026-11-21 (#4106): a push that only merges `main` back in, and
hand-resolves nothing beyond regenerated artifacts, the `test-arms` registry lines or citation stamps in the
public guides, needs no reviewer session. Any non-merge commit, any other hand-resolved file, or gates not
green is `NOT`, and the PR goes to a reviewer as before. Its citation rule is conservative: a guide conflict
resolved to one side's exact line is `NOT`, because only the other side's stamp then differs.

`stripcheck.sh` is #5397: when the owner approves DRAFT wording, a lane strips the markers, and this check
replaces the delta review for that push. It is `STRIP` only if there are no merge commits since the verdict,
every commit since it changes nothing except removing DRAFT markers, and gates is green. Markers are written
`DRAFT (#N)` as `stmt; // DRAFT (#N)`, as the prefix `// DRAFT (#N): words` (or `/** DRAFT (#N): ...`) and as
`<!-- DRAFT (#N) -->`. Each changed line must equal its old self minus the marker; a line holding only a marker
may be deleted. A new, deleted, renamed, mode-changed or binary file, or a changed end-of-file newline, is `NOT`.
A strip written another way is `NOT`, and gets a reviewer.

## Flags and environment

`--repo OWNER/REPO` (`ORCH_REPO`; default: from `origin`) · `--holds FILE` (`ORCH_HOLDS`; PR numbers, one per
line) · `--qfail FILE` (`ORCH_QFAIL`; `N SHA` lines) · `--dry-run` (`ORCH_DRY_RUN=1`; print each write instead
of making it) · `--post` (`mechcheck` and `stripcheck`; on a pass, post the `## Mechanical refresh: MERGE @ <head>`
or `## Marker strip: MERGE @ <head>` comment). Run from inside the repo. Everything goes through `gh api`.

A verdict is the newest comment whose first line starts `## ` and holds MERGE or CHANGES, such as
`## Review @ <sha> — MERGE`. The private script this came from required ` @` after the word, so it never
matched that heading; `lib.sh` matches both.

## Tests

`tools/orchestration/test.sh` runs offline: a stub `gh` answers from fixture files and the git half runs in a
throwaway repo. Every branch of each script has a named case. `test.sh --mutations` also breaks one decision per
copy of the scripts and requires the case named beside it to fail (`docs/34-gate-independence.md`). The tests
are not wired into `ci.yml`; that is a separate decision.
