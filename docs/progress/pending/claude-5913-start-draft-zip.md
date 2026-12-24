## (2026-12-23) — Start's draft downloads as one ZIP (#5913, part of #5484)

**What changed.** "Export the draft", on a scan's review in Start, downloaded two loose files. It is now one `draft.zip` holding the same `draft.design.md` and `draft.inference.json`, on the web and in the plugin (owner decision Q-EX8 A, following #2425 A: a ZIP once there is more than one file). The ZIP's name is DRAFT.

**Why / what a diff cannot show.** Both files were compared with the two the old code wrote for the same scan, on both surfaces: byte for byte the same. No suite had ever pressed this button, so `test:chrome` section 5913-draft does, unpacks the ZIP with Info-ZIP, and opens the draft again through Start's own import. For whoever re-runs that by hand: a draft's `id` comes from the scanned file's name, so two surfaces match only when that name does.

`test-export-run.ts`'s busy arm also fails by its own name now. With the guard gone it used to stop early, waiting on a file that never landed (review of #6257).
