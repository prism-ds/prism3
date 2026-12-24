# Color and Type, saved for the pause (2026-12-24)

Not for merging. Drafts and helper scripts for the build lane on #5484. The branches, in the order they open, each rebased onto `main` and squashed first:

| Step | Branch | Still to do before its PR |
|---|---|---|
| 2 | `claude/5484-plain-names` | Rebase, rerun `5484-names` and #6475's settings test, fill `pr2.md` |
| 3 | `claude/5484-changed-mark` (on 2) | Size, settings test, fill `pr3.md` |
| 4 | `claude/5484-mode-line` | Full suite, breaks, pictures, size; add `mode-line-back` to `NOT_SETTINGS` |
| 5 | `claude/5484-choice-blue` | Full suite again, smoke, breaks, pictures, size |
| 6 | `claude/5484-contrast-fixes` (on 3) | Pictures, size; the settings test opens `contrast-how-toggle` |
| 7a | `claude/5484-closed-groups` (on 6) | Full suite, breaks, pictures, size; the settings test opens each `section-fold` |
| 7b | not started | The choice tiles |

Questions still to post with their PRs: Q-CT19 (do Motion and Layout take plain names), Q-CT20 ("Inverse"), Q-CT21 (the dot's color), and for step 7: do the "Jump to" links go, now that the closed groups are the list?
