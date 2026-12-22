---
engine: minor
---
A dark mode with no page of its own starts at `neutral.900`, where it started at `neutral.950`, and its surface tiers, gray button and disabled fills move with it (#5792). Main text and icons on the page are `neutral.050`. Secondary text, placeholders and status text take the first step that reaches 6:1; the contract they are checked against stays 4.5:1. `surfaces.dark.floorStep: 950` with no declared page still means the page. A brand that sets its own dark page, text or fill keeps it. Light and high contrast don't change, and no guaranteed token name moves; one primitive that exists for some brands follows its step, from `core.palette.neutral-900-alpha.70` to `core.palette.neutral-850-alpha.70`.
