## (2026-12-21) — The long-decimal scan reads every corpus brand's shipped notes (#2288)

**What changed.** Test only. The #2242 scan read the notes of three crafted inputs. A second scan in `test.ts` now reads `$extensions.prism3.decisions` from the built tree of every contract corpus brand and of `prism3`, the default example, which is not a corpus member. An arm fails if any of them carries no notes, so the scan can't pass by reading nothing.

**The failure line shows the number.** Both scans print the matched number with the text around it. The old line cut each note at 110 characters, and a number later in the note did not appear.

**Trap for whoever re-verifies.** Making `n2` and `n4` return their input does not fail the corpus scan: no corpus brand's input has more than four decimals. Use a computed number instead. The gradient note's angle is one only the corpus reaches, since no crafted case declares a gradient.
