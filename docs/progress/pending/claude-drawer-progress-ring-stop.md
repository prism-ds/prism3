## (2026-12-29) — A bar with no count moves, the closed drawer's ring is 24px, and Stop rests on a run's last item (#5844, #6779, #6714)

Three owner decisions of 2026-12-27, in one PR.

- **#5844.** `.p3-op-prog:indeterminate` moves a piece 30% of the track, once a `motion.duration.sweep` on the calm curve,
  as Prism3's Progress does. It is held still in the middle under reduced motion, which the owner asked for here, where
  Progress itself only slows. The closed drawer's ring turns a 30% arc the same way while it has no count.
- **#6779.** The ring is 24px. The sideways line is gone: the clock stands upright under the count, an agent's run adds
  its mark and "Agent", and what is running is the tooltip and is said as each one starts. The drawer's two buttons
  draw `arrow-bar-to-right` and `arrow-bar-to-left`.
- **#6714 B.** Stop is unavailable, and keeps focus, once a press would skip nothing. The host reads it between steps,
  between sets and before the update's first write, so that is the last step on its last set, or a step it never
  interrupts. Ticked size or icon removals run after the sets and read Stop themselves, so an update with either ticked
  never counts as on its last item. Sizes are removed before the sheets are drawn, so a ticked size stops counting once
  drawing starts; ticked icons are removed after, so they count throughout.
- **What review found.** Drawing usage sheets reads no Stop, and only the final sheet said so, which gave Stop back in the
  middle of a run for a press that did nothing. Cover was counted with the steps Stop never interrupts, but its check and
  its apply both read Stop. It now rests when the host's readings say finishing, and the cover-only apply posts that
  reading, which it did not before.

**The trap:** an agent's update readings don't say whether they are the check or the write, and only the host knows
whether style guide tables follow. So the dispatcher says `last` itself, to the panel alone; the agent's `progress` is
unchanged. A shorter window also showed that the taller rail pushed Stop out of view at 200% zoom: the middle column
now gives way first.
