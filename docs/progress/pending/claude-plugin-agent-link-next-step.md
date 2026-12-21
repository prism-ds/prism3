## (2026-12-21) — The plugin's agent-link messages name what stopped and the next step (#5320)

Four messages the plugin's agent link gave an agent named no next step, or passed a raw exception through. Each now follows `docs/voice-standard.md` §5 "Error (ours)": what failed, then the next action.

- An inbox that is not JSON, and one that is not an array, both say `the inbox is not a JSON array of commands`, then the shape to write and to send again.
- A command the build gives no host (`inspect` and the other reads, the node writes, `scan-facts`) says `<cmd> isn't available in this plugin build; run status to see the commands it answers`. The three helpers now take the command's name.
- `handler-threw` puts one sentence ahead of the raw text: the command stopped before it finished, run `status` to see where the file stands, send it again if it still applies, then `Detail: <raw>`. The file's state is not known at that point, so the message points to `status` and does not claim whether it changed. A `ReadRefusal` (the agent's own bad read) is untouched.

Every new string is DRAFT until the owner approves it. Tests: `test-agent-link.ts` gains the arms "handler-threw names what stopped", "inbox-error names the next step" and "no-host", and three run-code assertions that matched the raw text exactly now match its `Detail:` tail.

No contract name, `CONTRACT_VERSION`, tool signature or `EXECUTOR_REVISION` moves; `lint-executor-revision` and `lint-executor-reach` confirm. One sibling message, `this plugin build gives the context command no facts`, is left as it was (outside the four rows #5320 names).

Review fix (Q5320.1, option B): the "stopped before it finished" sentence now applies only to a throw whose cause is unknown. The no-host throw, a `GuardBreach` (the #5316 wording) and a `run-code` parse error carry a `KnownThrow` marker and reach the agent unprefixed, still coded `handler-threw`. Easy to revert: drop the `KnownThrow` arm in the dispatcher's catch.
