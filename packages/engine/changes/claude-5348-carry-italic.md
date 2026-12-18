---
engine: minor
---
Add brand carries the italic default (#5348, owner A). `addBrandAsModes` now writes an added brand's `typography.italicDefault` into each of its modes' `modeLevers.<mode>.italicDefault` (#5204), where the two brands' lists differ, instead of naming it in `dropped`. The mode's list replaces the file's, so an added brand with no italic default sets the file's italic categories upright in its modes (`[]`). A category the file pairs with `-italic` variants (`typography.italics`), pins a face on (`typography.faces`) or ships no face for stays upright in the mode and is named as `typography.italicDefault.<category>`. A file whose brands set no italic default builds byte-identical. `CONTRACT_VERSION` is unchanged.
