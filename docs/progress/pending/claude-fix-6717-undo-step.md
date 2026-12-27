## (2026-12-27) — An edit after a Prism3 write is its own undo step (#6717)

**What changed.** `guarded` closed only the undo step before a write (#4158), so the write's own step stayed open and a person's next edit joined it: one Cmd+Z took back both. `apps/plugin/src/undo-step.ts` now also closes the write's step, however the run ended. Writes that go around `guarded` close theirs too: Clean up's style-guide tables, the add queue, Docs settings, the History row, the file's id, the record a check keeps in an older file, and `run-code` in a development build.

**Why it waits 300 ms.** The run's last write lands after its result: the panel answers a result with the History row, and the agent link stores the command's result. Closing at once would leave each in a step of its own, and the next Cmd+Z would seem to do nothing. The wait restarts at each later write, and a new run ends it, so Update file's steps still take one commit between them.

**The traps.** A build lets go of the file at its verdict and then watches Figma settle, for seconds on a busy file, so its step closes from there, not from the end of `guarded`. Its quiet re-record of other sets wrote after that probe; it now runs before the verdict. And a build's late end must not commit inside the next build, which `held` covers. Prism3 closed during a run closes that run's step, since nothing can later. An agent's build stores its result only after Figma settles, so that result closes in a step of its own. An edit made during a run still joins it, and splits it in two.

**Known only from a model.** Figma's docs don't say whether plugin data is undone, whether `commitUndo` with nothing open makes an empty step, or how a person's edit joins a plugin's open step (that one was seen live). `undo-shim.ts` says which rule comes from where. The agent link's heartbeat and mailbox writes are left open on purpose: closing them would add a step every ten seconds.

**Not #6340.** An open step takes back more than a person meant, never nothing, so the two differ in cause. Filed on the way: the panel after an undo on purpose (#6720), and whether undoing past an agent's command runs it again (#6721).
