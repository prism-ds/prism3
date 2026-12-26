## (2026-12-24) — The token files' options start closed (#5484)

**What changed.** The five settings under Token files were open on the page for everyone. They are now closed behind an **Options** button on that row (owner decision Q-EX6 A), under one line, "Most builds need none of these." Each setting is one compact row with its description behind the info button the levers use, and the sample is closed too, under "See a sample". A dot on Options, and ", changed" in its name, say when a setting isn't at its default. Every file's name and bytes are as they were. The new words are DRAFT until the owner reads them on the page.

**Why / what a diff cannot show.** A setting redraws its row, so whether the options and the sample are open is held outside the row, or choosing a setting would close them. Leaving Export closes them; the settings themselves stay, which is what the mark is for.

**Two faults the tests found in the first build.** At 380 the open options ran 132px past the card, because the file list's grid column took the width of its longest line. And "See a sample" drew the browser's own focus ring, not the chrome's.

**For whoever tests this next.** Anything that reads a setting, the file list or the sample must open them first: `openTokenOptions` in `test-chrome.mjs`.
