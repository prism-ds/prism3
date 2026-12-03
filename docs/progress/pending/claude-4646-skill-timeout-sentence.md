## (2026-12-02) — The prism3-bridge skill says a long run can end, timed out (#4646)

**What changed.** #4798 added the hung-run sentence to `figma_run`'s description, right after the approved long-run line, and left the `prism3-bridge` skill without it. The owner's decision of 2026-12-02 (on #4798) puts the approved sentence, word for word, where the skill covers long runs: "The run ends, timed out, if the plugin sends nothing for it for timeoutMs plus the bridge's grace." It sits in the same place in both: on the long-run line, after the long-run sentence, separated by one space. So the skill's long-run line is still a substring of `figma_run`'s description, and the shared note stays identical.

**Why on the same line.** `skills/bridge-note` reads the skill's body as the served note, then exactly two lines: the long-run line and the save line. Appending the sentence to the long-run line keeps that shape and keeps the check "`figma_run` carries the skill's long-run line word for word" meaningful, now over both sentences. A third line would have needed a new slot in the test and broken the adjacency `figma_run` has.

**Generated surfaces.** `emit-agent-reference.ts` reran with no change: `commands.json` lists each served skill by URI and source path, not by its text. A `patch` change note, since the skill is served over the bridge and no artifact moves.

**Tests.** `apps/plugin/test-agent-bridge.ts`: `skills/bridge-note` now wants the long-run line followed by the hung-run sentence (`HUNG_LINE`, still written by hand, now declared once and shared with `figma_run/hung-line`). Mutation, failing by name: the sentence dropped from `SKILL.md` → `skills/bridge-note`.
