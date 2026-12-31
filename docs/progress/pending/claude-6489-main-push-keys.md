## (2026-12-31) — A workflow-level `env` or `defaults` in main-push.yml fails lint-doc-gates (#6489)

**What changed.** `mainPushGaps` holds the workflow's own keys to `name`, `on`, `permissions`, `concurrency` and `jobs`, with a self-check for each of the two edits the issue names.

**Why / what a diff cannot show.** #6239 held every key of the two jobs, but a key one level up reaches the same steps. It is an allow list, so a key nobody has thought of fails too.
