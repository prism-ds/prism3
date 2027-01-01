## (2027-01-01) — Update file keeps and names four more things a person does to an icon (#7096, #7062, #7117, #6979)

**What changed.** Four edits an update painted over, replaced or dropped without saying so. Each was reproduced first.

- **A combined shape set back to the icon's own color, beside a vector (#7096).** The vector still shows the part's color, so what the record held for the icon read the same. The record now also holds each combined shape's color (`Baseline.shapes`), compared only where both records have it. What it held before is unchanged, so a record from an earlier version reads as it did, and there such an edit still can't be told. An icon recolored in its own component is nobody's edit.
- **An icon colored while the update runs (#7062).** What a layer looks like during a run (`stand`) held the words' color inside an instance and not the icon's. It also missed a color set after Prism3 had written the variant: that one stayed, but was recorded as Prism3's, so the next update would have painted over it.
- **A note, an export setting or "Ready for dev" put on a layer while the update runs (#7117).** `mayDrop` now asks for them, whichever choice was made. Overwrite still takes the ones its check listed, and only as they were then.
- **The same on a shape inside an icon Prism3 draws (#7117).** If the drawing changes, that variant keeps its old one and the result says why (DRAFT words).
- **The icon of a variant somebody made in the set themselves (#6979).** The swap property's default isn't moved while such a variant shows an icon that isn't Prism3's, or one of Prism3's that isn't the set's default. It does move where the variant shows Prism3's earlier icon, since no update ever writes that variant and the default would stay on it for good. #7124 does the same for a variant Prism3 built and has no record of.

**What a diff cannot show.** The icon's color is read by value, not from Figma's list of overrides, as #6900 settled. It costs one more search of each instance per look: 57 a variant on Search field, whose variants hold four instances.

**Not covered.** A note on an icon's own shape can't be listed before the run, since only Figma's import can say which drawings change. Nothing here ran in Figma.
