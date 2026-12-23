## (2026-12-23) — Password field and Card number field join the right-to-left components (#5510)

**What changed.** A brand can list `password-field` and `card-number-field` in `rtlComponents`. `rtlSets` plans 36 variants of each, so the list goes from 197 to 269. The typed value sits at the right, and the Show button and the card tile at the left (Q-RC3 A). Textarea's definition tells developers to set `dir="ltr"` on the character counter, so it reads "0 / 200" in both directions (owner decision A, on #5877).

**Why / what a diff cannot show.**
- **No rule in `rtl-plan.ts` changed.** Each field needed mirror data for two parts, a row in `RTL_CHOICES` and its name in the schema. The nested label and message are the hidden sets the first seven already use, and the Show button and the card tiles are used as they are.
- **The card tile's `never` is pinned by its own check** (`#4005 fixed glyphs`). Setting it to `reverses` changes nothing in the plan, because the tile is a swap with nothing inside it, so no drawn tree can catch it.
- **"One provider turns off number grouping" was rechecked and stays.** Braintree's current docs still tell the page to turn number formatting off for right-to-left languages.
- **A component refused for missing mirror data now fails `#5510(m)` by name.** Before, `rtlSets` threw inside the test and stopped the suite before it reported anything.

**Trap for the next step.** Property order matters on Card number field too: the reversed row would list the card tile before the leading icon. Its plans carry `propertyOrder`, as Text field's do.
