## (2026-12-23) — The rest of the component notes in part 1 say what to do in code (#6030, #6031, #6032, #6033)

**What changed.** The remaining rows of review 9 (#5976) for the Button family and Link, the fields, the choice controls, Slider and Counter. Wording is DRAFT, pre-approved. The four worst rows are in their own PR.

**Each sentence was built in Chromium first**, and the build changed four of the review's drafts:
- `aria-invalid="false"` until validation was drafted for a select. Chromium reports an untouched required checkbox as invalid too, so Checkbox.Row says it as well.
- "Convert Arabic digits" reads two ways, because 0 to 9 are Arabic numerals. The note says Eastern Arabic digits, as CardNumberField's record does.
- "A summary that takes focus is not also a live region" was left out. #1712 decided that the summary is the region that announces, and #3943 owns that text.
- The neutral button's contrast line is shared by all three colors, so its correction is too.

**Where a sentence sits.** `get_component` serves props and not the accessibility block, so a rule about a prop is in that prop's description, in plain text: the register test (#2714) allows no code span there.

**Locked native inputs cancel the click.** On a native switch, ignoring the press or canceling `change` still flipped it on Space and on a label click, and ArrowDown still moved a native radio. Canceling the click held all of them, and the switch kept focus.

**Left for the owner, unchanged.** Social links on a dark page, Code input at 320px, the Segmented control pill in high contrast, a `surface` prop on the brand buttons, and a read-only Tag.

**Traps.**
- `anatomy.codeOnly` in Toggle button and Tag still allows an inset box-shadow for the selected outline. It is maintainer-only, and editing it moves every member's plan digest.
- With "typing moves the thumb once the entry is in range", typing 999 into a maximum of 200 passes through 99, so the thumb stops at 99 while the field shows its error.
- Longer notes can cost an agent a brand's values. Button's took its `get_component` answer past 25,000 characters, and the values were the next thing left out. The motion goes first now (#6284), and `mcp-test.ts` holds the values for every component in four modes.
