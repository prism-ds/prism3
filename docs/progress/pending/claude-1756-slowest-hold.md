## (2027-01-01) — `slowest`, a closing half for `expand`, and the `hold` delay (#1756)

Q-MH3 A and Q-MH10 A, with the names the owner approved.

- **`slowest`** is 1500ms at Standard, one step past `longest`. The value is a recommendation, asked on the PR. The
  approval said "past `slower`"; the scale already had `long`, `longer` and `longest` past it, and the step exists for
  moves longer than those, so it sits at the end.
- **`expand`'s exit half is timed like its opening**, not one step shorter as the other arriving presets are, so no
  accordion changes speed. `EVEN_EXIT_PRESETS` carries that; three things had to learn it: the R3 check, the editor's
  "exit not shorter" advisory (only a longer exit is objected to), and the exit's default easing role. A brand that
  re-points the opening moves the closing with it, until the closing is set.
- **`hold`** is 2000ms, also asked. It needed its own description: the delay family's fallback sentence was `show`'s.

The agent paste's "motion presets" pass is sliced, the same change #1756's general patterns PR makes: with the new
rows, the one script came within 2,000 characters of its ceiling.
