## (2026-12-29) — Docs: a provider's mark only on a ground it shows up on, and Shop Pay opens on its purple button (#5983)

The owner's answers to questions 2 and 3 of #6625, both B. The rest of this lane's list was already on `main`: release notes and reports are drawn as pages, the agent entry card says "Plain text, for an AI agent", and no page draws an empty picture frame.

`apps/studio/docs-grounds.mjs` measures each bare mark against the four stage colors `docs.css` declares (pale and inverse, in each theme). A mark shows where at least half of its painted area, or half of its outline, has 1.5:1 against the ground.

- **Area alone was tried first and dropped.** It hid Snapchat (white, drawn round in black) on the pale ground, where it reads plainly.
- **1.5, not 3.** Brand colors such as Spotify's green measure 1.8 on the pale ground and are plainly visible. The marks that vanish measure under 1.3.
- **Borderline:** PayPal's gold, silver and white button marks on the dark theme's pale ground (navy and light blue) come to 0.48 of 0.5, and are left to the other stage.
- **The Wallet button's `any` member** is a bare mark in a row with no second stage, so in the dark theme it sits on a patch of the other ground.
- Shop Pay: where a set's usual member lacks a value, `docs-pictures.mjs` now takes one that isn't a bare mark before one that is. Only the Wallet button and Provider logo pages changed. The engine's `PICTURE_SAMPLE`, which the plugin and Studio read, is untouched.

The test works out the 101 one-color drawings itself, from each fill and typed stage colors; the 13 multi-color entries were read by eye and typed.
