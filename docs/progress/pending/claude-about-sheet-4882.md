## (2026-12-28) — "About this library" is drawn as a Docs sheet (#4882, Q-DX8 A)

PR 12 of the Docs build. The frame on the Cover page is now made from the shared parts (`docs-parts.ts`), on the brand's page color. The words are unchanged.

- **The record gained `design`.** A frame with none is due on its own, so an older file's is redrawn on its next Update file even with the same engine.
- **A fourth print form.** An instance is read only through what it sets itself (`doc-panel.ts`'s `asLeft`), so a restyled part or a new theme isn't an edit. Older records are still compared in their own forms.
- **A piece is drawn plain where its part can't be:** no File Components page, or a part set in a font this computer won't load, since its words can't be written.
- **Trap:** the component shim can't instantiate the row's variants, so `test-update-cover.ts` and the older sections of `test-library-about.ts` run the plain path. The parts path is held over `docs-shim.ts`.
