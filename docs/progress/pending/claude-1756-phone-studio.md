## (2027-01-01) — Studio sets and previews a preset on phones (#1756)

The second half of Q-MH7 A, after the engine and the stylesheets. Its look and words are DRAFT, asked on the PR.

- **On phones is a disclosure in the preset's own row, built like Exit**, not a second list of presets. A brand sets one or two of
  these, and beside the preset's own timing a person sees what the phone departs from. The chosen tile on the first view only says it.
- **The stage has no rule of its own for phones.** `motionOnPhone` swaps in the presets as the engine resolved them, and the stage draws
  that motion as it would any other. Both sides of Compare take it, so "was 300ms" still marks what an edit changed.
- **Phone with Reduced motion** plays a preset that is on a spring elsewhere on its default curve, not the phone's, as the stylesheets do. Keeping
  the phone's curve there was built and dropped (#7201): it took a new exported file and rule for a 100ms fade.
- **An edit says which form plays.** One made for phones turns Phone on; any other preset edit turns it off. Otherwise an edit could
  change nothing on the stage, and read as not working.
- **The Phone switch is drawn only once the brand, or what it is compared with, sets a preset for phones.** Until then it would do nothing, and in a panel 380px wide its
  row pushed the scene out of view, which `#5484`'s check caught.
- **A preset's Reset keeps focus in its own row** (from review). The button goes once it is used, and the page's rule for a control that went
  puts focus on the next one like it: another preset's Reset, which a second Enter would use. The preset's own Reset had the same fault.
- **No phone pick can leave a brand the engine refuses.** The pickers offer no spring, and the engine drops a preset's own spring where a phone
  slot replaces it. So the write needs no rule for the pair, as the preset's own slots do.
