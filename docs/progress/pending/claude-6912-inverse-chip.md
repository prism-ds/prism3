## (2026-12-30) — The inverse ground's caption chip takes the panel's colors (#6912)

#6416's rules under "View style guide on" used a child selector. An inverse role's chip sits in `.tpill-wrap` with its
badge, one level deeper, so it kept its own fill and drew white on a dark pane. The three rules now reach both.
