## (2026-12-23) — A spec or usage panel reads each variable's name once and loads each font once (#6122)

**What changed.** Each color row of a spec looked its variable up by reading names from the top of the file's list, once for the
paint and again for the hex, and every text loaded its font again. `host-lookups.ts` now holds both lookups for one draw: names
are kept as they are read, and a font that loaded is not asked for again. The spec panel, the usage panel and the shared Docs
parts use it. Nothing drawn changes.

**Why / what a diff cannot show.** Over the 44 families, on a stand-in holding the Prism3 brand's 1,951 variables, the specs'
name reads go from 2,050,788 to 19,949 and their font loads from 17,088 to 44; the usage panels' from 6,424 to 2,508 and from
3,599 to 124. Every layer of the 88 panels was compared before and after: type, name, place, size, text, paints and font. A
font Figma refuses is still asked for by each text, so a refusal is never remembered as a load.

**For whoever extends it.** Both lookups are made inside a draw, beside the list that draw reads. Kept longer, they would answer
from a file somebody has since renamed a variable in.
