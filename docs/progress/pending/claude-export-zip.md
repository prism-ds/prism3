## (2026-12-22) — An export of more than one file downloads as one ZIP, on the web and in the plugin (#4303)

Owner decision #2425 A: one ZIP once an export has more than one file, and a single file stays a plain file. Studio wrote one browser download per file, up to 41 for "One per group".

### What changed
- `apps/studio/src/zip.ts`: `zipStore`, a store-only ZIP writer of our own (CRC-32, UTF-8 names, a fixed 1980-01-01 date), and `packaged`, the one-file-or-ZIP rule. It takes the files the export already made and makes none, so it is not a second writer of the token bytes.
- The token files (`<brand>.tokens.zip`), the shadcn/ui theme's two files (`<brand>.shadcn.zip`) and the component specs (`<brand>.component-specs.zip`) go through it. The Tailwind theme, the brief and a light-only brand's tokens are one file each, so they stay plain. The theme counts because it is a format of the tokens' own export and the decision says "an export".
- `download-pacing.ts` and its suite are gone. It spread a burst under Chromium's cap of 10 downloads and named this change as the end of its need (#4508).
- The file list's caption reads "4 files in one ZIP" where it read "4 files". DRAFT wording; the layout is unchanged. The three ZIP names are DRAFT too.

### Why our own writer
A store-only archive is about 60 lines and under 1 KB in each bundle; jszip would be a new dependency for Studio and many times that. Not compressing keeps the bytes independent of the browser's own deflate, so the same input is the same file everywhere.

### How it is held
- `test:export-parity` reads the files inside each ZIP, unpacked by Info-ZIP's `unzip` (`test-unpack.mjs`), against the committed `out/` files, and holds the web's and the plugin's ZIPs to each other byte for byte. It also covers the component specs and a brand named outside ASCII, both new to it.
- `test-zip.ts` opens an archive with `unzip` and with Python's `zipfile`: names outside ASCII, a nested path, an empty file, the date, and two runs over a year apart.
- Mutations: see the two suites' headers; each was run and failed by the name given there.

### For whoever re-verifies
- Chromium on Linux under a locale that isn't UTF-8 suggests `download` as the name of any file named outside ASCII. That is the browser, not Studio, so the parity suite launches it with `LC_ALL=C.UTF-8`.
- A character Windows can't have in a file name becomes `_` inside the ZIP. A browser did that for each plain download; nothing does it inside an archive. Slashes never arrive: the engine refuses them in a brand id.
- `test-smoke.mjs`'s `downloadSet` counts files, not downloads, so its #4503 fixture still runs on plain files.
