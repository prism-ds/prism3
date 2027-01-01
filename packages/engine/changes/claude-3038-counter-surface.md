---
engine: minor
component-contract: additive
---
Counter has a `surface` option, `default` or `inverse`, as Button, Link and Icon button have (#3038, owner decision 2026-12-30). On an inverse band the value, the field's fill and edge, the minus and plus buttons, the focus edge and the focus ring take their inverse colors, in every state. The set goes from 18 to 36 variants, and a counter already placed is `surface=default`, its look today. The nested label and help text have no inverse version, so leave both off on an inverse band.

Reader summary:
- `counter`: A new surface option, inverse, gives it colors for a dark band. Counters already placed look the same.
