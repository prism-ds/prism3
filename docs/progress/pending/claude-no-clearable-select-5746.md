## (2026-12-24) — The radio pages stop pointing to a Select that can be cleared, and Select says nothing is chosen for you (#5746, #5776)

**What changed.** Radio.Row and Radio.Group ended their empty-state guidance with "the choice belongs in a clearable Select instead". Select has no clear action, so the line now says to save "None" as no answer when the data has no place for it. Select's own empty-state line gains "No option is pre-selected unless a safe default exists", the rule Radio.Group already gives. Checkbox.Group also says how "required" gets into its name, visually hidden text in the label, which the review of #6344 found missing. All the wording is DRAFT.

**What a diff cannot show.** The other way out of #5746 is for Select to gain a clear action. That is a new property, so it is the owner's, and nothing here rules it out: the test lets a page name a clearable Select again once Select declares one.
