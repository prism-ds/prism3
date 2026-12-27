## (2026-12-24) — A brand whose inverse band names a color the file lacks can be added (#5819)

**What was wrong.** `addBrandAsModes` copied each surface into the added brand's mode as it was. One on a palette the file
doesn't have then refused the whole file, in words about the file's palettes. docs/47 §2.6 says a field the file can't hold is
left out and named, which is what already happens to an override on such a palette.

**What changed.** That surface is left out and named (`surfaces.light.inverseBase`), and the mode takes the engine's default
there. Its other surfaces still come in: a bare step number is always a step of the grays, so it means the same without the band.
