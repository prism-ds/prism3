## (2026-12-22) — Updates opens on the Queue, History carries a mark, and progress is blue (#5824, #5825)

**What changed.** The Updates button always opens the drawer on its Queue. A result nobody has seen marks the History tab instead: the button's green dot, or the failure glyph for a failure, and the tab's name says it. The read after open shows its progress on the Queue only. Every progress bar and the run ring in Studio and the plugin fill in `--p3-tool-accent`.

**Decisions this replaces.** Approved by the owner on 2026-12-22. #5824 replaces #4992 S4's rule that an opening shows History while it holds a result nobody has seen, and S4's read progress at the head of both tabs. #5825 widens #4810's "top tab underline only" to the progress fills; the other tab rows keep their text-ink underline.

**What a diff cannot show.** The accent was typed to one rule by the build's `[scoped]` check, so its allowlist names each fill (a bar's in each engine's pseudo-element, and the ring's arc), with canaries for a fill that goes back to another ink and for a track that takes the accent. Forced colors gained progress rules: a bar is Highlight on Canvas inside an edge, and the ring's track is a hairline, so the arc differs by weight as well as color.

**A trap.** A `::-webkit-progress-value` has no computed style to read, so section 5825 reads pixels. Chromium's emulated `Highlight` is translucent: on the ring's own center line it blends with the track under it, so the arc is read off that line.

Screenshots, before and after, light, dark and forced colors: `docs/superpowers/notes/5824-updates-queue-first/`.
