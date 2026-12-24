## (2026-12-23) — Export says when a file is being made, and when it couldn't be (#5913, #6059, part of #5484)

**What changed.** On today's Export page, the web's and the plugin's, the Download button reads "Preparing…" while a file is made, and a second press does nothing. A file that can't be made puts one line in the page's foot, "Couldn't make this file. Nothing was downloaded.", with Try again. The words are Q-EX4 A's, DRAFT until the owner reads them on the page. No file's name or contents change.

**Why / what a diff cannot show.** Three failures were silent, each for its own reason. The component data not loading was caught and logged to the console only. A throw while the ZIP is built or handed over was uncaught. And choosing a theme for a brand no theme can be written from (#6059's shadow tint with a word for a hue) threw while the page was *drawn*, because listing a theme's files makes them, so the choice never showed and Download went on naming the token files.

**The trap in Try again.** Chromium keeps a failed `import()` for the life of the page and fails it again without a request, so pressing again could never have worked. After a failure the loader asks at a new address (`?again=1`). Seen at the network, not read from a spec; Safari and Firefox were not run.

**Only the component specs are ever "Preparing…".** The others are made in the click itself, before a frame could draw the word. The plugin's specs are also made in one go, so that export now starts one frame after the press; without it the button would never draw busy there.

**Left alone.** The overwrite confirm's own two downloads still fail silently: their failure needs a place and words of its own.
