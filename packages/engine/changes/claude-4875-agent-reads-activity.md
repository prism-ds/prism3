---
engine: minor
---
The agent link's `activity` command returns what the Activity drawer shows (#4875). Each run now carries its causes (why the result is not clean, what stays and what to do), its library publish description, and, for an Update file run, each step with its state, words, lines and causes. A new `running` list names each run the drawer shows in progress, with its phase and progress. The bridge's note, the `figma_status` description and the rebind skill tell an agent to run `activity` after a run the owner started from the panel, instead of asking them to paste it.
