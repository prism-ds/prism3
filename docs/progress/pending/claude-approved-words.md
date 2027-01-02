## (2027-01-01) — Approved wording: the suggested rows and the word-pair picks

**What changed.** Strings the owner approved (as passed on to the lane) are applied in Studio, the plugin, the engine's
messages and descriptions, the public guides and pages, and the skills, with one name for each of the paired terms. Engine
{{ENGINE_VERSION}}.

**Why / what a diff cannot show.** Rows that touch a file the component executor reaches were left out, because any code
change there needs an `EXECUTOR_REVISION` bump, which this PR does not carry; `lint-executor-revision.ts` names them.
Studio's plain-words card (`apps/studio/src/state/messages.ts`) tells engine refusals apart by their wording, so a
reworded refusal moves its pattern too, or the card falls back to "Details says why." Words that changed after the
2026-12-31 inventory were not covered and are unchanged.
