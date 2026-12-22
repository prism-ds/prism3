## (2026-12-21) — Studio: the disabled on-fill row reads "Label or mark on fill" (#5688)

The owner's decision of 2026-12-21, on Q2 of the review on #5650: in Color › Interactive's Disabled colors, the label of `disabled.on-fill` changes from "Text on fill" to "Label or mark on fill". Since #5650 the role also paints the Slider's bar and thumb, and it already painted the Switch's thumb, so a designer changing "Text on fill" would not expect a slider to change.

### What changed

- **One source line**, the label in `DISABLED_ROWS` (`apps/studio/src/state/interactive-input.ts`). The row's button name is built from it, and the plugin bundles the same file, so there is no second copy. No tip repeated the old label.
- **Search keeps the old words.** The row carries `alsoSays: 'text on fill'`, an optional field on `InteractiveRow` that settings search reads and nothing draws, so "text" and "text on fill" still find it, as "label" and "mark" now do. The role still paints text.
- No token name, value or scope moves, and no engine file changes, so no engine bump.
- The entry of 2026-12-16 (#5428) still says "Text on fill". It records what that PR built, so it stays as written.

### What was left

- "On-fill text", the row label in each button set, is a different string and is not part of the decision. It is not a text-only role either: `interactive.primary.on-fill` also paints the thumb of a Switch that is on. It is flagged to the owner on the PR, not changed.
- "Text on fills is set above.", the Text color description, points at the text on each fill, so it stays.

### How it is held

- `test:chrome` section 19 has a `#5688` arm. It reads each disabled row's visible label and its button's name off the page, against the suite's own literal list, and checks that no label is cut. Before it, the row labels appeared only in the suite's messages, so no check failed when one changed.
- Mutation: the label back to "Text on fill" fails `#5688: each disabled row shows its label`.
- The same section searches "text on fill" and expects the `disabled.on-fill` row and no other disabled row. Mutation: `alsoSays` dropped fails `#5688: searching "text on fill" finds the disabled.on-fill row`.

### Traps for whoever re-verifies

- At a 1280px window the label wraps to two lines, and its row is 47px tall against 40px for the others. At the 480px and 360px plugin widths it fits on one line.
