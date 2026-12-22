## (2026-12-22) — What shipped guidance names is checked against what exists (#1165, #4300, #4376, #4537, #5108)

**What changed.** Five decisions recorded in docs/30 and docs/45 were missing from the decisions index, because their
headings carried a question id the gate could not read. They are indexed, and a heading that opens with "Decided" and does
not parse now fails `lint-decisions-index.ts`. `lint-skills.ts` checks the flags, `include` values, README headings and
Figma plugin methods a skill names, and that its two "not built" examples are still planned. `lint-component-docs.ts`
refuses a built component under `composition.planned`. `lint-guide-claims.ts` holds `llms.txt` to the docs index.

**Why / what a diff cannot show.** The near-miss check does not widen the parse. It asks a second question, whether a line
looks like a decision, so a new spelling is reported instead of skipped. The five headings kept their question ids, moved
to the end of the title, and no link pointed at the old headings' anchors. The other four checks found nothing wrong today.

**Trap.** The skill facts are read from set sentence shapes ("`tool` with `a` in `include`", "`file.md`, under "heading"").
Each shape has a floor, so a reworded sentence fails as unread; lower the floor only when the skill stops naming the fact.
