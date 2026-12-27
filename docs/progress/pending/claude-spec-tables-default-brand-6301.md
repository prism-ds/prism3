## (2026-12-24) — Component pages say their px values are the default brand's too (#6301)

**What changed.** The line above each page's Specs tables said the token names are the default brand's. It now says the px values are too, and names a minimum width as an example. The wording is DRAFT.

**Why.** Found in the review of #6392. That PR took the default widths out of Button's build rule, but the tables further down still print 88, 104 and 128px, and Toggle button's do too. An agent that reads a page and not the JSON could still build a brand's Button at the wrong width.

**What a diff cannot show.** The tables keep their numbers on purpose: a page is drawn once, at the default settings, and a reader of the default brand needs them. The check is on any page that prints a value worked out from a setting, so a new component joins it by itself.
