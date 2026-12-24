## (2026-12-24) — prism3-motion and prism3-build-screens are short entries with reference files (#5164)

**What changed.** Two more skills follow the split of `prism3-build-ui` (#5749), and both leave `NOT_SPLIT`, so `lint-skills` check 13 holds their entries to 120 lines and 10,000 bytes.

| Skill | Was | Entry | Beside it |
|---|---|---|---|
| `prism3-motion` | 430 lines, 29,059 bytes | 97 lines, 7,115 bytes | `rules.md`, `tokens.md`, `recipes.md`, `choreography.md` |
| `prism3-build-screens` | 204 lines, 13,069 bytes | 111 lines, 6,687 bytes | `theme.md` (step 2), `compose.md` (step 3) |

**What a task reads.** One plain change, such as a hover, reads the motion entry and `rules.md`: 15,885 bytes, 45% less. A dialog also reads `recipes.md`: 23,149 bytes, 20% less. A code screen still needs all three build-screens files, about 6% more than before, but each arrives at the step that uses it.

**Moved, not rewritten.** A script moved whole sections and compared the old lines with the new files. Four pointers changed, each of which said "below" or "above" about text now in another file. The new text is each entry's table and each reference file's header (wording DRAFT for the owner).

**`lint-motion-literals.ts` read only `SKILL.md`** for the recipes and rule R7. It now reads the whole folder, entry first, and its one allowance (WCAG's five seconds, in R8) moved to `rules.md`.

**Left.** `prism3-rebind` and `prism3-theme` are still one file each.
