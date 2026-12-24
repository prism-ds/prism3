## (2026-12-24) — The docs are set in Inter and JetBrains Mono (#5983)

**What changed.** The docs site serves its two faces itself (Q-DS11 A), so every reader sees the look of the Figma sheets. A first visit fetches 37 KB for text, and 32 KB more on a page with code.

**What a diff cannot show.** No font file is added: these are the two files Studio's panel already carries in `apps/studio/chrome/fonts/`, served again at `/docs/fonts/` with their licenses. They hold Latin letters only, so an arrow, a tick or another script comes from the reader's own font.
