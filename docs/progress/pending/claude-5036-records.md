## (2026-12-22) — Both plugin builds read one as-built record and one set of style-guide marks (#4154)

**What changed.** The as-built record and every mark on a style-guide table, group and swatch set now go through `file-record.ts`: written to shared plugin data under `prism3`, read from there first, then from the build's own private data. #4349 moved the doc settings and the file id this way and left these two. That closes #4154.

**Why.** Prism3 ships two plugins with different ids, and Figma keeps private plugin data per id. On a file the online build had worked in, the offline build read every set as "not checked yet" and drew every style-guide table again beside the first. The offline build exists for client files, so one file seen by both builds is the ordinary case.

**What a diff cannot show.**
- **A clear has to clear both copies.** A read falls back to the private copy when the shared one is empty, so `writeRecord` with an empty value also clears this build's private copy. It cannot clear the other build's: Figma does not allow it. The one mark that is ever cleared is a table's group id, when a table leaves its group.
- **An update in place writes only the marks that move,** so a table's own key, written once when it was drawn, would have stayed private for good. The first version of this change had that gap, and the "file drawn before" arm caught it. Each style-guide run now starts by copying the marks this build kept privately to shared data. Until the build that drew the file runs once, the other build still can't see them.
- **`test-style-guide.ts`'s node now keeps the two kinds of data apart.** Its `pluginData` is the shared data, so every existing arm reads the marks where they now live, and `N.plugin` names the build that is running.
- **The register in `test-file-records.ts` is down to `file-record.ts` and the one read that finds those older tables**, so a new private record in `apps/plugin/src` fails by file name.
- No executor file moved, so there is no `EXECUTOR_REVISION` bump.

**Not checked in Figma.** Two development imports on one file is the check, in the Mac session on #5037.
