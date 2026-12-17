---
engine: minor
---
The Prism3 template's two brands swap heading faces (#5384, owner decision 2026-12-14). Prism3's display and title move from Instrument Serif at 400 to DM Sans at 700, upright. They ship one weight role, `max`, set to 700, so Inter's `strong` stays 600: the heading styles are `type.<display|title>.<size>.max` where they were `.default`, and `core.font.weight-role.max` is 700 where it was 900. Brand B's display and title move from Clash Display to Instrument Serif, still italic by default, with `max` set to 400 in Brand B's modes, the one weight Instrument Serif has. In Figma the `default` heading styles and their cut and size variables leave the emission and Clean up offers them. `CONTRACT_VERSION` is unchanged.
