## (2026-12-10) — Ignore .playwright-mcp/ so it stops marking plugin builds dirty

**What changed.** The root `.gitignore` now ignores `.playwright-mcp/`, a local browser tool's scratch folder
(#5253, owner-approved 2026-12-10). Left untracked in a contributor's checkout, it made every plugin build from that
checkout stamp `-dirty` (#3239), though nothing tracked had changed.

**Checked.** With a file under `.playwright-mcp/`, `git status --short` is empty after the change. `check:ignore`
passes: the rule touches no path the Studio deploy check reads.
