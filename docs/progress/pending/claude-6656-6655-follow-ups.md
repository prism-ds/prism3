## (2026-12-27) — The panel drops the rename ledger, and a failed restore refuses Apply Theme everywhere (#6656, #6655)

**What changed.** `sourceIdOf` and its pattern moved to `packages/engine/rtl-source-id.ts`, so the plugin's panel no longer carries the rename ledger (`release/ui.html` 2,759,837 → 2,749,732 bytes). `runApply` refuses after a failed restore, and Updates is drawn again when a brand is refused.

**Why / what a diff cannot show.** The ledger builds rows with `.map`, so it is never tree-shaken: any panel import from it brings all of it, which `lint-release-bundle.ts` now checks. `release-notes.ts` and `lint-release-notes.ts` load the ledger from a commit by copying it into a temp folder, so each copies the new file beside it; a second import in the ledger needs the same. A stand-in host must answer `file-sets-request` in the refused-brand case: the redraw asks for a read, and the Queue says it is checking until the answer.
