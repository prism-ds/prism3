---
engine: minor
---
A medium Arabic label is never built under 14px (#5730, owner decision 2026-12-26). A brand that sets `typography.scripts.arabic.sizes.label.md` to 8, 10 or 12 now gets 14 in Figma and in the token files, where it got the number it set, and a note in the build says so and why. Medium buttons, tabs and sign-in buttons use this label, and Google publishes its sign-in button's words at 14px. A brand that sets it to 14 or more, or not at all, is unchanged, and so is every other Arabic size and all Latin type. No example brand sets Arabic sizes. No token name moves.
