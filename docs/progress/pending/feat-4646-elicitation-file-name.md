## (2026-11-28) — The bridge's question names the Figma file (#4646)

The owner's Q2 A on #4677: the overwrite question said "this Figma file" because the bridge didn't know the file's
name. The plugin now publishes it in its link state, and the question names it.

- **The plugin.** `AgentLinkState` gains `fileName`, read from `figma.root.name` through a `fileName` dependency of
  `createAgentLink` each time the state is published, so a rename shows at the next command. A host that throws or gives
  no string publishes null. `status` already returned the name (`file.name`), so no agent sees anything new; the link
  record in the file's shared plugin data now carries it too.
- **No protocol bump.** `agent-protocol.ts`'s rule is to bump `AGENT_PROTOCOL_VERSION` when a field changes meaning or a
  command's args change shape. This adds a field and changes neither. A bump would make every plugin already installed
  answer the new bridge `bad-version`. A plugin from before the field omits it, and the bridge reads that as unknown.
- **The bridge.** `fileLabel` turns the name into `the Figma file "<name>"`, else `this Figma file`. Whitespace and
  control characters collapse to one space, each `"` becomes `'` (the owner's Q4 A on #4684), and a name past 80
  characters is cut, so a name can't add lines or sentences to the question or push the counts off screen. The name is shown, not trusted: the `previewHash` still binds the write.
- **prune.** The prune question (#4646 Q1 A, #4683) names the file the same way: this PR, landing second, threads the
  name through `writeQuestion` to both questions (`prune/file-name`).
