## (2026-12-22) — An out-of-date panel no longer puts old style-guide settings back (#5817)

**What changed.** A Docs save says only what changed. A save that isn't the Style guides tab's carries no style-guide settings. The tab's own carries only the fields that changed (`changedOf`), and of the options only those. A finished run names the tables it drew. For everything a save leaves out, the file keeps its own.

**Why the tab too.** The issue names a save of something else. An option changed in an out-of-date panel, or an Update file run there, reached the same fault another way.

**Where the rule is.** `keepChoices` in `doc-settings.ts`, beside the rule for specs and usage panels. The panel's own unanswered save still holds the whole record, so its page shows what it just saved.

**Not covered.** An add in an out-of-date panel still replaces the queue and the chosen list with its own, so a table another panel added in between is lost. That is #5948.

**Trap for tests.** A stand-in file that answers a save by echoing it back is wrong now, because a save is partial. `test-style-guides-page.mjs` keeps one file (`window.__file`) with each save laid over it, and `test-chrome.mjs` section 4864 does the same.
