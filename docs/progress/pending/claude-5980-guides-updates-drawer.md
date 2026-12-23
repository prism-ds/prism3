## (2026-12-23) — The guides describe the Updates drawer as it is drawn, and a check holds them to it (#5980)

**What changed.** Seven guides still told a reader to look for a ✕, an **Add** button and groups the Updates drawer lost when its Queue became cards with checkboxes (#5880). They name the checkboxes and the one **Components** group now, with the smaller points from Review 11: the plugin's first way in, which modes a new brand has, Export's **Format**, Docs' **Mode**, **Draw specs** and **Export manifest**, `scan-facts`, how to show Arabic type, and a narrower contrast claim on the first page.

**Why no gate caught it.** `lint-guide-claims` accepts a bold label that is any string in the app's source, and the old names were still in `UPDATE_COPY`. Two halves close that. An authored list of retired drawer names fails a guide that uses one, bold or plain. An `UPDATE_COPY` string no source file reads no longer counts as a label.

**What a diff cannot show.**
- "Components · added", "Components · out of date" and "Docs · added" can't be deleted yet: the run's receipt still groups by them, which is why the list is authored and not read from the app. Four strings nothing read went. Nine more are unread; four of those are held by a test of their wording, so they stay for their own change.
- The guide's paragraph on **Add a brand…**, Undo load and the replace question is #5979's, which changes that behavior.
- `export-tokens.md` and `index.md` are also edited by #5900, and `agent-link.md` and `update-a-file-safely.md` by #5973 and #5966. Whichever lands second takes a merge of `main`.
- The outline of the guides and the three new ones (#5981, #5982, #5983) are untouched.
