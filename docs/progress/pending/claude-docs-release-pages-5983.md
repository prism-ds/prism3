## (2026-12-25) — Release notes read as a page, not a file (#5983)

**What changed.** The release list opens with its versions, the counts set to the right, then what Breaking, New and Fix mean. Each version's page states its date and counts under the title, gives every kind of change a line saying what it is, and sets long lists of names in two columns.

**What a diff cannot show.** The markdown is untouched: `release-notes.ts` still writes it and agents still read it. The pages take their date and counts from `index.json`, not from the markdown's first line, and the test checks both against the version's own record. What each kind means is read from the newest release's own opening, so the words live in one place.

**Unreleased (Q-DS5).** `/docs/releases/unreleased.html` shows every change note waiting for a version: 504 since 0.240.0 when this was written, each its first sentence, which opens to the rest. A sentence never ends inside a code span or a bold one: two notes showed their `**` and backticks as text until it did not, and the word-for-word arm compares without signs, so a separate arm holds them. A note's `minor` and `patch` are not a release note's New and Fixes, so the page uses the notes' own words, and puts a note that declares a breaking contract change first.

**Can lag.** Vercel skips a merge that changes nothing but change notes, tests and gates (#4921), so the page is as new as the last deploy. Most merges deploy. Taking the notes off the skip list would deploy nearly every merge. A feed is not in this PR.
