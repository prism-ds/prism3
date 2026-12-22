## (2026-12-22) — prism3-build-ui is a short entry and seven reference files, and an entry file has a cap (#5164)

**What changed.** `skills/prism3-build-ui/SKILL.md` was 572 lines (44,564 bytes), read whole on every task. It is now a 104-line entry (7,424 bytes): the intro, a task table, "Say what you can't build" and the four layers. The rest sits beside it, read when the table says: `rules.md` and `finish.md` on every build, and `controls.md`, `habits.md`, `code-output.md`, `map-raw-values.md` and `mcp.md` for their tasks. Item 1 of #5164; follows the split of prism3-build-component (#4442).

- **Moved, not rewritten.** A script moved whole blocks and compared the old lines with the new files as a multiset. Eight pointers changed: each pointed "above" or "below" at text that now sits in another file. The new text is the entry's "What to read, and when" section, a two-line header in each reference file, and two headings (wording DRAFT for the owner).
- **What a task reads.** The entry, `rules.md` and `finish.md` are 25,493 bytes, 43% less than before. A task that needs all eight files reads 47,078 bytes, 6% more.
- **`lint-skills.ts` check 13, the entry cap.** A `SKILL.md` over 120 lines or 10,000 bytes fails by name. The four skills still in one file are admitted by name in `NOT_SPLIT`, with no cap until they are split; an admission fails once its entry fits.
- The two owner rules about shadcn/ui, Tailwind and plain CSS (#4635, #5117) are now held to "Rule 3 in code" in `code-output.md`. `test.ts` reads the whole skill, and the flush hit-area browser check reads `controls.md`.
- **A control height is a floor in code** sits in `rules.md`, which every build reads. It first moved to `controls.md`, whose row in the task table named only some of the controls it covers (#5749 review). `lint-skills` now holds the rule to `## Rules`, and the table to send every build to `rules.md`.

### Traps for whoever re-verifies

- **The agent-adherence pin did not move,** so its packets still carry the one-file skill. A later pin would put only the entry in C1, and the packet forbids opening other files. `tools/agent-adherence/README.md` says what to change first.
- An agent that reads `prism3://skills/prism3-build-ui` from the bridge gets the entry alone. Each other file is at `skill://prism3-build-ui/<file>`, which the entry says.
- A cap on the entry says nothing about how much is read after it.
