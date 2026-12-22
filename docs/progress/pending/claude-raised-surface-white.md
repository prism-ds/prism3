## (2026-12-22) — White is the default Dialog surface (#3103)

**What changed.** An unset `raisedSurface` reads as `white`, not `card`, so `color.foreground.raised` (the panel of Dialog, Popover and Menu) is white in light and high contrast light. The decision is recorded in `docs/06-surface-and-content-color-model.md` and amends Q3049.4.

**What a diff cannot show.**

- **One value moves per brand, in light only.** High contrast light was already white in every example brand, so its overlay entry disappears instead of changing. The dark files in `out/` differ in the role's description only.
- **Every ink gains contrast**, because every ink on the panel is darker than it. What loses is anything the same white as the panel: the Badge's borderless `surface` emphasis has no visible fill there, as it already has none on a white page.
- **Unset and Card are stored differently, but a past "I wanted Card" is not.** Studio's chips write nothing when the checked chip is clicked, so a brand whose owner looked at Card and left it is stored as unset, and it turns white.
- **Two test rows went blind and were changed.** The reference brand sets `white`, which is now the default, so `raisedSurface` can no longer tell its component export from the brand-neutral one. `lint-component-docs.ts`'s "every setting off its default" brand moved to `card` for the same reason.
- **Studio's Motion preview drew white on white.** Its toast, tooltip and popover were plain `foreground.raised` shapes with no edge, so in light the toast vanished while every gate stayed green (the reference brand and high contrast already had this). Each now takes its component's own fill, edge and shadow, and `test-plays-the-data.ts` reads from the browser that every such shape can be seen. The Dialog in high contrast dark can't be, by design so far: #4689.
