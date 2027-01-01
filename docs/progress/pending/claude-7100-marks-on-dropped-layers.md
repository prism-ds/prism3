## (2027-01-01) — A note, an export setting or "Ready for dev" on a layer an update drops counts as an edit (#7100)

**The cause.** The as-built record holds what Prism3 draws, and Prism3 draws none of these three, so no difference from the record ever showed one. On a layer that stays, that costs nothing. On one the plan drops, or builds again as another kind of layer, the mark went with it and the check listed nothing.

**What changed.** `editsOn`, the one reading of a variant's hand edits, now asks each layer that goes what is on it (`marksGoing`). A marked one is an edit on that layer, so everything that already follows from one applies: the check names it, Keep and Accept leave the variant whole, and Overwrite removes it. The list in Updates says "Annotation", "Export settings" or "Ready for dev" (DRAFT words).

**What isn't counted, so that no untouched variant reads as edited:** a mark on a layer that stays or is moved, since it keeps its node; one an instance only shows because its own component has it, which is every dev status on one; and one Figma won't read, since it won't on any variant.

**It costs nothing where nothing is dropped.** The file is asked only about layers that go, so a check of an ordinary update makes no more calls.

**Not an executor change.** The executor already leaves a variant whose edited layer it would rebuild. Nothing in what it draws moved.

**Still not seen (#7117):** a mark on a vector inside an icon Prism3 draws itself, when the drawing changes, and one put on a layer while the update is running.
