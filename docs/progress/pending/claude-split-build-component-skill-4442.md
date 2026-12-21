## (2026-12-21) — prism3-build-component splits into a short entry and three packs (#4442)

`skills/prism3-build-component/SKILL.md` was 980 lines, read whole at every step. It is now a 96-line entry (the intro and its owner rules, the order of operations, the gates, and the "Before you finish" checklist) plus three packs beside it, each read once at its step: `api-and-anatomy.md` (§0, §2, §3, §4, §6) before the def's parts, props and nesting; `styling.md` (§1, §5, brand settings) before the bindings; `verification.md` (§7, §8) before the gate run. Item R-6 of the Components triage (#5483), part of #4441.

### What changed

- Move only. Every line of the old file is in exactly one new file, unchanged, and each rule stays in the same paragraph as its reason. A script compares the lines of the old file with the new files as a multiset (blank lines ignored): nothing lost, nothing changed, and the only new lines are the entry's "Order of operations" section (wording DRAFT for the owner).
- Section numbers are kept as headings in the packs, so every `§N` reference still names one section. The entry says a section number names that section in whichever pack holds it.
- `lint-skills.ts` check 12, PACKS: the reference scan runs over every pack under its own name; the opt-in checks (coverage, stated defaults, lever kind) and the owner rules read the entry and its packs as one text; a pack the entry does not link with a Markdown link fails as `unlinked pack` naming the pack, and a link to a pack that is not there fails as `missing pack`. The two sides are independent: packs come from listing the folder, links from the entry's text. The wiring floor now counts entries plus packs.
- `lint-naming.ts` reads the whole skill (entry and packs) for its §6 agreement and copy counts; §6 now runs to the next section heading, since §7 sits in another pack.
- `test.ts`: the #4182 and #4183 arms read the whole skill; the #3397 caret arm reads `styling.md` by name.

### Traps for whoever re-verifies

- A new section added to the entry is read by every gate; a new pack file is scanned too, but fails until the entry links it.
- MCP (`skills/get`) already serves every file in a skill's folder, so the packs reach a connector user with no server change.
- `docs/inventory/surfaces.*` cites `SKILL.md:111`, a line number from an older snapshot; the inventory is a dated record and is left as written.
