## (2026-12-24) — The radio pages stop pointing to a Select that can be cleared (#5746)

**What changed.** Radio.Row and Radio.Group ended their empty-state guidance with "the choice belongs in a clearable Select instead". Select has no clear action, so the line now says to save "None" as no answer when the data has no place for it. Checkbox.Group also says how "required" gets into its name, visually hidden text in the label, which the review of #6344 found missing. All the wording is DRAFT.

**What a diff cannot show.** The other way out of #5746 is for Select to gain a clear action. That is a new property, so it is the owner's, and nothing here rules it out: the test lets a page name a clearable Select again once Select declares one. Whether Select should say that no option is pre-selected (#5776) is also the owner's, so it isn't in this change.
