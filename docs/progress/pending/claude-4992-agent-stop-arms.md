## (2026-12-14) — Agent Stop: arms for the real update's and style guide's boundary reads of a person's Stop (#5147)

A test gap left by #4992 S5 (#5146). Tests only: no source moved, so no engine change note and no executor revision.

S5's `#4932 B9 stop/*` arms in `test-agent-link.ts` run a stand-in update, so four wiring lines in `main.ts` were held by
nothing: the agent's update pacing `stop: agentStop.asked`, its `agentStop.took()` after a halt, the style guide's
`agentStop.took()` after a stopped run, and the `agent-stop` case setting the style guide's own stop flag. Each new arm
sends the command through the real agent link (the mailbox snippet, one `agentLink.poll()`, the dispatcher), posts the
drawer's `agent-stop` for its id mid-run, and reads the stored result envelope.

- **`#5147 agent-stop/update`** (`test-run-progress.ts`, the component shim with the three built sets). An agent's
  `update-components` for Divider, its hash from the agent's own check. The Stop lands with the first reading, before
  the first boundary, so the apply halts there (`halted` 0 of 1, `left: ["divider"]`), Divider is untouched, and the
  result reads `stopped: { by: "person", at }`, not ok. The control, `…/update-other`, names another run's id and the
  update writes all 14 members.
- **`#5147 agent-stop/style-guide`** (`test-style-guide-page.ts`, its five-table host, with a mailbox store for the
  section). The Stop lands between tables 2 and 3 and the run stops there (`stopped` 2 of 5), with the same envelope.
  The control, `…/style-guide-other`, reaches table 5 of 5.

The update arm names one def because an agent's `update-components` with no def is `update-file` since #5309, which
reads the Queue rather than the sets the suite built. The dispatcher reads `PRISM3_DEV`, so both sections define it
false, as the release build does.

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- the agent's pacing given `{ progress }` alone: `#5147 agent-stop/update`, and `…/update-other` with it, because the
  unstopped first update already wrote Divider and the control's reads it up to date;
- `if (!panel && r.halted) agentStop.took();` dropped: `#5147 agent-stop/update`;
- the `agent-stop` case no longer setting `styleGuideStop`: `#5147 agent-stop/style-guide`;
- `if (!panel && result.stopped) agentStop.took();` dropped: `#5147 agent-stop/style-guide`.
