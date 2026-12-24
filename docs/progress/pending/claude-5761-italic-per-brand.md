## (2026-12-24) — Italic styles changes only the added brand that is picked, and the preview draws it (#5761, #6464)

**What changed.** With an added brand picked, Italic styles shows that brand's own choice and writes it to all of that brand's modes (owner decision A). It showed and changed the main brand's. Upright + italic is held there, with a line saying why.

**What a diff cannot show.** The engine ships Upright + italic for the whole file, so a text type the main brand sets to it, such as Prism3's Body, is held whole for an added brand: the engine refuses italic-only beside it, and upright would change the main brand. A list back at the main brand's is unset, as an import writes it, so that brand follows the main one again. The line is DRAFT.

Type's preview drew an added brand's italic text upright, because it read only the file's own setting. The sample, the scale and the styles table now read the previewed mode's (`italicIn`).
