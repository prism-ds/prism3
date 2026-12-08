## (2026-12-08) — Updates drawer S5: agent runs in the drawer, and a person's Stop on one (#4992)

Boards B7–B10 of the owner's direction B (#4932). The approved behavior: an agent's run never opens the drawer by itself, and the top bar's button carries its status (B8). A person can stop it from the drawer, and the agent gets a "stopped by a person" result (B9). A queue that waited behind it stays queued, and nothing runs until a person presses Update file (B10, decision A). Every new string is in `UPDATE_COPY`, approved by the owner, 2026-12-07.

### What was built

- **B7.** With the link on, its full status line, the one History opens with, heads the Queue while nothing is queued. It is the same `agentLinkNow()` reading, so the two never disagree.
- **B8.** An agent's write is a "Running now" row at the head of the Queue, with History's Agent tag and S2's "Running", and its bar is filled where its operation counts its work. The source is a new host-session slot, `agentWrite`. It is set from `agent-started` only when the command writes (the wire's `busy`, #2368's `announces`) and cleared on `agent-finished`, so it covers every announced write, not only the operations `AGENT_OP` maps. `update-file` joined `AGENT_OP` too, so History tags the agent's Update file as Agent. The button is busy and reads "Updating · Agent". At the narrow tier the count is hidden, because the Agent switch's busy mark already marks the run there and the count squeezed the brand switcher below 24 px.
- **B9.** Stop posts `agent-stop` with the run's id. `agent-stop.ts` keeps the person's Stop for the run out now. An applied update reads it at each set boundary, as the panel's "Stop after <set>" does, and a style guide reads its existing flag after each table. Only when the run actually halts does `took` record it. The dispatcher then adds `stopped: { by: 'person', at }` to the envelope and the result is not ok. A Stop that lands after the last boundary leaves a finished run, and that result says nothing about a stop.
- **B10.** Update file is disabled while an agent writes, and says why. When the run ends, an open Queue reads the file again in place (Theme's re-read path), so the items stay queued and nothing is posted by itself.

### Why an added field, not an error code or a version bump

The stopped run did work, and its verdict and data are the agent's record of it, so an `error` (which replaces `result`) would lose that. The protocol header's rule is that `v` moves only when a field changes meaning or args change shape. `fileName` and `commands` were added the same way. No mailbox key changes, so `MAILBOX.version` stays 2. `CONTRACT_VERSION` is untouched: no token name moved.

### Traps for whoever re-verifies

- The dispatcher builds the envelope after `onFinish`, so `agentStop.finish` keeps the record of a Stop that took until the next run starts.
- Applies, builds, setup, prune and the other agent writes have no boundary, so they offer no Stop (owner call in the PR).
- In dark, the Agent switch's existing busy mark reads 4.16:1 (#5145), so the S5 chrome section measures its agent row in light only.
