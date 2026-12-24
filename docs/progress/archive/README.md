# Archived progress entries

Each file here holds the oldest entries of `docs/00-progress.md`, moved out unchanged once they are
about a month old, so the live log stays small enough to search and page through (#2583). The log and these files are
one log: the log first, then each file here newest first. Each file continues straight on from the
bottom of the one before it.

- **Name:** the months the file holds. `2026-07-08.md` is July and August 2026; a single month is
  `YYYY-MM.md`.
- **Content:** whole entries, exactly as they were in the log, in the same order. Only the short
  preamble above a file's first `## ` heading is its own.
- **Never edited.** A correction to an archived entry travels as a fragment in `docs/progress/pending/`
  ("Correction to <date> <title>"), the same as a correction to an entry in the log.

**When to archive.** The log keeps this month and last month. When it holds anything older, `fold.ts`
prints `ARCHIVE DUE` with the months to move, in its dry run too.

**How to archive.** In a PR of its own, not inside a fold: cut whole entries from the bottom of the log
and paste them, unchanged, at the top of the newest archive file, or into a new file named for their
months. Move them with a script that splits on `## ` headings, not by hand: a month is over a megabyte. `lint-progress-order.ts` reads the log and this directory as one sequence, at the merge base and
at HEAD, and fails the PR by name unless both hold the same sections in the same order, byte for byte
(ARCHIVE MOVE). Add the new file to `JOURNALS` in `tools/forward-claim-check/measure.ts`.
