## (2026-12-22) — A Theme edit in an added brand's mode is written to all of that brand's modes (#5734)

**What changed.** `setModeLever`, the one writer behind every per-mode type, shape, shadow and motion setting, now writes
each mode of an added brand (owner decision B, docs/47 §2.16). Color writers don't go through it, so color stays in the
appearance edited. The plugin bundles the same store, so it behaves the same.

**A refused setting leaves the working brand.** `resolve` puts `modeLevers` back when the engine refuses a setting just
written to an added brand, and still says why. It does so only when the brand resolves without that setting. Beside an
earlier refused edit, such as a color pin, which stays in the brand by design, a good setting would otherwise be dropped
for someone else's fault. The put-back uses a copy taken at the write, not `lastGoodInput`: after a file's brand fails to
resolve, `lastGoodInput` is the demo brand, and its settings would have been written over the file's.

**A saved brand whose modes already disagree** still doesn't open, and nothing changes it: the web shows the #1989 notice
with the saved copy untouched and exportable, and the plugin shows its strip with Update file off. Both now have an arm.

**For whoever re-verifies.** Two tests held the old refusal, and both changed here: the smoke arm from #5345 step 2, and
the two refusal arms #5728 added to `test-plays-the-data.ts`. That file is back to one arm for every mode, "a Motion edit
plays the stage", with #5728's fix to the count kept, so an added brand's modes now read 4 plays like the rest.
