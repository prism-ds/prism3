## (2026-12-24) — The agent round's scorer stops marking down pages that follow Prism3 (#6304, #5703)

**What changed.** `tools/agent-adherence/`. The second scoring that round 2 published beside its result is now the rubric, in place, for the next round, and `tasks-revised.ts` is gone. Added since: the contract sizes the MCP serves (120px, 32px), fallback fonts, an `orders` prompt that no longer gives its decoy away, and messages saved as `.txt`. `score-code.ts` no longer reads a color mid-transition (#5703).

**It's committed before any new session.** No round has run on it. `tasks.md` lists each change, and what to do before a round starts.

**One rubric at a time, and round 2 keeps its own.** Holding both versions in the code would mean every later change has to keep the old one working. The scorer refuses a plan from another pin and says to use that round's commit, the one that merged #6403.

**Checked against real pages.** Round 2's 40 pages scored with this version differ from its published second scoring in one run: `booking` with the MCP, whose two leftovers were sizes the server had stated. Nothing else moved. That was a regression check, so its numbers aren't a new result.

**Trap: a quoted generic family is a font by that name.** `"sans-serif"` in quotes matches nothing. `toCss` quoted every name in a list, which never showed, because the base tree has one font per family.
