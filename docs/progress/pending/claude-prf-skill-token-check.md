## (2026-12-21) — build-ui skill: look a token up before use, and the token check is required (#5163, #5034 PR-F)

Owner decision Q-C B on #5034: wording plus a CLI check, no redirect list. The `score-consumption` command (#5597) and
the MCP `score_consumption` tool now exist, so the skill can name both.

### The change

- **Rule 1** of `skills/prism3-build-ui/SKILL.md` gains "look a name up before you write it", with its reason (an
  unresolved custom property makes its declaration quietly stop applying, so nothing flags it).
- **The self-check** gains "a task is not complete until the token check passes": run `score-consumption` (or
  `score_consumption`), fix what it names, at most three passes, then list what is still flagged under Unsure. The
  reason for the requirement and the reason for the cap sit beside the rule.
- **`lint-skills.ts`** holds each rule by phrase (two `rulePhrase` arms), so dropping or moving either fails by name.

### Why these choices

- Every rule carries its reason in the same paragraph: a rule without its reason is misapplied.
- The skill names no redirect list, because none exists (Q-C B).
- The export paragraph is untouched; PR-D edits it.
- Wording is DRAFT and pre-approved by the owner.
