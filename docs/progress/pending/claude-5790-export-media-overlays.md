## (2026-12-22) — Every export route gives the same token files, media overlays included (#5790)

**What changed.** `export_theme` and the Studio and plugin **Design tokens** download now include the reduced-motion and mobile media overlays (#4146, #4152) the CLI already wrote. One function, `mediaOverlayFiles`, names them for all four writers: the CLI, `export_theme`, the download and the token CSS build.

**Why / what a diff cannot show.** Each route listed the files itself, so when #4146 and #4152 added two overlays only the CLI and the CSS build learned of them. Nothing failed because the tests' expected sets were filtered to `.overlay.` files: the download was held to a committed set that had itself left the media files out. The filters in `test-export-parity.mjs`, `test-export-settings.ts` and the smoke suite now read both suffixes, `mcp-test.ts` holds `export_theme` to the same committed files for every example brand, and the two overlay names are typed in each test, so dropping one from the shared list fails by name although `out/` loses it too.

**Not in the set.** `<brand>.web.base.tokens.json` and `<brand>.css-only.json` stay the CSS build's own inputs: the first is the base with web font stacks, the second isn't DTCG. With *Include build metadata* on, the media overlays still carry none, because they are built as aliases with nothing to describe.

**After the ZIP (#4303).** The set downloads as one ZIP, Prism3's of 14 files. A light-only brand's download is now three files, its base and the two media overlays, so it is a ZIP too where it was one plain file. `test-export-parity.mjs` lists its downloads instead of mapping them by name, so a second copy of the same ZIP is seen (found in #5889's review).

**Exporting again.** A mode loses its phone-size file when its phone sizes stop differing from the base's. The CLI removes the old one by name. `export_theme` also removes it, but only when the file has the whole form Prism3 writes (`isModeMobileMedia`), since its folder is the caller's and the file carries no mark. The result lists what it removed. Neither route removes files for a mode the brand no longer has.
