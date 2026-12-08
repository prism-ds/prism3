## (2026-12-08) — Updates drawer: the head on the top bar's line, the tab row on the modes bar's (#5134)

The owner asked for this cleanup after #4992 S4 and S5. In the plugin, the drawer's "Updates" head was 49 px tall beside the 56 px top bar, so the tab row under it sat 7 px above the modes bar.

### What changed

One CSS rule: `.p3-frame:not([data-w="narrow"]) .p3-upd-drawer > .p3-upd-head { min-height: var(--p3-bar-h) }`. The tab row needed no change. Its tabs are already `bar-h` tall, plus the tablist's hairline, which is exactly the preview's title row (Q2). Once the head ends at the bar's line, the tab row's two edges meet the modes bar's. It uses no new number and no new token.

Measured with `getBoundingClientRect`, plugin, light and dark:

| width | head / top bar bottom | tab row / modes bar |
|---|---|---|
| 1280, before | 49 / 56 | 49–106 / 56–113 |
| 1280, after | 56 / 56 | 56–113 / 56–113 |
| 640, after | 56 / 56 | no counterpart: the modes bar lies under the drawer |
| 380 | unchanged (45): the drawer covers the top bar | unchanged |

The web draws no Updates drawer, so nothing changes there.

### The arm

`test:chrome` section `5134` (shard 3) measures both pairs to a literal 0 on the plugin at 640 and 1280, in both themes. Where a pair has no counterpart, the case asserts why: the web has no Updates button, the drawer covers the top bar at 380, and the modes bar lies under the drawer at 640.

### Traps for whoever re-verifies

- The head matches the top bar only while the bar is one row. A bar that wraps (the `rows` fit, a long brand name) is taller than `bar-h`. The drawer is fixed to the window and cannot read the bar's height from CSS.
- At 640 the levers' tab row beside the drawer is 93 px tall: the modes select takes its own row under the title. The drawer's tab row does not follow it. That is an owner call in the PR.
