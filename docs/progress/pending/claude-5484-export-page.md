## (2026-12-23) — Export is one list, with one press for each download (#5484)

**What changed.** Export was three tabs with the shadcn/ui and Tailwind themes hidden as a "Format" of Design tokens, and one Download bar for whichever was chosen. It is now one page (owner decisions Q-EX1 A and Q-EX2 A): a card for each reader ("For a developer", "Keep or move this brand", "Components") and a row for each download, saying who it is for, the file's name and how many files are inside, with its own Download. Every file's name and bytes are as they were. The words are DRAFT until the owner reads them on the page. Six guide pages and the Studio README quoted the old labels, or cited code that moved, and change with them.

**Why / what a diff cannot show.** Each row is redrawn in place, by its own content, where the old page was rebuilt whole. On one long page a rebuild would throw the scroll to the top on every press, and re-insert a failed row's alert, so a screen reader would hear it again each time another row moved. The themes' rows no longer make their files to list them: the name and count are written here, and `test:export-parity` holds each row's line to what the browser then receives. That also means a theme that can't be made (#6059) fails on the press, not while the page is drawn.

**One line departs from the approved picture.** It said the developer downloads "hold the same values". They don't: the two themes leave out high contrast, spacing and type sizes. The card says "all from this brand".

**The token files' options are open on their row for now,** so nothing is lost between PRs. The next PR closes them (Q-EX6 A). After a restore that failed, the approved line is said once over the cards instead of on each of four rows, with "these files" for "these tokens".

**Export has no foot now.** The toast that says how a run ended stood above the old Download bar; it sits at the page's foot instead, as on any page without a bar. Two sections pressed that bar's button and were missed before the first push, because only the sections named for Export were run: search the whole suite for a hook before dropping it.

**The guide's picture of Export is taken again.** #6391 merged first, and its test looks for each picture's words in the live panel, so it failed on this page by name.
