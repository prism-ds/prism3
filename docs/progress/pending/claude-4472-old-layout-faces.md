## (2027-01-01) — The code nothing reaches since every added mode is a brand (#4472 phase 3 PR 5, #5642 PR 7)

**What changed.** `modeFamilyFaces` loaded each font a mode of `core` holds. `core` has kept one mode since #5875, so the one collection with a font in a mode of its own is
`script`. It is now `scriptFamilyFaces`, which reads that alone. The checks that built the old layout only to call it are gone.

**What a diff cannot show.** #5642 named two suspects. `fillAddedModes` stays: a run still adds modes to `brand` and `type-sets`, and a designer's own variable there takes its
default value (#6156 M02). `writeExtraModes` stays while files hold old modes, as #5642 said. An aliased script cut still falls back to the style's baked cut, which one brand
with its own italic needs. The faces loaded are the same over 75 themes: the five examples, alone and with Arabic, each with an added mode, a dark mode or a second brand of its own font, weight and italic.
