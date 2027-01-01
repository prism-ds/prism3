## (2027-01-01) — An agent's Theme run stops where the panel's does (#7097)

**What changed.** An agent's `apply-theme` runs the panel's own file check (`stopTheme`), before the version is saved and
again before the first write. Where the panel asks, the agent is refused with `theme-brand-moved` or `theme-values-moved`,
and `replace: true` writes over what that refusal was about. This supersedes the half of #6009's choice 2 that left an agent unasked.

**What a diff cannot show.** An agent knows one thing more than the panel does: what this window's last write left. The panel
counts a written brand as known only once it shows it, so without that an agent's second run in a row was refused over its first.
What an agent was told is kept apart from what the person was told, or a Replace pressed in the panel would cover a change
nobody had shown them. `update-file` writes no variables or styles, so it has no such gap.

Trap: no drawing code changed, but `EXECUTOR_REVISION` rises with an empty reach, so no set becomes due. The agent commands'
parser counts as executor code, because `slot-carry.ts` takes `utf8Bytes` from `agent-protocol.ts`.
