## (2026-12-26) — Choice tile group: an optional description under the question (#6509)

**What changed.** `ChoiceTile.Group` takes the `description` Radio.Group and Checkbox.Group gained in #5843 (owner decision 12 A on #5905): off by default, the same prop, type, ink, switch and `aria-describedby` order. The group stays at 48 members.

**What a diff cannot show.**

- **The space above it is 8px, where the two row groups have 4px.** They bind their own gap to 0; this group's gap is 8px and sits between all its parts. A box can add space to that gap but not take any away. Closing it to 4px means moving the gap and padding the tiles' slot, which rewrites the layout of every group already placed. The PR asks the owner, with every option.
- **The 8px #5843 adds before the options is kept as decided,** so the tiles start 16px below the description, against 8px above it. The text stays with the question.
- **No executor number.** Only the definition changed. With the new box taken out, all 48 plans match `main`'s in every field that is drawn, and Update finds all 48 due without a new revision.
- **A variant edited by hand is skipped whole,** because the update adds a layer to it. That is the existing Keep rule, and the test holds it here too.
- **The slot holds tiles, not a sentence,** so `NEW_TEXT_BESIDE_SLOT` admits the text, as for the two groups.
- **Not checked in a real Figma file.** The stand-in has no placed copies. The steps are in the PR.
