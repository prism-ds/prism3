## (2026-12-17) — Studio's Start holds the color, example and design.md sources (#5345, PR 1a)

**What changed.** The Start area's "pick" phase, on both hosts, now draws three cards under the host's own source (the web's "Open a scan", the plugin's "From this Figma file"): Start from a color (with Start blank), Explore an example, and Import a design.md (paste or upload). They are the start dialog's three cards, copied: the dialog keeps its own until PR 1b deletes it, and Start's cards have their own hooks and ids so the two never share one. Each choice goes through the dialog's own guard (`needsOverwriteConfirm`, `guardText`, drawn inline in Start as an alert card with Cancel first) and its own load (`loadReplacing`), so an example opens as a new project: it replaces what is open, after the same confirm. The start dialog is untouched. PR 1b removes it, with the first-run landing (owner answers A on Q5345.6 to .8).

**Words.** Every string is the dialog's, or the owner's DRAFT list on #5345 ("Start from a color", "Opens in a new project. This file is not changed."), which the owner kept (Q5345.5). No new copy.

**The gate.** `test-chrome.mjs` section 2075 gains an arm on both hosts at 1280 and 380: the three cards are on Start, and choosing the Aurora example loads it as the working brand. Mutation: `start-area.ts`'s example chip with an empty `onclick` fails "an example chosen on Start loads as the working brand" in all four runs.

**Left to CI.** The overwrite confirm is the dialog's body moved, and no arm edits a brand first, so no arm drives it here. The dialog's arms still cover the same wording.
