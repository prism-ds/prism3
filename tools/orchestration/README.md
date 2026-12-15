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

What counts as a marker is narrow on purpose, because a false `STRIP` merges a change no one reviewed:
- the `DRAFT (#N): ` prefix only right after a comment opener (`//`, `/*`, `/**`, `*`, `#`, `<!--`);
- no marker that starts inside a string literal in code (`'…'`, `"…"`, `` `…` ``) or inside a markdown code span;
- trailing whitespace may differ only on a line that lost a marker.

One gap is known. The check reads one line at a time, so it can't see a string literal that opened on an earlier
line, such as a multi-line template literal. A marker inside one reads as a comment.

## Flags and environment

`--repo OWNER/REPO` (`ORCH_REPO`; default: from `origin`) · `--holds FILE` (`ORCH_HOLDS`; PR numbers, one per
line) · `--qfail FILE` (`ORCH_QFAIL`; `N SHA` lines) · `--dry-run` (`ORCH_DRY_RUN=1`; print each write instead
of making it) · `--post` (`mechcheck` and `stripcheck`; on a pass, post the `## Mechanical refresh: MERGE @ <head>`
or `## Marker strip: MERGE @ <head>` comment). Run from inside the repo. Everything goes through `gh api`.

A verdict is the newest comment whose first line starts `## ` and gives MERGE or CHANGES after `— ` or `: `,
such as `## Review @ <sha> — MERGE` or `## Marker strip: MERGE @ <sha>`. That word decides it, so
`## Review @ <sha> — CHANGES (was MERGE)` is not a MERGE. Only comments from the repo's owner, members and
collaborators (`author_association` `OWNER`, `MEMBER` or `COLLABORATOR`) count: the repo is public, and anyone
can post a comment headed `## Review @ <head> — MERGE`. Every page of comments is read, and the newest verdict
on the last page wins. The private script this came from required ` @` after the word, so it never matched a
reviewer's heading; `lib.sh` matches both.

The scripts use nothing newer than bash 3.2, the macOS `/bin/bash` (no `mapfile`, and `wc -l` counts are
trimmed, since BSD `wc` pads them). They need `gh`, `git`, `jq` and `python3`.

## Tests

`tools/orchestration/test.sh` runs offline: a stub `gh` answers from fixture files and the git half runs in a
throwaway repo. Every branch of each script has a named case. `test.sh --mutations` also breaks one decision per
copy of the scripts and requires the case named beside it to fail (`docs/34-gate-independence.md`). The stub `gh`
models pagination: with `STUB_PAGE=k` it splits a fixture into pages of `k` and, under `--paginate`, runs the
`-q` filter once per page, as `gh` does. The tests are not wired into `ci.yml`; that is a separate decision.
