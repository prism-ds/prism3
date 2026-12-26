---
engine: minor
token-contract: additive
---
SignInButton's small size is at least 36px high at every density, and its words are one size for Apple, Google and Facebook (#5730, owner decisions 2026-12-22 and 2026-12-26). Small binds the new `size.sm.min-height`, the small control height raised to 36px, where it bound `size.sm.height`: 36px at compact, where it was 28, and unchanged at the default and spacious densities. The floor follows a mode that sets its own density. The words are 14, 14 and 18px at small, medium and large. Apple's and Facebook's small label binds `type.label.md.emphasis` where it bound `type.label.sm.emphasis`. Google's label keeps its own typeface and takes the size of the label type at each size, with the line height in the 14/20 proportion Google publishes; it was a fixed 14px on 20px at every size. In Figma its size is bound to the variable the label text style binds, so it follows that style, in Arabic too. Updating an existing file writes both in place; a component spec's literal font can now say `followsType`. No prop changes.

Reader summary:
- `sign-in-button`: Small is at least 36px high at every density, and all three providers' words are 14, 14 and 18px.
