## (2026-12-24) — `stop-run` says that a check runs to its end (#4994)

**What was wrong.** `stop-run` on a check (`update-file` or `update-components` with no `confirm`) answered `stopping: true`. A check reads no Stop, because it writes nothing, so it ran to its end anyway.

**What changed.** The answer is now `stopping: false`, and `why` says that the run is a check. A test also holds what was only written down before: when a person and an agent both stop a run, its result names the first to ask.

**Also.** The comment about `size-usage` in `agent-dispatch.ts` is back above its own route.
