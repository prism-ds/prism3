## (2026-12-22) — Checkbox.Group and Radio.Group: an optional description under the label (#5843)

**What changed.** Both groups gain `description`, off by default, built to the brief on #5843 (owner decision A on both questions, 2026-12-22). The component contract takes an additive change for the added prop, which the brief did not list.

**What a diff cannot show.**

- **The description has a box of its own, `descriptionCell`, and does not share one with the label.** Wrapping the two would move the nested label in every file already built. The box's padding is the 4px above and the 8px below, so hiding the box takes the space with it. That is why the switch names the box and not the text.
- **The switch is not on Field label.** Figma cannot hide one property of a nested part, so ten other components would have shown it.
- **The text paints through `indicator`,** the rows' slot for the same job, because the projector's slots are a closed list.
- **The box states `mirror: 'reverses'`.** The right-to-left sets are generated from these definitions (#5510), and their pass aligns the box to the other edge from that field alone.
- **Not checked in a real Figma file.** The stand-in has no placed copies, so it can't show that a placed group looks the same after Update. The steps are in the PR. The screen reader order has not been heard on a real one either.
- **`lint-component-renames` arm C asked for a `slot-text` entry, and one would have been wrong.** The arm reads any new text beside a filled slot as the slot's own sentence moved out, as Banner's was. Here the slot never held a sentence, so the entry would have had Update carry edited slots into the description. `NEW_TEXT_BESIDE_SLOT` in the gate admits the two texts with a reason, and a stale entry fails.
