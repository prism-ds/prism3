## (2026-12-28) — Docs in a file that only uses the library: Specs and the selected component (#4882, PR 11)

**What changed.** The library home has Docs on it (Q-DX11 A): a strip that names the component selected in Figma and draws its specs, and the Specs card. Style guides, usage, the cover and Update file aren't there. `library-docs.ts` is the section; `selection-sheet.ts` is the strip, with the switch and the result line it shares with Docs' own page, so the strip there (PR 8) can mount the same one.

**What the live check settled (#4365).** One placed copy gives the whole published set with its records, so `whole` no longer goes false for a library, and its sheet names the missing variants. A library component with neither a stamp nor one of our names now reads "No definition", not "Can't tell". `RECORDS_TRAVEL` is gone.

**Ids from another file are never evidence.** The records already skipped a library's edits, because variable ids differ. One id was left: `builtByPrism3` reads a record that names another variant of the set as a Figma Duplicate, and in another file those ids can match by chance. That variant would then have read as added by hand. A library's records are now read without them. Overridden fields were never compared for a library either, so an older engine's lists can't show an edit.

**What the strip reads.** The component's name and its stamps, as the selection moves, and never its layers: reading 576 variants at each click would be felt. So the strip doesn't say whether a sheet is out of date. Its sheets are the ones on the current page, as the draw replaces only those.

**Not reached: a page with no copy on it.** The file check reads the page that is open (Q613 2 A), so a handoff file opened on an empty page still opens Start. Asked on the PR.

**A trap for tests.** The home is mounted for the whole session under every page, so anything in it that subscribes or listens must be mounted only while the library home shows (`home.ts`, `docs`).
