## (2026-12-23) — Contrast themes, the inverse band, and rules only a private record held (#6039, #6038)

**What changed.** The selection controls, the buttons, Menu item, Nav item, Pagination item, Divider, Code input and Counter say what a contrast theme takes away and which system colors put it back. "inverse for a dark or brand-filled band" is gone from the twelve pages that had it: inverse is for a band filled with `inverse.background.primary`, and not for `foreground.brand`. Seven pages gain build rules from `anatomy.codeOnly`, reworded for a reader outside the repo. The wording is DRAFT.

**Where a shared rule lives.** A rule that several pages need is one constant, and each def that needs it lists the constant in `docs.implementation`: `contrast-rules.ts` here, `shared-rules.ts` in the overlay PR. The private notes were not copied across; each published line says what to do and why, in one or two sentences.

**Why / what a diff cannot show.** Each rule was tried in Chromium's emulation of a light and a dark contrast theme, before and after. Off and on differed by 0% of pixels for a radio and a switch, and for a checkbox in the light theme. The brand-color claim is measured in `test.ts` from the resolved colors of the example brands, not quoted. The system colors are the owner's to change: they decide only how a contrast theme looks.

**Left alone on purpose.** Provider marks in a contrast theme (the providers' own rules apply) and Card number field's `dir="ltr"` (#6031 owns it). Two private notes in `menu.ts` and `toggle-button.ts` are wrong, and `codeOnly` text is in each set's plan digest, so correcting one marks every built copy out of date. They wait for a change that rebuilds those sets anyway.
