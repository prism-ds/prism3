---
engine: minor
---
A font family is a token in Figma's `core` collection (#5642, owner decision Q2 A). The Figma emission writes one `<root>/core/font/typeface/<name>` text variable per `core.font.typeface.*` token, hidden from publishing with no scopes, and every `<root>/core/font/family/*` aliases its typeface. In a file with a second brand, the family's `brand` variable aliases each brand's typeface. Existing variables keep their names and ids. In the token files, a typeface's `$extensions.prism3.figma` no longer states `scope`, because its Figma variable carries none; names and values are unchanged. `CONTRACT_VERSION` is unchanged.
