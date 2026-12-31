## (2026-12-31) — Keep holds "expose properties" turned off on a nested part (#7025)

**The cause.** A nested part can only be exposed once it sits in a component, so the draw collects those parts and exposes them last, after everything else on the variant. That last pass asked only whether the part was exposed yet.
Every other write on a kept part is skipped where it is made, and this one is made elsewhere.

**It was every component with such a part, not the three rows.** The test in `test-hand-edit-survival.ts` asks each of the 23: turned off by hand, all of them came back on with Keep, and with Accept as baseline too.

**What changed.** The pass now leaves a part this run keeps, and one somebody changed while the run was writing. Overwrite still turns it back on.

**It also makes one line true.** A part edited in another way, on a set built before Prism3 exposed that part, is kept whole. The result already said "exposed properties" was kept out there, and the update had written it. Now it stays out.

**What still can't be told:** one turned off, then accepted before #6969. The record has it as built, and a build whose exposure Figma refused leaves the same record. Filed as #7052.

**The trap for whoever re-verifies.** Look at the layer after the update, not at the check: the check named the edit all along, before and after.
