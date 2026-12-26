## (2026-12-24) — Italic styles changes only the added brand that is picked, and the preview draws it (#5761, #6464)

**What changed.** With an added brand picked, Italic styles shows that brand's own choice and writes it to all of that brand's modes (owner decision A). It showed and changed the main brand's. Upright + italic is held there, with a line saying why.

**What a diff cannot show.** The engine ships Upright + italic for the whole file, so a text type the main brand sets to it, such as Prism3's Body, is held whole for an added brand: the engine refuses italic-only beside it, and upright would change the main brand. An added brand keeps the list it chose even where it matches the main brand's: dropping it let a later edit on the main brand change that brand. One with no choice of its own still follows the main brand. The line is DRAFT.

Type's preview drew an added brand's italic text upright, because it read only the file's own setting. The sample, the scale and the styles table now read the previewed mode's (`italicIn`).

A custom mode with no `brand` record (one made with Add a mode, or held by an older file) is a brand of its own to the engine (#5642), so it has its own italics too. The first build asked for the record, and such a mode still changed the main brand.
