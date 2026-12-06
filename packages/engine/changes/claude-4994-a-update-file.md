---
engine: patch
---
Plugin: a new agent-link command, `update-file`, runs Update file's Update step the way the panel plans it (#4994). Without `confirm` it writes nothing: it reads the file as the checklist does, lists the sets in the checklist's groups (To add, Due, Can't update yet, Kept edits, Updates off, Not checked yet, Usage panels), checks the sets the checklist would check, and returns the check's fingerprint. With `confirm: true` and that fingerprint it checks again, refuses if the file moved, and updates the sets Update file would update, with the same result Update file shows. It runs no other step. `update-components` is unchanged. The checklist's rules for what the update acts on now live in one place that both the panel and the command use. No committed artifact moves.
