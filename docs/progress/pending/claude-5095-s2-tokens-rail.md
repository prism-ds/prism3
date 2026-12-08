## (2026-12-08) — Studio: Tokens moves into the rail, and Inspect goes (#5095 S2)

Option A's second slice (the owner, 2026-12-07). The token list leaves Inspect for a rail area of its own, a full-width menu page like Export, and Inspect goes: its header button and menu, the panel over the preview, its tabs and its "Back to ‹page›" button, Health and the legacy contract table (S1's All pairs view counts what Health counted and lists the same contracts). The verdict opens Color › Contrast on All pairs › Roles with no row open, so the lowest-margin pair is the first row and takes focus. Color › Contrast's token links now open Tokens on that token's row: the list picks the tier and category that hold it (a role by its own path, a palette step under `palette.`) and moves focus to its row. The row has no visible mark yet: how it looks is held for the owner (#5155 review S3). A token linking back to the page that sets it, option A's other half, is #5157.

### Decisions held for the owner
- **The plugin rail does not fit at 420 with a fifth area.** Measured on main plus #5137 (R1) in a throwaway merge: the rail needs 470px with its logo and 427px without it, so at the plugin's least height (420) it runs 50px short with the logo and 7px short without, and one foot tile falls past the window. The web rail (four areas, three foot tiles) fits at 420 with 39px to spare. The 420 arms in `test:chrome` section 2232 are unchanged and fail by name until the owner picks a fit.
- Where Docs sits in the plugin (built: before Export), the verdict's target view (built: All pairs › Roles), where the build stamp and the privacy note go (built: the Appearance menu's foot), and every new word (DRAFT).

### Traps for whoever re-verifies
- The ratio badges on the previews still link nowhere; making them open Color › Contrast at their pair is filed as #5154, a sub-issue of #5095.
- `styles.css`'s `.pv-tally` rules lost their only drawer (the legacy contract table). They are left in place: `lint:live-css` lets dead rules drop out on the next accept.
