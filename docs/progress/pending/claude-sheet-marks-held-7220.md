## (2027-01-01) — A specs sheet measures only the layers its drawn variant has (#7220)

Drawing Textarea's sheet ended in "2 of its values or measurements could not be drawn", on a component nobody had edited. The
Measurements drawing shows the default variant, which has no footer. A row of the spacing data speaks for several variants and can
name a layer one of them lacks, so the plan asked for the footer's top padding and its gap, and the draw counted both as missing.

The plan now asks for the measurements of the layers the drawn variant has. The right-to-left pair already did; it uses the same
rule now. Of the 78 components we build, one other had the fault: Field message, with one value. A new suite builds all 78 and
holds each measurement to a layer of the variant drawn.

The sheets look the same. Only the warning goes, so none reads as out of date.
