## (2026-12-13) — Agent link guide: the saved-link sentence and the `update-file` wording (#4994)

The owner decided both wordings on 2026-12-13 (comment 7665115523 on #4994). Two edits, nothing else.

**The Safety bullet.** The guide said the link "is not remembered between sessions", which a development build does not do: it keeps the owner's last switch (`agent-link.ts` header, #4994). The bullet now reads "In release builds, the link starts off at every launch and is not remembered. Development builds remember it." The lead-in lost "never saved", which is false for a development build, and keeps "Off by default", which holds for both.

**`update-file` wording.** The quoted phrase "as its Update step does" is not in `main`: the guide row, the `agent-protocol.ts` comment and the emitter's description say "as Update file does". The owner's intent (the panel's Update file) is applied there: the guide row, the `agent-protocol.ts` comment, and the description in `emit-agent-reference.ts`, which regenerated `docs/public/reference/commands.json`. The `agent-protocol.ts` change is comment-only.
