## (2026-12-22) — Select states its empty-state guidance like the other fields (#4018)

**What changed.** `select` gains `content.emptyPattern` (DRAFT wording), and an `engine-test` arm holds every def with a
`placeholder` prop and an `empty` state to stating one.

**Why / what a diff cannot show.** The issue's suggested sentence had two more clauses, and neither is a fact the def
states. "An optional select offers a way back to empty" has nothing behind it: Select has no clear action and no prop for
one. "No option is pre-selected unless a safe default exists" is Radio.Group's rule; Select only says `defaultValue` sets
the first choice. Both went back to the issue as questions, and the arm refuses a promise to clear. Radio.Row and
Radio.Group still send an optional choice to "a clearable Select", which does not exist yet; that pointer is a separate
defect, unchanged here.
