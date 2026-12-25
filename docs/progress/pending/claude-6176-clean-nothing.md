## (2026-12-24) — Clean up no longer says nothing is stale above rows it offers to remove (#6176)

**What changed.** "Nothing stale in this file." and "Nothing to remove." are left out while Clean up lists anything to remove. They answer the check of styles and variables alone, but read as if they spoke for the whole file.

**What a diff cannot show.** This is option A on the issue, with no new words. Usage panels, specs and style-guide tables are counted apart from that check, so its answer can still show for a moment before a count lands.
