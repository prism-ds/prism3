## (2026-12-27) — One press of Update file is one undo step (#6722)

**What changed.** Owner decision A on #6722. The panel posts a run's parts one by one, and each was its own undo step (#4158, #6717). It now also posts `update-run` as the run starts and after its last record, and `undo-step.ts` keeps one step open between the two. Docs' own button (#6708) starts the same run, so it needs nothing of its own.

**Why the end isn't trusted.** A step left open takes a person's next edit with it, which is #6717 again. So a run with nothing written or read for ten seconds closes its own step, and an end that is late or carries another run's number does nothing. A check between two parts can take longer than that in a large file, so the two reads a run waits on count as activity. The silence is timed in two waits: a thread Figma held past ten seconds would otherwise close the step before it heard the panel's next message, which was already waiting.

**What still makes more than one step.** An edit by hand during the run, which Figma closes the step with. An agent's command between two parts, which keeps a step of its own. Both are tested as they are.

**The host.** `undo-shim.ts` knew only the writes a suite reported to it, so a write nobody reported could sit in a step of its own unseen. `UndoFile` reads the whole file as each step closes, so `test-undo-run.ts` asks only whether the file is as it was. It drives all seven parts over `empty-file.ts`, which needed `liveSets` for an update to find a set on its page. A brand that repeats the one before writes nothing and makes no step: each Theme there takes a new one.

**Not known from Figma's docs.** Whether saving a version closes the open undo step. Each part of a run saves one, so if it does, a run is still several steps. The check in the PR settles it.
