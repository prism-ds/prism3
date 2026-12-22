## (2026-12-22) — The icon size scale is renamed: 16px is `2xs`, 18px is `xs` (#4017)

**What changed.** `icon.size.xs` was 16px and is now 18px; the 16px step is `icon.size.2xs` (owner decision 2026-12-22). Every def bound to `xs` moves to `2xs`. Icon's and Spinner's `size` follow the tokens, so 16px is `2x-small` and `x-small` is 18px. `CONTRACT_VERSION` 18.3.0 → 19.0.0, `COMPONENT_CONTRACT_VERSION` 7.1.0 → 8.0.0, no `EXECUTOR_REVISION`.

**What a diff cannot show.** This is the first rename whose old name stays in use, and each mechanism assumed the opposite. `DEPRECATIONS` refuses a live path, so `REASSIGNED_PATHS` is a second register and a new entry in it classifies MAJOR. A match on name alone is right once and wrong on every later run, so both renames read a size: the variable's value through its alias, and the Spinner component's width.

**The case that isn't obvious.** A file can hold the new name beside the OLD variable or component: a hand-made `2xs`, or a build that added `spinner/2x-small` as a missing dependency before any Update ran. Refusing there would still let the write set the old `xs` to 18px. So the old variable steps aside as `xs-16`, and the old Spinner component is kept and absorbs the added one. The merge step had never run on single components: it looked members up by coordinate, and theirs are named `<def>/<value>`.

**Proof.** Every icon size every projected member binds, resolved in the five example briefs and four lever variants (46,971 members, 82,725 bindings), is byte-identical to `main`'s. `apps/plugin/test-icon-size-rename.ts` runs each file state through the panel's executor and the paste payloads and reads ids, and `test-update-apply.ts`'s `spinner sizes` section does the same for the components.

**The paste scripts.** The rename pass ships inside every script, and the new code put a slicing test 12 characters over. Spelling the 15 interactive slots once in the `DEPRECATIONS` table (the entries are unchanged, by the baseline) made each script about 560 characters smaller than before.
