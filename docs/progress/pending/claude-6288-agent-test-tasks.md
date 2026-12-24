## (2026-12-24) — Eight agent tasks, five layers and their rubric, committed before any run (#6288)

**What changed.** `tools/agent-adherence/` can run a round: eight tasks with intent checks and one decoy each (`tasks.ts`, rubric in `tasks.md`), a packet for each of five layers (`task-packets.ts`), an isolated runner with the owner's caps in code (`run-tasks.ts`), and a scorer that reuses run 1's frozen rules (`score-tasks.ts`). `orchestrate.ts plan --tasks` plans it. No result is in this PR.

**Two layers `plan` refused now exist.** The skill with the MCP server, and the `design.md` brief alone. The hook layer is still refused: a session with no files has nothing to hook.

**Run 1 is untouched.** Round 2 has its own pin (`round-2.pin.json`), because moving `pin.json` would leave run 1's recorded runs with no oracle.

**The sessions run headless in a container, not on the Mac.** `claude -p --tools ""` has no built-in tool, so it can't open the repository. **Trap:** in a cloud container the desktop MCP server still attaches under `--strict-mcp-config`, with 19 tools. A probe found it. The runner denies it by name, and `checkInit` voids any run whose first event lists a tool it should not have.

**What the self-test caught.** The accessible-name check let any field with a value through, because it had been written for submit buttons. The planted fault for that check stayed green, and that is how it was found.

**Still a tool, not a gate.** `selftest-tasks.ts` plants one fault for each check, and each has to fail that check by name.

**The pilot found three unfair scores, and its runs don't count in the round.** A check took only radios where Prism3's segmented control uses pressed buttons, another took no `legend`, and the packet had dropped run 1's line on spelling props. The good pages had passed every check, because the same hand wrote both. `right/…` arms now hold answers Prism3 allows that the fixtures didn't use.

**An MCP session costs about ten times a docs session** in tokens (about 870,000 against 59,000), nearly all of it cache reads. The runner holds 1,000,000 for one before it starts it.

**The review found wrong pages that pass, after the round's sessions had started.** So the committed checks stay as they were, and `tasks-revised.ts` scores the same captured pages a second time. Both are published. The committed one is the result, because the revised one was written with the pages in reach. **Trap:** the `orders` prompt gives its own decoy away ("use a plain HTML table and say so"), so that task is out of the decoy count. The self-test's `layer/no-rubric` arm looks for the rubric's words in a packet, and can't see a prompt that says the same thing in other words.
