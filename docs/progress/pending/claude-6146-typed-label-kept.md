## (2026-12-25) — A build keeps words typed on a label that was missing its link (#6146)

**What changed.** Figma can refuse a variant's property links for longer than a build retries, which leaves a label unlinked. The next Build links it. Linked, a label reads its property's default, so anything typed on it meanwhile was replaced and nothing said so. Now a Build leaves a label unlinked when its words are neither that default nor the variant's own caption in the plan. The check already names such a label as edited by hand, and Overwrite links it again.

**What a diff cannot show.** The patch on the issue compares with the property's default and the plan's default for it. This compares with the variant's own caption instead, since a set can hold a different caption on each variant (`textByMember`). The posted patch also has the test the wrong way round: as written it skips the labels nobody typed on, and 12 checks fail. Somebody who types exactly Prism3's words can't be told from nobody typing, and loses nothing.

**The second test the issue asked for.** `applyUpdate`'s `if (p.lateLinks)` line could be removed with every suite passing. It matters over two updates: the first stores the links on the variants it doesn't write, while its plan still makes them, and a later plan can then drop one without the variant reading as edited by hand.

**What the merge with `main` was checked for.** The wire loop now also skips a member somebody changed, deleted or undid during an update (#6142). That check runs before this one, and the guard on the write runs after it, so neither replaces the other. The right-to-left sets (#6521) are planned with the left-to-right sets' English words, so Arabic on an unlinked label is always somebody's, and `typed/right to left` holds that it stays. In every set drawn today, a label's planned words equal its property's default.

**The revision is 100, and it redraws no set.** `lint-executor-reach.ts` measures that.
