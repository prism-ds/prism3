## (2026-12-24) — A build keeps words typed on a label that was missing its link (#6146)

**What changed.** Figma can refuse a variant's property links for longer than a build retries, which leaves a label unlinked. The next Build links it. Linked, a label reads its property's default, so anything typed on it meanwhile was replaced and nothing said so. Now a Build leaves a label unlinked when its words are neither that default nor the variant's own caption in the plan. The check already names such a label as edited by hand, and Overwrite links it again.

**What a diff cannot show.** The patch on the issue compares with the property's default and the plan's default for it. This compares with the variant's own caption instead, since a set can hold a different caption on each variant (`textByMember`). The posted patch also has the test the wrong way round: as written it skips the labels nobody typed on, and 12 checks fail. Somebody who types exactly Prism3's words can't be told from nobody typing, and loses nothing.

**The second test the issue asked for.** `applyUpdate`'s `if (p.lateLinks)` line could be removed with every suite passing. It matters over two updates: the first stores the links on the variants it doesn't write, while its plan still makes them, and a later plan can then drop one without the variant reading as edited by hand.
