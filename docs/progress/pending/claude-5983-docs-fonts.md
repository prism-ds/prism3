## (2026-12-24) — The docs are set in Inter and JetBrains Mono (#5983)

**What changed.** The docs site serves its two faces itself (Q-DS11 A), so every reader sees the look of the Figma sheets. A first visit fetches 37 KB for Inter, and 32 KB more for JetBrains Mono where code or a key hint shows, which on a wide screen is every page.

**What a diff cannot show.** No font file is added: these are the two files Studio's panel already carries in `apps/studio/chrome/fonts/`, served again at `/docs/fonts/` with their licenses. They hold a small Latin set, so another script comes from the reader's own font, and so does a sign a file lacks: Inter has the right arrow and the tick, JetBrains Mono has neither. A font that arrives after the first paint reflows the page, because `font-display` is `swap`; the pull request asks the owner about that.
