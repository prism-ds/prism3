## (2026-12-22) — Component docs name what ships and mark what doesn't (#4530)

**What changed.** Wording in 11 component defs, and the pages regenerated from them. Checkbox row and Switch row name ToggleButton where they called it "not built yet". List names Select, Menu and NavItem, and List item names NavItem. Every unbuilt component offered as an alternative now says "not built yet". No prop, token, part or axis moved.

**Why the lint missed the toggle button.** `lint-component-docs` read only the three words before "not built yet", so "a toggle button with `aria-pressed`, not built yet" never matched a component name. It now reads the whole clause.

**A new arm for the other half.** An unbuilt name offered as the alternative ("use a combobox", "(a tree)") must carry the marker. The names are typed in the lint, not read from `composition.planned`, and a name that ships fails until it leaves the list. It found one string the issue didn't list: List's "use a table".

**Left alone.** A name used as a setting, such as "the slides of a carousel" or "a toolbar of tools", sends the reader nowhere, so it has no marker. Skeleton's "an empty state" is a pattern, not a planned component.

**Still open on #4530.** Counter says "use a number input" with no marker. Its text feeds a baseline line that #5769 also changes, so it waits for that PR.
