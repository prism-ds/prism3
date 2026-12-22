## (2026-12-22) — Set up file builds nothing only Docs uses until Docs asks for it (#5826)

**What changed.** Set up file no longer builds the style-guide cells, and builds `_Doc-block` only while Docs keeps a usage panel or a spec. The first style-guide run builds the cells it lacks, after its version is saved. The first in-place update that draws a usage panel builds `_Doc-block`, as specs already did (#5412).

**What Set up file builds, and who needs it.** The pages, `_Section-header` and `_Headings` (page headers) and `_Label` and `_inverse-backdrop` (the canvas around a set) serve every file, so they stay. `_Doc-block` serves usage panels and specs. The three cell sets serve style guides.

**"Is this file set up?"** `isSetUp` now asks for the two token pages alone. The setup-incomplete read never lists a cell set, and lists `_Doc-block` only while Docs keeps something drawn from it. A file that has the parts keeps them, and Set up file still repairs a `_Doc-block` it finds.

**A gap this closes.** With Badge, Tag, List Item and Divider in the file and no `_Doc-block`, an update drew no usage panel and asked for Set up file, because only a build made the template (`docBlockLacks` was empty, so nothing waited on it). That was common once Set up file stopped building it.

**Trap.** The template is built inside the update, so its page is read again (`rereadAfter`): the run answers every lookup from one read of the file, and the panel would still find no template.
