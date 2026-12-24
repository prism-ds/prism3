## (2026-12-23) — Primary action palette says it covers every brand, and a moved breakpoint always says which one went (#5976)

**What changed.** Two owner decisions of 2026-12-23 on the Studio review, in the web Studio and the plugin. Q5976.4.6 A: Primary action palette stays one value for the file, and where the file holds more than one brand a line under it says "Every brand in this file." Q5976.4.7 A: typing one breakpoint's width onto another's removes one of the two, and Layout now always says which, also when it had no settings of its own: "Removed lg (1024px): two breakpoints can’t share a width." The words are DRAFT, apart from "Every brand in this file".

**Why the line gives the old width.** Breakpoint names follow the count, so after lg goes, the next one up is named lg. "Removed lg" alone, above a list that still holds an lg, would read as untrue. The approved line for one that had settings has the same gap and is unchanged here; it is a question on the PR.

**The line goes when it stops being true.** It used to stay until the next edit on the page, and Reset to last save is not one, so it would have gone on saying lg was removed with lg back in the list. It now shows only while the list is the one the move left. It is also announced to a screen reader, from a status line outside the part of the page an edit redraws.

**What "Undo" means here.** Studio has no undo for one edit. Reset to last save brings the breakpoint and its settings back, and Undo reset puts the move back. Both are tested.

**Trap for whoever re-verifies.** "More than one brand" is the brand menu's own reading (`modeGroups`), so the line and the menu can't disagree. The other settings every brand shares are listed on the PR and unchanged.
