## (2026-12-22) — An out-of-date panel no longer puts old style-guide settings back (#5817)

**What changed.** A Docs save says only what changed. A save that isn't the Style guides tab's carries no style-guide settings, the tab's own option or selection change carries no choice, chosen list or queue, and a finished run names the tables it drew. For everything a save leaves out, the file keeps its own.

**Why three cases.** The issue names the first. The other two reach the same fault by another way in: an option changed in an out-of-date panel would have saved that panel's old None, All or Chosen beside it, and an Update file run there saved its whole old record as it cleared the queue (`keepGuides`).

**Where the rule is.** `keepChoices` in `doc-settings.ts`, beside the rule for specs and usage panels. The panel's own unanswered save still holds the whole record, so its page shows what it just saved.

**Trap for tests.** The built-page tests answer a save by echoing it back. A save is now partial, so an echo is not what the file would say.
