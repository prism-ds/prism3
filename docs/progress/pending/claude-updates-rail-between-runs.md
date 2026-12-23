## (2026-12-22) — The run rail stays up between runs, and the brand switcher keeps its icon's width (#5823)

**What changed.** The narrow rail stays about a second after its run ends, as it last read, with Stop unavailable. A run that starts in that time takes it over with no wait, so a series of agent runs shows one rail: the page keeps its width and focus in the rail stays put. In small windows the top bar's brand switcher now never goes under its icon's width; when the row can't hold that, it wraps. Both are owner decisions of 2026-12-22 on #5823, from the review of the rail's PR.

**The cause in the top bar.** The bar's last fit step, `trim`, gave the switcher whatever the row had left, with no least width. At 380 with the rail that was 1 px, so its chevron was drawn under Reset. `main` did the same with no rail at 320. The least width now sits on the switcher itself, so every tier and step has it.

**What a diff cannot show.** The least width is 34 px at the narrow tier, the chevron alone. At 420 with the rail the switcher is 41 px and the row stays whole. A larger floor would wrap the row there only while the agent's busy mark is drawn, so the page would move down and back between runs. The switcher also takes nearly all the free space in that step (`flex: 1000`, up to its whole name), because an equal split with the spacer cut a name that had room after a wrap.

**A trap.** During the stay there is no run to draw, so the rail isn't repainted: its last drawing is kept as it is. The drawer opened in that time ends the stay. The read after open (#5190) is not a run: its end still takes its rail at once.
