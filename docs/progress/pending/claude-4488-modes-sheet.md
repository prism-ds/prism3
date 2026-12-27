## (2026-12-25) — One look for Docs: the Modes sheet (#4488, PR 5 of the brief)

**What changed.** Every color role in every mode and brand, on one sheet. With PRs 3 and 4 this is the release the brief asks for.

**What a diff cannot show.**
- **The brief drew this sheet from the data, not the file.** In a file, a brand isn't a mode of the color collection. It is a mode of the
  hidden `brand` layer, which holds each role once for each color mode. So a column needs two pins, and a value has to be resolved with both.
- **Two bugs came out of testing on a file Apply Theme wrote.** The committed emissions, which every earlier sheet test used, hold one brand
  and print a tint as a flat color. A real file holds a tint as `{ color, opacity }`, which read as "—", and a role's name ends the path of
  four hidden variables too, the first of which is Light's. `themedFile` in `docs-shim.ts` is that file, for the next one.
- **The part carries the pins.** Eight pins a row would be 520 host writes for 65 roles. An instance takes its component's, as `pinRows` found.
- **Adding a brand or a mode changes the part's pins,** so rows drawn before read as edited until the next run draws them (#6500).
- **`test-style-guide.ts` counts every table,** and its file has four modes, so most of its totals moved by one.
