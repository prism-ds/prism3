---
engine: minor
---
The switch's Off state keeps a border, now lighter and role-correct (#5472, owner decision of 2026-12-18). The Off stroke is 1px and binds the field border, `field.border.rest` at rest and `field.border.hover` on hover and pressed, in place of the 2px `interactive.neutral.border.*` rim. The Off thumb binds `interactive.neutral.indicator.rest`, `.hover` and `.pressed`, so it responds too. The Off track and the On track and thumb are unchanged. Off hover and pressed no longer hold the rest look. The error stroke draws at the same 1px. No token is added or renamed, so `CONTRACT_VERSION` is unchanged.
