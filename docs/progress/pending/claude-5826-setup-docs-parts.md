## (2026-12-22) — Set up file builds nothing only Docs uses until Docs asks for it (#5826)

**What changed.** Set up file no longer builds the style-guide cells, and builds `_Doc-block` only while Docs keeps a usage panel or a spec. The first style-guide run builds the cells it lacks, after its version is saved. The first in-place update that draws a usage panel builds `_Doc-block`, as specs already did (#5412).

**What Set up file builds, and who needs it.** The pages, `_Section-header` and `_Headings` (page headers) and `_Label` and `_inverse-backdrop` (the canvas around a set) serve every file, so they stay. `_Doc-block` serves usage panels and specs. The three cell sets serve style guides.

**"Is this file set up?"** `isSetUp` now asks for the two token pages and any one template setup builds after them, so a setup that stopped at its pages still reads as not set up. The setup-incomplete read never lists a cell set, and lists `_Doc-block` only while Docs keeps something drawn from it. A file that has the parts keeps them, and Set up file still repairs a `_Doc-block` it finds.

**A gap this closes.** With Badge, Tag, List Item and Divider in the file and no `_Doc-block`, an update drew no usage panel and asked for Set up file, because only a build made the template (`docBlockLacks` was empty, so nothing waited on it). That was common once Set up file stopped building it.

**Trap: planning before the template exists.** Every rule about a panel, whether it is due and how much room it needs, answers "none" in a file with no `_Doc-block`. So an update that would build it saw no work, saved no version and moved nothing out of the way. `withDocBlock` answers those rules as if the template were there, for an update with a panel to draw. It wraps what `update-plan.ts` and `update-apply.ts` pass in, and leaves `doc-panel.ts` as it is.

**Trap: one read per run.** The template is built inside the update, so its page is read again (`rereadAfter`): the run answers every lookup from one read of the file, and the panel would still find no template.
