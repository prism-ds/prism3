## (2026-12-24) — Release notes read as a page, not a file (#5983)

**What changed.** The release list opens with its versions, the counts set to the right, then what Breaking, New and Fix mean. Each version's page states its date and counts under the title, gives every kind of change a line saying what it is, and sets long lists of names in two columns.

**What a diff cannot show.** The markdown is untouched: `release-notes.ts` still writes it and agents still read it. The pages take their date and counts from `index.json`, not from the markdown's first line, and the test checks both against the version's own record. What each kind means is read from the newest release's own opening, so the words live in one place. An Unreleased page waits on Q-DS5, and a feed is not in this PR.
