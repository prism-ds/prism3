## (2026-12-17) — Studio Preview at 380: Motion's speed and preset controls, stagger note, spin lines and spring cards, and the Brand shape row stay in their ground (#5286, items 1 and 3)

### What changed

- Each of these ran past its specimen ground at the plugin's 380 floor (the ground is about 160px there), because something kept its min-content width. The fixes are in `apps/studio/src/styles.css` and change nothing where the content already fit:
  - `.mo-slowmo` (the speed and preset controls) wraps its label and select, only in a ground under 320px (`@container sg-ground`). Unscoped, it let the wide toolbar shrink the Slow motion control onto two lines, and §3149's `#4188 Play sits on the Slow motion select's middle` failed at 1280 in CI. The preset select's 120px floor is now `min(120px, 100%)`.
  - `.mo-ramp-foot` wraps, so the stagger note goes onto a line of its own rather than overflowing.
  - `.mo-spin-txt` takes what the loop leaves (`flex: 1; min-width: 0`), so its one-line pills elide from the left, as every one-line pill does (#289).
  - The spring grid's columns are `minmax(min(190px, 100%), 1fr)`, so one card fits a narrower ground.
  - `.shp-items`, `.shp-item` and `.shp-field` take at most the ground's width, so the 180px field narrows and `control.size.md.radius` elides.
- Items 2 (Motion's pills breaking mid-word) and 4 (the Type tables scrolling at 1280) need a visual call. Their options are on #5286 for the owner.

### How it is held

- `test:chrome` section `4186` reads the same "past its ground" geometry over a second scope, `.mo-slowmo, .mo-ramp-foot, .mo-spin, .mo-spring-grid, .shp-items`. A new arm, `#5286 Motion's speed and preset controls, stagger note, spin line and spring cards, and the Brand shape row, stay inside their ground`, runs on every place, in both hosts and themes, at 380 and 1280. Mutations: the spring grid back to `minmax(190px, 1fr)`, and `.shp-field`'s `max-width: 100%` dropped. Each fails the arm by name, on Motion and on Brand, at 380.

### Traps for whoever re-verifies

- `.shp-field` alone isn't enough: `.shp-items` is a flex item of the shape panel and kept its 180px min-content width until it got `min-width: 0; max-width: 100%` too.
- New rules are recorded in `apps/studio/live-css.json` by `node apps/studio/lint-live-css.mjs --accept` (it re-sweeps the four browser suites, about an hour here). A first draft's `.mo-slowmo>select.p3-select` came out drawn by no page (the select isn't a direct child), so it was removed.
- Rebuild both bundles after a mutation: `test:chrome` refuses a `dist/ui.html` older than `styles.css`.
