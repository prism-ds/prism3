## (2026-12-24) — The agent command list is one command a line, sorted (#6150)

**What changed.** `AGENT_COMMANDS` is written one command a line, in order, and so are the hand-typed copies the bridge and agent-link suites hold it to. `status`, the bridge's tool description and `commands.json` list the commands in that order. No command, argument or refusal changed.

**The two guides never repeated the list.** They cite it, and the citation held a fingerprint of the one line the whole list was on, so every new command changed the same guide lines. The cited line is now only the opening of the list and stays still. The two claims that quote command names cite the whole list, with no fingerprint.

**`commands.json` said the list twice more, each as one long line.** `figma_run`'s description names every command, and its `args` description names every command's args. The bridge still sends both. The file now points to its own `agentLink.commands`, which holds the same facts one command at a time. The generator refuses if the bridge stops writing them the way it expects.

**Checked on the seven past merges** that conflicted in these files, 2026-12-20 to 12-23. The list no longer conflicts in any. Two merge cleanly in all four files. The other five still meet where both sides reworded the same command's description, which a person has to read.

**On a conflict.** In a command list, keep every command from both sides, in order. In `commands.json`, take either side and run `npx tsx packages/engine/emit-agent-reference.ts`. A PR that still adds a command to the old one-line list conflicts on that line; the comment above the list says the same.
