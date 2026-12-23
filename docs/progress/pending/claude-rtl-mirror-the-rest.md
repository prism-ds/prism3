## (2026-12-23) — Every component part that sits at a start or an end says how it mirrors (#5657, #5540, #4321)

**What changed.** The last 32 parts that held something at a start or an end and said nothing about right-to-left text now say `reverses`. That is the 23 left of #5657's 29, and nine found later by #5877's stricter rules. List item's note puts its marker at the inline start (#5540). Each glyph, icon slot and nested part's `mirror` is now checked one by one (#4321).

**Why / what a diff cannot show.**
- **None of the 32 is a `never`.** The two that hold numbers were read on their own. Slider's milestones follow the track, whose minimum is at the right. Pagination's page 1 sits beside Previous, as its note already said. Only the order turns around; the digits don't.
- **Code input's column mirrors and its row of cells doesn't.** The cells line up under their label at the right, as Card number's digits do (Q-RC3 A), and stay in order.
- **Banner's body row wraps, and Figma has no reversed wrap.** On one line the link sits to the left of the text, which is right. If it wraps, the link lands above the text. Asked on #5510; Tag group already has the same limit.
- **`entry` in the four text fields is still unstated, on purpose.** `reverses` puts the caret of an empty field at the right, but in Card number and Password it also moves the caret after the value to the left of digits that read left to right. One value can't say both. No focused right-to-left member is built yet.
- **The list of silent parts is gone from `test.ts`.** The check now expects none, so there's nowhere to park a new one.

**Trap for the next step.** Complete mirror data doesn't put a component on the list a brand can ask for. That still takes a row in `RTL_CHOICES`, its name in the schema and a check of what it nests.
