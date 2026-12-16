---
engine: patch
---
`ROW_TILES` redraws the color and number collection tiles so each reads as its value type first and collection second, and adds tiles for string and boolean collections and for a Clean up mode (#5381, owner answers 2026-12-15). The four collection tiles are their type's mark in full ink, with one faint card corner behind it. All five are drafts for the owner's approval, and `lint-tile-glyphs.ts` holds each to the digest of its drawing file. No committed artifact changes.
