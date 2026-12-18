## (2026-12-17) — Brand as modes carries a category's weight by place (#5518)

**What changed.** `addBrandAsModes` (`packages/engine/brand-mode.ts`) carried a second brand's weight-role numbers by role name. A mode can't change which roles a category ships, so a category whose roles differed between the two brands drew at the file's role, valued at the second brand's number for that role. Now each category that ships as many roles in both brands pairs them by place, lightest to heaviest in `WEIGHT_ROLE_ORDER` (each list is sorted first, since a brand may author its roles in any order). The file's role at each place takes the second brand's number for the role at that place. A role whose categories disagree keeps the old carry, and `dropped` names it as `typography.weights.<role>`.

**Why now.** The owner's decision of 2026-12-17 on #5384: fix the carry before #5384 lands. #5384 moves Prism3's headings to `max` at 700, so Inter's `strong` stays 600. Under the old carry, adding Aurora to the Prism3 file asked Clash Display for Aurora's `max`, 900, and the build refused.

**What moves today.** No emission. On main every pair of the committed brands either ships the same roles per category or disagrees, so the numbers carried are the same as before. The four pairs with Prism3 now also name the role they disagree on: `typography.weights.default` for Prism3 + Harbor and Prism3 + Aurora, `typography.weights.strong` the other way round.

**Proof.** The arm `#5518 a file whose headings ship 'max' …` builds a Prism3 host with #5384's heading weights, adds Aurora, and checks that the result builds with `max` at 700. Reverting `brand-mode.ts` to main fails it by name.

**Review fix.** The first build zipped the two lists in authored order, so two brands shipping the same roles written `[default, strong]` and `[strong, default]` swapped them: the added brand's regular text drew bold. `rolesOf` now sorts by `WEIGHT_ROLE_ORDER`. The arm `#5518 the same roles in a different authored order …` fails by name without the sort.
