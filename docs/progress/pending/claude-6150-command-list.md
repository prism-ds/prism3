## (2026-12-23) — The agent command list is one command a line, sorted (#6150)

**What changed.** `AGENT_COMMANDS` is written one command a line, in order, and so are the hand-typed copies the bridge and agent-link suites hold it to. `status`, the bridge's tool description and `commands.json` list the commands in that order. No command, argument or refusal changed.

**The two guides never repeated the list.** They cite it, and the citation held a fingerprint of the one line the whole list was on, so every new command changed the same guide lines. The cited line is now only the opening of the list and stays still. The two claims that quote command names cite the whole list, with no fingerprint.

**`commands.json` said the list twice more, each as one long line.** `figma_run`'s description names every command, and its `args` description names every command's args. The bridge still sends both. The file now points to its own `agentLink.commands`, which holds the same facts one command at a time. The generator refuses if the bridge stops writing them the way it expects.

**Checked on the seven past merges** that conflicted in these files, 2026-12-20 to 12-23. The list no longer conflicts in any. Two merge cleanly in all four files. The other five still meet where both sides reworded the same command's description, which a person has to read.

**For an open branch.** `tools/open-branch-moves/6150.mjs` carries its edits over (that directory's README). Tried on all 14 open PRs that touched one of these files.
