## (2026-12-24) — The guides and runbooks say what the agent link does today (#5334)

**What changed.** Every claim about agent commands, the bridge and the write guard was checked against `main`, and the stale ones were corrected: the agent link guide, the feature reference, both runbooks, the plugin README, docs/18 and the rebind skill.

**What was wrong.**
- `update-file` was said to run nothing else in the Queue. It has drawn the style guides since #5798, the specs since #4876 and the cover since #5415.
- The bridge's README said a release build refuses `scan-facts`. Every build has answered it since #2075 S2. Its command list had none of the seven layer writes.
- Neither runbook listed `busy` or `newer-file`, and the guide didn't say that the bridge asks a person before a write that discards their work.
- The bridge's README said a `panels-clean` confirm isn't asked about. It is, since #6307, and a yes is good for one window only.

**What still needs a person** is now a rule in the mailbox runbook. It includes why there is no undo command: Figma doesn't say whose step the next undo takes.

**Left for its own PR.** The point about a locked screen during a run comes with #5621.
