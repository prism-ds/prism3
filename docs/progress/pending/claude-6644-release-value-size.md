## (2026-12-26) — Release notes say when a coded size is another size under the same name (#6644)

**What changed.** `x-small` on the coded `Icon` and `Spinner` grows from 16px to 18px, because it reads `icon.size.xs`, a name #4017 gave to another step. The next release's page now says so under Breaking, for each. `release-notes.ts` loads the component definitions at both versions and lists a prop's value that stays and still reads such a token. `lint-release-notes.ts` finds the same two with its own code.

**Why / what a diff cannot show.** Only the definitions say which token a value reads, so both sides have to start there. They read it differently: the generator loads the definitions and looks the token up in the `reassigned` list, and the gate reads the definitions' text and compares the size that token has in every brand's emitted values. The gate never reads the list, so an entry missing from it fails.

- **The definitions are loaded only when a token name was given to another step.** No version folded so far has one, so the committed pages don't change.
- **Only a value's own token counts** (`size.x-small`). A part that reads one (`size.small.icon`) is how the component is built. Every part that read `icon.size.xs` moved to `icon.size.2xs` and kept its size.
- **The Figma page was already right.** There, Spinner's old `x-small` members became `2x-small` in place, so a placed one keeps its 16px. Code has no such step, which is why the two sections say different things about one size.

**The trap.** Three limits are in the files' headers. A size bound under a key other than `<prop>.<value>` is outside both files. A binding a definition builds in code, not as text, is missed by the gate alone, which then fails on the line. And a value given a different token is seen by the gate alone, where a new value has its old size.
