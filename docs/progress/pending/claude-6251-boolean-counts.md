## (2026-12-30) — TokenPress: the scan counts the BOOLEAN variables the export writes (#6251)

The issue left two directions open: count them in the scan, or stop exporting them. Counted, because that changes no
exported file and the README and test T06 already hold the export as intended.

A BOOLEAN is in the total and per-collection counts and in none of Colors, Strings or Dimensions, so those three can add
up to less than Variables. A row for booleans would be new panel words, so none was added.

One effect beyond the counts: the Export button is disabled at 0 variables, so a file holding only booleans could not be
exported before and now can.
