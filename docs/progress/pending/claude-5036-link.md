## (2026-12-22) — Agent link: one version before every import, library text styles by key, and a complete command list (#5332, #5333, #5366, #5353)

**What changed.** Four gaps in the agent link's guarded layer writes and the bridge's description of them:
- **#5332.** The write guard keeps its version save as one promise, so writes that overlap save one named version, not one each.
- **#5333.** An import by key goes through the guard (`importing`), which saves the named version first. `set-properties` and `swap-instances` both use it.
- **#5366 (and #5367, the same ask).** `restyle-text` takes `styleKeys`: library text styles, imported by key, each within the import timeout and each reported in `result.data.styleKeys`.
- **#5353.** `figma_run`'s input schema lists `run-code` and `scan-facts`, so a client that checks the schema can send them.

**What a diff cannot show.**
- **A failed import now leaves a named version behind.** #5333 offered a choice: move the import after the save, or tell people an import can come first. This takes the first. The cost is that an edit refused at its import has already saved its version. To keep that rare, `set-properties` checks every other property first and imports last, so an edit refused for another reason still saves nothing.
- **A local and a library style that both match are `ambiguous`.** Neither is preferred: `restyle-text` already leaves a layer with two matches and names them, and picking one silently would be a guess.
- **`run-code` is in the schema though a release build refuses it.** The schema is read before any plugin connects, so it can't follow the build. The description says which builds answer it, and `figma_status` still lists only what the connected build answers. Nothing about the release build changed.
- New agent-facing wording is marked DRAFT in the source and listed in the PR.
- No executor file moved, so there is no `EXECUTOR_REVISION` bump.

**Not checked in Figma.** `importStyleByKeyAsync` against a published library, in the Mac session on #5037.
