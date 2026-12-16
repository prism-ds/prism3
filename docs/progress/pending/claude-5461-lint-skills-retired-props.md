## (2026-12-16) — lint-skills holds the rule that retires isReadOnly, isDisabled and pending (#5461)

`skills/prism3-build-component/SKILL.md` §6 says the older `isReadOnly`, `isDisabled` and `pending` prop names no longer exist and must not come back. No gate held that sentence: #5397 L6's review (#5455) deleted it, and every gate stayed green.

### What changed

- `lint-skills.ts` gains a rule phrase (#5226's register), `build-component: never reintroduce isReadOnly, isDisabled or pending`. It holds the sentence's two load-bearing clauses inside `## 6.`. It cites #1328, where the skill first wrote the rule, and the L5 audit's finding 9.

### How it is held

- Mutation: deleting the sentence from §6 fails `#5226 build-component: never reintroduce isReadOnly, isDisabled or pending`, by name.

### Traps for whoever re-verifies

- The phrase holds the words, not the advice (the register's own limit). A reworded sentence that still forbids the names has to update the phrase in the same diff.
