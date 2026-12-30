# prism3-motion — choreography

Part of the `prism3-motion` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Choreography: when several things move together

A pattern already orders its own tracks. These rules cover what patterns don't: several elements, or
several components, moving because of one change. Left alone, choreography grows by addition: a delay
on every child, a panel that waits for its content, and a person who waits for the interface to finish.

**C1. Cut moving parts first.** Before you give an element its own track, check that the change needs
it. Keep the track that shows what changed and where it went; let everything else take its new state
at once. Each moving part asks for the person's attention, so fewer parts read faster.

**C2. Run the rest in parallel.** What's left starts at the same moment, each on its own preset, as a
dialog's backdrop, panel and content do. Each track keeps its own preset's duration, so they may
end a step apart; don't stretch one to match another.

**Two movements on one element take two layers.** Where one element has to move two ways on two timings,
such as a card that lifts quickly while it grows slowly, nest two layers and give each its own preset:
one carries the first movement, the one inside it the second. One element with one transform can only
follow one curve.

**C3. Sequence only when the order carries meaning.** Two orders do: reading order (items in a list
or grid, first to last) and arrival (room opens before what fills it, as a banner's space is reserved before it fades
in). In a sequence, each element starts `motion.stagger` after the one before it, on its own preset,
without waiting for that one to finish. Everything else runs in parallel (C2).

**C4. A stagger uses the brand's tokens and has a cap.** Siblings start `motion.stagger` apart (R11),
and the last staggered sibling starts no later than one `motion.preset.fade.duration` after the first.
Siblings past that point arrive with the last staggered one, so a long list takes no longer to arrive
than a short one. Both values are the brand's, so the cap moves with its tempo. `motion.delay.*` is
for a tooltip's or a busy indicator's wait, not for ordering.

**C5. Exits are shorter than entrances and don't wait on their children.** Every track of an exit
binds its `.exit` half where one exists (R3), and all of them start at once: a panel closes while its
content fades, never after, and a list leaves together instead of staggering out. The person who
dismissed it has already moved on.

**C6. What the person is working with stays still.** The control they pressed (beyond its own press
feedback), the field they're typing in and the page behind a dialog don't move while the rest of the change plays. The backdrop
dims the page; nothing on the page moves.

Under reduced motion there is no stagger and no sequence: every element arrives at once on its own
preset's `.duration-reduced`, and a chained sequence shows its last step (R12). A scale, slide or travel doesn't play when its element
also fades, or when it's an in-place indicator (the tabs underline, the switch thumb, the segmented
pill, the accordion indicator, a press): the element takes its end state at once, and any fade or
color change still runs. Any other movement, on an element with no fade of its own (a sheet or end
panel sliding in), becomes a fade instead (R7).
