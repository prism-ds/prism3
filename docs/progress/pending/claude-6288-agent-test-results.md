## (2026-12-24) — Round 2 of the agent tests: eight tasks, five layers, 40 runs (#6288)

**What changed.** `tools/agent-adherence/runs/round-2/` holds the recorded round and its pilot. The runner's token cap is 11,000,000, by the owner's decision on #6288.

**The result, as committed.** Passes out of 8: nothing 0, `design.md` alone 0, docs 1, docs and the skill 3, the skill and the MCP 0. The skill's runs met all 50 checks and fell for no decoy.

**The MCP layer's 0 is mostly our own specs.** Of its 25 raw values, 17 are what the server or the skill tells an agent to write: a letter-spacing role that rule 2 forbids (#6303), and sizes no token holds. Don't read it as "the MCP makes agents worse". What it shows is that the MCP added nothing these checks can see, at eight times the skill's tokens.

**Trap: one run a cell.** The pilot and the round ran `settings` twice with one line different in the packet. Raw values went from 12 to 44 with the `design.md` alone and from 9 to 2 with docs. A gap of one or two tasks between layers is noise.

**Trap: a scorer built from one layer's documents penalizes another's.** The revised list of sizes a spec states was typed from the component docs. The MCP's contracts state more of them (120px for a field, 32px for a counter's value), and those still count.

**Trap: a saved page isn't a document.** `lint-layout-claims` read the agents' messages as Markdown and took `[…](input.value)` in their JavaScript for a broken link. Round 2's messages are saved as `.txt`. A record isn't edited to please a gate.
