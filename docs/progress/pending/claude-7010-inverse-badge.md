## (2026-12-31) — The inverse badge under "View style guide on" takes the panel's colors (#7010)

The badge kept the brand card's fill, border and ink (`.tpill-inv`) while sitting on the chrome pane, so it drew a white box
in the dark theme. It now takes the same three panel values as the chip beside it (#6416, #6912), in both themes.
Pictures: `docs/superpowers/notes/7010-inverse-badge/`.
