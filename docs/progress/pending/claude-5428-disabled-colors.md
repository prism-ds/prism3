## (2026-12-16) — Studio: a brand picks its disabled colors on Color › Interactive (#5428)

The owner's decisions of 2026-12-16 on #5428, built: the disabled colors get their own section on the Interactive tab, below Links, and Color › Contrast's Disabled section links to it.

### What changed

- **Disabled colors**, a new section on Color › Interactive below Links. It has one override row per page disabled role: Fill, Text on fill, Text, Icon and Border (`DISABLED_ROWS` in `state/interactive-input.ts`). Each row is the page's usual step picker over the neutral ramp. A pick writes `overrides[mode][role]`, and Return to Auto clears it. Each row is rated against its role's floor, as every row is. Its description is the shared `DISABLED_DESC` (Q23), so it has no inverse rows.
- **The follow mark.** While Text on fill has no override, its Auto reads "… · follows fill" and carries `data-follows="disabled.fill"`. The engine picks it against `disabled.fill`, overrides included. The Border row has no follow mark, because since #2750 the engine derives the border against the page, not from the fill. Whether it should follow the fill is held for the owner (comment on #5428).
- **Kept below the floor.** The engine keeps an override that the reduced floor later passes by, and the row shows it with the below-floor mark. Studio does not refuse it.
- **The Contrast link.** Color › Contrast's Disabled section ends with a line, "Disabled colors", whose value counts the colors picked in the previewed mode. Its button opens Color › Interactive on the section, with focus on its title. It is navigation, so a derived mode leaves it usable (RX1 A).
- **The preview.** The Interactive preview draws the shared Disabled section below Links, so its sections still match the levers one for one (Q23).
- All new copy is DRAFT (#5428) for the owner: the section title, the row labels, "follows fill", and the Contrast line's label, value and button.

### How it is held

- `test:chrome` section 19 has a new #5428 arm. It checks that the five rows are drawn in order, which row follows, and the pick and Return to Auto for each row against the persisted `overrides.light[role]`. It checks that a Text pick is kept below a raised floor, with the mark, and that the Contrast line counts picks and lands on the section. The Q51 and Q23 literals now list Disabled colors and the preview's Disabled. The "every row is a listed role" arm lists the five roles.
- Mutation: `writeInteractiveRow` skipping `disabled.border` fails `#5428: the Border row's pick writes overrides.light["disabled.border"]`.

### Traps for whoever re-verifies

- `disabled.icon` does not follow `disabled.text`. The engine's icon twin carry (`withIconTwins`) matches `text.` followed by a segment, and `disabled.text` has none, so the Icon row is its own row.
- The landing scroll is eased, so a check must wait for the section to reach the pane's top. A check that reads the position at once sees it mid-scroll.
