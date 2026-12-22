## (2026-12-22) — The agent scorer does not count the 1px in visually hidden text (#5704)

**What changed.** R2 skips a `1px` width or height (or the logical pair) when the same rule also clips the box and takes it out of flow (owner decision A, 2026-12-22). A `1px` border, or a `1px` box somebody can see, still counts.

**What a diff cannot show.** Run 1's ten pages each used the pattern and were each charged 2 for it, 20 of the run's 47. For one of them it was the whole score. **Run 1's recorded scores do not change,** and neither does the report made from them: the rule is for the next run. Scoring run 1 again with today's scorer gives R2 counts 2 lower than the record, which is this change and not an edited record. `tools/agent-adherence/README.md` says so beside the note on R4.

**The limit.** The rule reads one rule body at a time. A page that sizes the box in one rule and clips it in another is still charged.
