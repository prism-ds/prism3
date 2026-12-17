## (2026-12-16) — Text button hover moves to Color › Interactive, and its Text rows follow it (#5480)

**What changed.**
- **The preview.** Studio drew the text button with the outline wash at hover and pressed for every brand. The engine keys that wash only under `buttonTextHover: fill` (#2324); under `text`, the default, a file built from the same brand changes only the ink. The shared `interactiveSection` (`apps/studio/src/preview/sections/interactive.ts`) now takes the setting as `textHover`. Its Text and Inverse text rows draw the outline wash at hover and pressed only under `fill`, and never a fill at rest. Its three callers (the Style guide, Color › Interactive, Color › Contrast) pass the brand's value.
- **The control (owner decision, option 1).** Text button hover moves from Components › Button into Color › Interactive's settings card, under Hover fill and Wash opacity. The card that draws outline and text hover now owns both, so its title, lines and preview always agree with the one control. It is still one lever, `buttonTextHover`, with no engine change.
- **The copy, approved by the owner (Q5480.3 A, Q5480.4 A, Q5480.5 A, 2026-12-17).**
  - Each set's hover group is titled "Outline & text hover" under Fill and "Outline hover" under Text & icon only.
  - The line under No hover fill names text buttons only under Fill.
  - Components' read-only line is now "Outline and text hover", with both settings as its value, and still opens Color › Interactive.
  - The group's `data-group` key stays "Outline & text hover" whatever its title says, so its selectors don't move with the copy.

**Test.** test:chrome section `5480` (shard 1) runs these checks:
- It checks that Components no longer offers the control, and that it sits in the Interactive settings card.
- On boot it requires no bound or painted fill on any Text or Inverse text row.
- It picks Fill there and requires each Text row's hover and pressed fill to be the Outline row's own.
- It reads the group title under both settings, then sets Hover fill to None and reads the line under both, against the approved strings typed in the test.

The lever lists in sections 19, 19b and 26, the #2844 count (five Button options), section 30's heading audit and test:smoke's Components chip table follow the move.

**Mutations.**
- Drawing the Text rows' wash regardless of the setting fails `#5480 under Text button hover "text", the preview's Text rows draw no fill …` by name.
- Reviewer B's M2, the old "Outline and text buttons…" line under every setting, fails `#5480 under Hover fill None and Text button hover "text", every set's line reads …` by name.
- A fixed "Outline & text hover" title fails `#5480 under "text", every set's hover group is titled "Outline hover"`.
