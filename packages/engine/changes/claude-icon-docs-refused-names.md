---
engine: minor
---
The Icon docs say what happens to a replaced icon name: it is refused (#5123). They said an old name still resolved to its new one with a warning, which stopped being true when the 23 old names were removed (#5131). The `name` prop now says when to use it: for a name that arrives as data, such as from a CMS. When you know the icon as you write the code, use the glyph's own component, such as SearchIcon, once the code library ships. The naming note says Prism3 names an icon by its role, and uses a literal name where one drawing serves several jobs. Wording only: no name, value or drawing changes.
