## (2026-12-22) — The Updates button is black and says only what waits (#5866)

**What changed.** The plugin's Updates button is black at all times, with its count in a solid circle. The refresh arrows, the corner dot, the spinner and "Updating · 3 of 7" are gone: a run, a person's or an agent's, changes nothing the button draws, and only its accessible name follows it. "Done" or "Failed", with its mark, takes the count's place until the result is seen, for an agent's run too. These are the owner's decisions of 2026-12-22 on #5866, PR 1 of 3. They replace #4992's busy label and count, #4999's arrows and white fill, and #5251's dot and plain-text count.

**Why the number sat high.** The bar's hairline left 55 px for 32 px controls, so in a wide window every control started at y = 11.5. The browser rounds text to whole pixels there but not shapes, so the digits moved up inside their circle: 9 device px of circle over them and 11 under. In a small window the bar has other padding and the number was already centered. The bar now matches its hairline at the top, so its controls start at 12. The badge also trims its box to the digits' own top and baseline (`text-box`), so a face with other metrics centers them too.

**A trap.** The plugin reads the file back at every opening, and History counts that clean read as a result nobody has seen. It only drew a green dot before. With the word in the count's place, the button would have said "Done" at every opening and hidden the count, so a clean read-back never gives the button its word (`HistoryState.word`). A failed one still does.

**What a diff cannot show.** At 380 px the bar still wraps to two rows during an agent's run, as it did before. That goes when the Agent switch leaves the bar (PR 2).
