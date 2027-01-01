## (2027-01-01) — A motion preset can play another step or curve on phones: engine and stylesheets (#1756)

Q-MH7 A, row 9 of the plan on #1756. Studio's control is the next PR.

- **The setting is its own map, `motionPersonality.phonePresets`, not a slot inside `presets`.** Studio's Feel decides who owns
  `presets.move` by reading its slots, and a phone slot there would have made every brand's `move` its own.
- **The phone's slots are laid over the brand's own and the preset is resolved again**, not patched. So the reduced twin and a
  closing half the brand hasn't set follow the phone opening by the rule that already holds on desktop, and any later change to that
  rule (`expand`'s closing half, #7149) reaches phones with no code here.
- **It rides the phone file the type sizes use.** The tree marks each slot that differs (`$extensions.prism3.phone`), and
  `buildMobileMedia` writes it as an alias. An alias follows the theme it is read in, so no mode needs its own phone file.
- **The web themes hold literals, so they need one rule more than the token CSS.** There, `duration-reduced` is a name that a phone
  re-points and reduced motion reads. The themes need a last rule under both queries for a phone step whose reduced time differs.
- **A trap the brand gate caught:** a preset can hold the same time in every brand and a different one on a phone. Its
  `-transition` was then never restated on a nested `data-brand`, and kept the outer brand's. `buildBrandScope` follows the phone aliases now.
- **The agent file says it in the preset's own entry**, not in a new field. A new field takes a format number, which
  would have changed every brand's file, and the setting's promise is that a brand without it gets the same bytes.
