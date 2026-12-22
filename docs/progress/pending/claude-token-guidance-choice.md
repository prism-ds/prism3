## (2026-12-22) — Token guidance says which token to pick (#689, #5742)

**What changed.** The owner chose Option A on #689: hold the quality bar where an agent has to choose. Corners, border widths, the focus ring, easing roles, the six elevation shadows and the 44px floor each say when to pick that token and which token its neighbors take. Spacing adds that a component's spec sets the step. #5802 had already rewritten the control measurements, durations and third-tier surfaces on the audit's list.

**Icon sizes are not in this PR.** #4017 is renaming the scale, so their sentences follow that rename (#5741). The test lists them as exempt, and the exemption fails as stale once they are rewritten.

**Where the wording differs from the audit's draft, and why.** The draft gave `radius.2xl` to "a dialog or a large panel" and said "Controls use `radius.md`". No component other than Dialog binds it, and controls split across three corners, so the sentence names a dialog, buttons and fields. A brand's control shape can move the button and field corners, so those sentences say so. `space.*` says "Inside a component, its spec sets this step", because no spec sets a gap between components.

**What the checks compare.** `#689 generic` and `#689 circular` read the committed sidecar against sets typed in the test. `#689 examples` holds each named component to the slot that binds the token, and refuses a component name outside a typed claim. `#689 unused` holds "No Prism3 component uses it" to the definitions both ways. None reads the generator's tables. None can tell whether a sentence is useful.

**Left alone.** The `$description` texts come from `tree.ts` and are also Figma variable descriptions, so none moves and nothing comes due in a file. `focus.ring.offset-field` still says "form fields" there, though only an accordion header and a navigation item bind it.
