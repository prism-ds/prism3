## (2026-12-22) — Agent link: rename-layers, set-layout, annotate and set-text, previewed first (#5317)

**What changed.** The last four Phase 2 layer writes, in `apps/plugin/src/agent-layer-writes.ts`, through the shared write
guard and the one Layer edits operation. Each is planned whole before anything is written. Without `confirm` the plan is
the answer, with a `previewHash`; `confirm: true` must echo it, and the plan is made again under the hold and compared.

**What a diff cannot show.**
- **The preview is new to this family.** The approved proposal gave no layer write a dry run, and `set-properties`,
  `swap-instances` and `restyle-text` have none. These four use the pattern `prune` and `set-override` already have. Whether
  the first three gain one is the owner's call, on the PR.
- **`set-layout` finds only variables local to the file.** In a file that uses Prism3 as a published library, a spacing
  variable has no local name, so the command refuses it. The proposal says names only; the options are on the PR.
- **The guard's instance rule covered calls only.** `rename-layers` and `annotate` assign a field (`name`, `annotations`) on
  an instance, so `INSTANCE_SETS_BY_CMD` allows those two by command. Everything else is still denied by default.
- **`annotations` is one list the host takes whole.** It can read back a note's text both plain and as Markdown, and the
  plugin writes back only the Markdown of the two, so a kept note keeps its formatting. The stand-in refuses both.
- **`set-text` refuses mixed text.** New characters take the first run's style, which would drop the others.
- The bridge's connecting note is the owner's approved text, near its length cap, so it doesn't name the new commands; the rebind
  skill it points to does.
- No executor file moved, so there is no `EXECUTOR_REVISION` bump.

**Not checked in Figma.** Writing back annotations with formatting, renaming or annotating a layer inside an instance, and
binding a gap by name.

- **Review fixes (#5835).** A confirm reads every layer again after the version and before the first write (`during/…` arms). `set-text` asks about every run field in the Figma typings, and lists a new layer name.
