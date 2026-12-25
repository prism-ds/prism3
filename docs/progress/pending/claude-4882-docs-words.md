## (2026-12-23) — Docs' outputs are Style guides, Usage, Specs and Cover, in one set of words (#4882, PR 1)

**What changed.** Words only (Q-DX4 A). "Usage panels" is **Usage** on its tab, in Updates and in the guides, and one drawn thing is a **sheet**, in the panel, in a run's result and in what an agent is told. Updates' group reads "Docs" before and after a run. Clean up gives one reason for all three outputs, "set to None in Docs", and one word, "Set to None". The Usage row counts components, as the Specs row does. A step in a run is named by its output. The voice standard's "Spec drawings" row goes with it.

**Left as they are, on purpose.** Three things still say "table" or "panel":
- **The number of style guides.** Updates counts tables, and a sheet holds several once #6188 has landed, so "12 sheets" would be wrong. PR 3 counts sheets.
- **Words drawn on the canvas** ("Numbers match the usage panel's Anatomy"). They are part of what a spec is checked against, so a change would list every spec in every file as out of date. #4488's PRs 6 and 7 redraw those sheets.
- **An agent's names** (`panels-add`, `usage-panels`, `panels-clean`). Scripts use them.
